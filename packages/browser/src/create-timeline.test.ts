// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { createTimeline } from './create-timeline.js';
import type { TimelineItem } from '@chronaxis/core';
import type {
  ItemRenderContext,
  TimelineEventMap,
  TimelineInstance,
  TimelineItemSnapshot,
  TimelineOptions,
} from './types.js';

interface ObserverRecord {
  callback: ResizeObserverCallback;
  disconnect: ReturnType<typeof vi.fn>;
}

let observers: ObserverRecord[];
let frames: Map<number, FrameRequestCallback>;
let nextFrame: number;

function timelineOptions(): TimelineOptions<{ owner: string }> {
  return {
    range: { start: '2026-01-01T00:00:00Z', end: '2026-02-01T00:00:00Z' },
    rows: [{ id: 'row', label: 'Original row' }],
    items: [{
      id: 'item',
      rowId: 'row',
      start: '2026-01-05T00:00:00Z',
      end: '2026-01-10T00:00:00Z',
      label: 'Original item',
      data: { owner: 'Alex' },
    }],
  };
}

function containerAt(width: number): HTMLElement {
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientWidth', { configurable: true, get: () => width });
  document.body.append(container);
  return container;
}

function notifyResize(): void {
  const observer = observers[0]!;
  observer.callback([], observer as unknown as ResizeObserver);
}

function flushFrame(): void {
  const pending = [...frames.entries()];
  frames.clear();
  for (const [, callback] of pending) callback(0);
}

function rootOf(container: HTMLElement): HTMLElement {
  return container.querySelector<HTMLElement>('.chronaxis')!;
}

function itemOf(container: HTMLElement, itemId = 'item'): HTMLElement {
  return [...container.querySelectorAll<HTMLElement>('[data-chronaxis-item-id]')]
    .find((item) => item.dataset.chronaxisItemId === itemId)!;
}

function rowLabels(container: HTMLElement): string[] {
  return [...container.querySelectorAll<HTMLElement>('.chronaxis-row-label')]
    .map((row) => row.textContent ?? '');
}

function rowsOf(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('.chronaxis-row')];
}

function wheel(root: HTMLElement, options: WheelEventInit): WheelEvent {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 370, clientY: 100, ...options });
  Object.defineProperties(event, {
    clientX: { value: options.clientX ?? 370 },
    clientY: { value: options.clientY ?? 100 },
    ctrlKey: { value: options.ctrlKey ?? false },
    metaKey: { value: options.metaKey ?? false },
    deltaY: { value: options.deltaY ?? 0 },
    deltaMode: { value: options.deltaMode ?? 0 },
  });
  root.dispatchEvent(event);
  return event;
}

function pointer(root: HTMLElement, type: string, options: PointerEventInit): PointerEvent {
  const event = new Event(type, { bubbles: true, cancelable: true }) as PointerEvent;
  Object.defineProperties(event, {
    clientX: { value: options.clientX ?? 0 },
    clientY: { value: options.clientY ?? 28 + parseFloat(
      root.closest('.chronaxis')!.querySelector<HTMLElement>('.chronaxis-ruler')!.style.height,
    ) },
    pointerId: { value: options.pointerId ?? 1 },
    pointerType: { value: options.pointerType ?? 'mouse' },
    isPrimary: { value: options.isPrimary ?? true },
    button: { value: options.button ?? 0 },
  });
  root.dispatchEvent(event);
  return event;
}

beforeEach(() => {
  document.body.replaceChildren();
  observers = [];
  frames = new Map();
  nextFrame = 1;

  class MockResizeObserver {
    readonly disconnect = vi.fn();
    constructor(callback: ResizeObserverCallback) {
      observers.push({ callback, disconnect: this.disconnect });
    }
    observe(): void {}
  }

  vi.stubGlobal('ResizeObserver', MockResizeObserver);
  vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => {
    const id = nextFrame++;
    frames.set(id, callback);
    return id;
  }));
  vi.stubGlobal('cancelAnimationFrame', vi.fn((id: number) => frames.delete(id)));
});

afterEach(() => vi.unstubAllGlobals());

describe('createTimeline lifecycle', () => {
  it('owns a normalized snapshot instead of observing later caller mutations', () => {
    const options = timelineOptions();
    const container = containerAt(600);
    createTimeline(container, options);

    options.range.start = '2026-01-20T00:00:00Z';
    (options.rows[0] as { label: string }).label = 'Changed row';
    (options.items[0] as { label: string }).label = 'Changed item';
    notifyResize();
    flushFrame();

    expect(container.textContent).toContain('Original row');
    expect(container.textContent).toContain('Original item');
    expect(container.textContent).not.toContain('Changed');
  });

  it('coalesces resize notifications into one animation frame', () => {
    containerAt(600);
    createTimeline(document.body.lastElementChild as HTMLElement, timelineOptions());
    notifyResize();
    notifyResize();
    notifyResize();
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(1);
  });

  it('cancels pending work, disconnects once, and tolerates repeated destroy', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    notifyResize();
    timeline.destroy();
    timeline.destroy();

    expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(observers[0]?.disconnect).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);
    expect(container.querySelector('.chronaxis')).toBeNull();
  });

  it('does not schedule rendering after destruction', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    timeline.destroy();
    notifyResize();
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('leaves no root or observer when initialization validation fails', () => {
    const container = containerAt(600);
    const invalid = timelineOptions();
    invalid.range.end = invalid.range.start;
    expect(() => createTimeline(container, invalid)).toThrow(RangeError);
    expect(container.querySelector('.chronaxis')).toBeNull();
    expect(observers).toHaveLength(0);
    expect(frames.size).toBe(0);
  });

  it('cleans up the root and observer when observer setup fails', () => {
    class FailingResizeObserver {
      readonly disconnect = vi.fn();
      constructor(callback: ResizeObserverCallback) {
        observers.push({ callback, disconnect: this.disconnect });
      }
      observe(): void {
        throw new Error('Observer setup failed');
      }
    }
    vi.stubGlobal('ResizeObserver', FailingResizeObserver);
    const container = containerAt(600);

    expect(() => createTimeline(container, timelineOptions())).toThrow('Observer setup failed');
    expect(container.querySelector('.chronaxis')).toBeNull();
    expect(observers[0]?.disconnect).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);
  });
});

describe('calendar headings', () => {
  it('updates UTC periods across a year boundary and excludes the ending instant', () => {
    const container = containerAt(1120);
    const timeline = createTimeline(container, timelineOptions());
    const headings = () => [...container.querySelectorAll('.chronaxis-period')].map(node => node.textContent);
    expect(headings()).toEqual(['JAN']);
    timeline.setRange({ start: '2026-12-20', end: '2027-02-01' });
    flushFrame();
    expect(headings()).toEqual(['DEC', 'JAN']);
    expect(container.querySelector('.chronaxis-ruler-corner')?.textContent).toBe('UTC');
  });

  it('keeps an explicit compact ruler single-tiered', () => {
    const container = containerAt(1120);
    createTimeline(container, { ...timelineOptions(), rulerHeight: 42 });
    expect(container.querySelector('.chronaxis-period')).toBeNull();
    expect(container.querySelector('.chronaxis-tick-label')).not.toBeNull();
  });
});

describe('timeline range API', () => {
  it('updates state immediately, returns copies, and preserves state after invalid input', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    timeline.setRange({ start: '2026-03-01T00:00:00Z', end: '2026-04-01T00:00:00Z' });
    const expected = { start: Date.UTC(2026, 2, 1), end: Date.UTC(2026, 3, 1) };
    expect(timeline.getRange()).toEqual(expected);

    const snapshot = timeline.getRange();
    snapshot.start = 0;
    expect(timeline.getRange()).toEqual(expected);
    expect(() => timeline.setRange({ start: 10, end: 5 })).toThrow(RangeError);
    expect(timeline.getRange()).toEqual(expected);
  });

  it('coalesces synchronous state updates into one render using the newest state', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    timeline.setRange({ start: 0, end: 1_000_000 });
    timeline.scrollTo(2_000_000);
    timeline.zoomIn();
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(1);
    expect((timeline.getRange().start + timeline.getRange().end) / 2).toBe(2_000_000);
  });

  it('keeps temporal state unchanged when the container resizes', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const before = timeline.getRange();
    Object.defineProperty(container, 'clientWidth', { configurable: true, get: () => 900 });
    notifyResize();
    flushFrame();
    expect(timeline.getRange()).toEqual(before);
  });

  it('supports fit, empty fit, zoom, and scroll alignment', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    timeline.fit();
    const fitted = timeline.getRange();
    expect(fitted.start).toBeLessThan(Date.UTC(2026, 0, 5));
    expect(fitted.end).toBeGreaterThan(Date.UTC(2026, 0, 10));

    const fittedDuration = fitted.end - fitted.start;
    timeline.zoomIn();
    expect(timeline.getRange().end - timeline.getRange().start).toBeCloseTo(fittedDuration / 1.5);
    timeline.zoomOut();
    expect(timeline.getRange().end - timeline.getRange().start).toBeCloseTo(fittedDuration);
    timeline.scrollTo(0, { align: 'start' });
    expect(timeline.getRange().start).toBe(0);

    const emptyOptions = timelineOptions();
    emptyOptions.items = [];
    const empty = createTimeline(containerAt(600), emptyOptions);
    const before = empty.getRange();
    empty.fit();
    expect(empty.getRange()).toEqual(before);
  });
});

describe('wheel zoom', () => {
  it('requires Ctrl or Cmd by default and only prevents handled wheel events', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const root = rootOf(container);
    const before = timeline.getRange();

    expect(wheel(root, { deltaY: -100 }).defaultPrevented).toBe(false);
    expect(timeline.getRange()).toEqual(before);
    const anchorRatio = 0.25;
    const anchorTime = before.start + (before.end - before.start) * anchorRatio;
    expect(wheel(root, { deltaY: -100, ctrlKey: true, clientX: 140 + 460 * anchorRatio }).defaultPrevented).toBe(true);
    const after = timeline.getRange();
    expect(after.end - after.start).toBeLessThan(before.end - before.start);
    expect(after.start + (after.end - after.start) * anchorRatio).toBeCloseTo(anchorTime);
  });

  it('supports always-on zoom and ignores the row-label gutter', () => {
    const options = timelineOptions();
    options.interactions = { wheelZoom: 'always' };
    const container = containerAt(600);
    const timeline = createTimeline(container, options);
    const root = rootOf(container);
    const before = timeline.getRange();

    expect(wheel(root, { deltaY: -50, clientX: 50 }).defaultPrevented).toBe(false);
    expect(timeline.getRange()).toEqual(before);
    expect(wheel(root, { deltaY: -50 }).defaultPrevented).toBe(true);
  });

  it('can be disabled and its listener is removed on destroy', () => {
    const disabledOptions = timelineOptions();
    disabledOptions.interactions = { wheelZoom: false };
    const disabledContainer = containerAt(600);
    const disabled = createTimeline(disabledContainer, disabledOptions);
    expect(wheel(rootOf(disabledContainer), { deltaY: -100, ctrlKey: true }).defaultPrevented).toBe(false);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    disabled.destroy();

    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const root = rootOf(container);
    timeline.destroy();
    expect(wheel(root, { deltaY: -100, ctrlKey: true }).defaultPrevented).toBe(false);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });
});

describe('pointer panning', () => {
  it('waits for the activation threshold, pans from the original range, and cancels safely', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const root = rootOf(container);
    Object.defineProperties(root, {
      setPointerCapture: { value: vi.fn(), configurable: true },
      hasPointerCapture: { value: vi.fn(() => true), configurable: true },
      releasePointerCapture: { value: vi.fn(), configurable: true },
    });
    const initial = timeline.getRange();

    expect(root.classList.contains('chronaxis-pannable')).toBe(true);
    pointer(root, 'pointerdown', { clientX: 300 });
    expect(root.setPointerCapture).toHaveBeenCalledWith(1);
    pointer(root, 'pointermove', { clientX: 303 });
    expect(timeline.getRange()).toEqual(initial);
    pointer(root, 'pointermove', { clientX: 320 });
    expect(timeline.getRange().start).toBeLessThan(initial.start);
    const panned = timeline.getRange();
    flushFrame();

    pointer(root, 'pointercancel', { clientX: 320 });
    pointer(root, 'pointermove', { clientX: 350 });
    expect(timeline.getRange()).toEqual(panned);
    expect(frames.size).toBe(0);
    expect(root.classList.contains('chronaxis-panning')).toBe(false);
  });

  it('does not start in the gutter and can be disabled', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const before = timeline.getRange();
    pointer(rootOf(container), 'pointerdown', { clientX: 50 });
    pointer(rootOf(container), 'pointermove', { clientX: 100 });
    expect(timeline.getRange()).toEqual(before);
    const enabledRoot = rootOf(container);
    timeline.destroy();
    pointer(enabledRoot, 'pointerdown', { clientX: 300 });
    pointer(enabledRoot, 'pointermove', { clientX: 350 });
    expect(timeline.getRange()).toEqual(before);

    const disabledOptions = timelineOptions();
    disabledOptions.interactions = { pan: false };
    const disabledContainer = containerAt(600);
    const disabled = createTimeline(disabledContainer, disabledOptions);
    pointer(rootOf(disabledContainer), 'pointerdown', { clientX: 300 });
    pointer(rootOf(disabledContainer), 'pointermove', { clientX: 350 });
    expect(disabled.getRange()).toEqual({
      start: Date.UTC(2026, 0, 1),
      end: Date.UTC(2026, 1, 1),
    });
  });
});

describe('selection and activation', () => {
  it('starts empty, selects by API, renders state, and clears without duplicate events', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const changes: TimelineEventMap<{ owner: string }>['selectionChange'][] = [];
    timeline.on('selectionChange', (event) => changes.push(event));

    expect(timeline.getSelectedItemId()).toBeNull();
    timeline.selectItem('item');
    expect(timeline.getSelectedItemId()).toBe('item');
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ source: 'api', selectedItem: { id: 'item', start: Date.UTC(2026, 0, 5) } });
    expect(Object.isFrozen(changes[0])).toBe(true);
    expect(Object.isFrozen(changes[0]?.selectedItem)).toBe(true);
    flushFrame();
    expect(itemOf(container).dataset.selected).toBe('true');
    expect(itemOf(container).getAttribute('aria-pressed')).toBe('true');

    timeline.selectItem('item');
    expect(changes).toHaveLength(1);
    timeline.clearSelection();
    timeline.clearSelection();
    expect(timeline.getSelectedItemId()).toBeNull();
    expect(changes).toHaveLength(2);
    expect(changes[1]).toEqual({ selectedItem: null, source: 'api' });
  });

  it('rejects nonexistent and duplicate item IDs', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    expect(() => timeline.selectItem('missing')).toThrow(/Unknown timeline item ID/);
    const duplicateOptions = timelineOptions();
    duplicateOptions.items = [duplicateOptions.items[0]!, { ...duplicateOptions.items[0]! }];
    expect(() => createTimeline(containerAt(600), duplicateOptions)).toThrow(/Duplicate item ID/);
  });

  it('pointer activation selects an item and always emits itemClick', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const root = rootOf(container);
    const selectionSources: string[] = [];
    const clicks: string[] = [];
    timeline.on('selectionChange', (event) => selectionSources.push(event.source));
    timeline.on('itemClick', (event) => clicks.push(event.item.id));

    pointer(itemOf(container), 'pointerdown', { clientX: 210 });
    pointer(root, 'pointerup', { clientX: 212 });
    expect(timeline.getSelectedItemId()).toBe('item');
    expect(selectionSources).toEqual(['pointer']);
    expect(clicks).toEqual(['item']);

    pointer(itemOf(container), 'pointerdown', { clientX: 210 });
    pointer(root, 'pointerup', { clientX: 210 });
    expect(selectionSources).toEqual(['pointer']);
    expect(clicks).toEqual(['item', 'item']);
  });

  it('activates below the threshold but pans without activation above it', () => {
    const belowContainer = containerAt(600);
    const below = createTimeline(belowContainer, timelineOptions());
    const belowRoot = rootOf(belowContainer);
    const belowClicks = vi.fn();
    below.on('itemClick', belowClicks);
    pointer(itemOf(belowContainer), 'pointerdown', { clientX: 210 });
    pointer(belowRoot, 'pointermove', { clientX: 213 });
    pointer(belowRoot, 'pointerup', { clientX: 213 });
    expect(belowClicks).toHaveBeenCalledTimes(1);

    const dragContainer = containerAt(600);
    const dragged = createTimeline(dragContainer, timelineOptions());
    const dragRoot = rootOf(dragContainer);
    const dragClicks = vi.fn();
    const initialRange = dragged.getRange();
    dragged.on('itemClick', dragClicks);
    pointer(itemOf(dragContainer), 'pointerdown', { clientX: 210 });
    pointer(dragRoot, 'pointermove', { clientX: 230 });
    pointer(dragRoot, 'pointerup', { clientX: 230 });
    expect(dragClicks).not.toHaveBeenCalled();
    expect(dragged.getSelectedItemId()).toBeNull();
    expect(dragged.getRange().start).toBeLessThan(initialRange.start);
  });

  it('does not activate a cancelled pointer gesture', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const root = rootOf(container);
    const clicks = vi.fn();
    timeline.on('itemClick', clicks);
    pointer(itemOf(container), 'pointerdown', { clientX: 210 });
    pointer(root, 'pointercancel', { clientX: 210 });
    expect(clicks).not.toHaveBeenCalled();
    expect(timeline.getSelectedItemId()).toBeNull();
  });

  it('keeps selection while the item is culled and restores its selected rendering', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    timeline.selectItem('item');
    flushFrame();
    timeline.setRange({ start: '2030-01-01', end: '2030-02-01' });
    flushFrame();
    expect(itemOf(container)).toBeUndefined();
    expect(timeline.getSelectedItemId()).toBe('item');
    timeline.setRange({ start: '2026-01-01', end: '2026-02-01' });
    flushFrame();
    expect(itemOf(container).dataset.selected).toBe('true');
  });
});

describe('typed public events', () => {
  it('preserves generic item data types', () => {
    expectTypeOf<TimelineInstance<{ owner: string }>['on']>().toBeFunction();
    expectTypeOf<TimelineEventMap<{ owner: string }>['itemClick']['item']['data']>()
      .toEqualTypeOf<{ owner: string } | undefined>();
  });

  it('notifies multiple handlers and supports isolated idempotent unsubscription', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    const first = vi.fn();
    const second = vi.fn();
    const unsubscribe = timeline.on('selectionChange', first);
    timeline.on('selectionChange', second);
    unsubscribe();
    unsubscribe();
    timeline.selectItem('item');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('lets every handler run and surfaces failures asynchronously', () => {
    const queued: Array<() => void> = [];
    vi.stubGlobal('queueMicrotask', (callback: () => void) => queued.push(callback));
    const timeline = createTimeline(containerAt(600), timelineOptions());
    const second = vi.fn();
    timeline.on('selectionChange', () => { throw new Error('consumer failure'); });
    timeline.on('selectionChange', second);
    timeline.selectItem('item');
    expect(second).toHaveBeenCalledTimes(1);
    expect(queued).toHaveLength(1);
    expect(queued[0]).toThrow('consumer failure');
    expect(timeline.getSelectedItemId()).toBe('item');
  });

  it('clears subscriptions and makes mutating APIs safe no-ops after destroy', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    const selection = vi.fn();
    const range = vi.fn();
    const unsubscribe = timeline.on('selectionChange', selection);
    timeline.on('rangeChange', range);
    const before = timeline.getRange();
    timeline.destroy();
    timeline.selectItem('item');
    timeline.clearSelection();
    timeline.setRange({ start: 0, end: 1 });
    timeline.fit();
    timeline.zoomIn();
    timeline.zoomOut();
    timeline.scrollTo(0);
    timeline.setItems([]);
    timeline.setRows([]);
    timeline.setData({ rows: [], items: [] });
    timeline.on('selectionChange', selection)();
    unsubscribe();
    expect(timeline.getRange()).toEqual(before);
    expect(timeline.getSelectedItemId()).toBeNull();
    expect(selection).not.toHaveBeenCalled();
    expect(range).not.toHaveBeenCalled();
  });
});

describe('dynamic data updates', () => {
  it('replaces items atomically, normalizes times, owns inputs, and preserves the viewport', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const beforeRange = timeline.getRange();
    const nextItems: TimelineItem<{ owner: string }>[] = [{
      id: 'replacement',
      rowId: 'row',
      start: '2026-01-12T00:00:00Z',
      end: '2026-01-20T00:00:00Z',
      label: 'Replacement',
      data: { owner: 'Bea' },
    }];
    timeline.setItems(nextItems);
    nextItems[0]!.label = 'Caller mutation';
    nextItems[0]!.start = '2030-01-01';
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(timeline.getRange()).toEqual(beforeRange);
    flushFrame();

    expect(itemOf(container, 'item')).toBeUndefined();
    expect(itemOf(container, 'replacement').textContent).toBe('Replacement');
    const clicks: TimelineEventMap<{ owner: string }>['itemClick'][] = [];
    timeline.on('itemClick', (event) => clicks.push(event));
    itemOf(container, 'replacement').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(clicks[0]?.item).toMatchObject({
      start: Date.UTC(2026, 0, 12),
      label: 'Replacement',
      data: { owner: 'Bea' },
    });
  });

  it('rejects invalid item updates without changing state, selection, events, or scheduling', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const changes = vi.fn();
    timeline.on('selectionChange', changes);
    timeline.selectItem('item');
    flushFrame();
    changes.mockClear();
    vi.mocked(requestAnimationFrame).mockClear();

    expect(() => timeline.setItems([
      { id: 'duplicate', rowId: 'row', start: 0 },
      { id: 'duplicate', rowId: 'row', start: 1 },
    ])).toThrow(/Duplicate item ID/);
    expect(() => timeline.setItems([
      { id: 'orphan', rowId: 'missing', start: 0 },
    ])).toThrow(/unknown row/);
    expect(() => timeline.setItems([
      { id: 'invalid', rowId: 'row', start: 'not a date' },
    ])).toThrow(/Invalid time input/);
    expect(() => timeline.setItems([
      { id: 'backwards', rowId: 'row', start: 10, end: 5 },
    ])).toThrow(/ends before/);

    expect(timeline.getSelectedItemId()).toBe('item');
    expect(itemOf(container).textContent).toBe('Original item');
    expect(changes).not.toHaveBeenCalled();
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('uses the latest items for fit', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    timeline.setItems([{
      id: 'future', rowId: 'row', start: '2030-05-01', end: '2030-05-11',
    }]);
    timeline.fit();
    const fitted = timeline.getRange();
    expect(fitted.start).toBeLessThan(Date.UTC(2030, 4, 1));
    expect(fitted.end).toBeGreaterThan(Date.UTC(2030, 4, 11));

    timeline.setData({
      rows: [{ id: 'later-row', label: 'Later' }],
      items: [{ id: 'later', rowId: 'later-row', start: '2040-06-01', end: '2040-06-05' }],
    });
    timeline.fit();
    const combinedFit = timeline.getRange();
    expect(combinedFit.start).toBeLessThan(Date.UTC(2040, 5, 1));
    expect(combinedFit.end).toBeGreaterThan(Date.UTC(2040, 5, 5));
  });

  it('replaces and reorders owned rows while preserving range and selection', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.rows = [
      { id: 'row', label: 'First' },
      { id: 'second', label: 'Second' },
    ];
    const timeline = createTimeline(container, options);
    timeline.selectItem('item');
    flushFrame();
    const beforeRange = timeline.getRange();
    const reordered = [
      { id: 'second', label: 'Second moved' },
      { id: 'row', label: 'First moved' },
    ];
    timeline.setRows(reordered);
    reordered[0]!.label = 'Caller mutation';
    flushFrame();

    expect(rowLabels(container)).toEqual(['Second moved', 'First moved']);
    expect(timeline.getRange()).toEqual(beforeRange);
    expect(timeline.getSelectedItemId()).toBe('item');
    expect(itemOf(container).dataset.selected).toBe('true');
  });

  it('rejects invalid rows and removal of referenced rows atomically', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    expect(() => timeline.setRows([
      { id: 'row', label: 'One' },
      { id: 'row', label: 'Two' },
    ])).toThrow(/Duplicate row ID/);
    expect(() => timeline.setRows([{ id: 'other', label: 'Other' }])).toThrow(/unknown row/);
    expect(() => timeline.setRows([{ id: 'row', label: 'Invalid', height: 0 }])).toThrow(/must be positive/);
    expect(() => timeline.setRows([{ id: '  ', label: 'Invalid' }])).toThrow(/non-empty string/);
    expect(frames.size).toBe(0);
    expect(rowLabels(container)).toEqual(['Original row']);
  });

  it('updates rows and items together and accepts an empty data set', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    timeline.setData({
      rows: [{ id: 'new-row', label: 'New row' }],
      items: [{ id: 'new-item', rowId: 'new-row', start: '2026-01-10', label: 'New item' }],
    });
    flushFrame();
    expect(rowLabels(container)).toEqual(['New row']);
    expect(itemOf(container, 'new-item').textContent).toBe('New item');

    timeline.setData({ rows: [], items: [] });
    flushFrame();
    expect(rowLabels(container)).toEqual([]);
    expect(container.querySelector('[data-chronaxis-item-id]')).toBeNull();
  });

  it('leaves both collections unchanged when a combined update fails', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    expect(() => timeline.setData({
      rows: [{ id: 'new-row', label: 'New row' }],
      items: [{ id: 'orphan', rowId: 'missing', start: 0 }],
    })).toThrow(/unknown row/);
    expect(frames.size).toBe(0);
    expect(rowLabels(container)).toEqual(['Original row']);
    expect(itemOf(container).textContent).toBe('Original item');
  });

  it('coalesces data calls and renders only the final committed state', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    timeline.setItems([{ id: 'first', rowId: 'row', start: '2026-01-06', label: 'First' }]);
    timeline.setItems([{ id: 'second', rowId: 'row', start: '2026-01-07', label: 'Second' }]);
    timeline.setRows([{ id: 'row', label: 'Final row' }]);
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    flushFrame();
    expect(rowLabels(container)).toEqual(['Final row']);
    expect(itemOf(container, 'first')).toBeUndefined();
    expect(itemOf(container, 'second').textContent).toBe('Second');
  });

  it('preserves item input order as DOM paint order', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    timeline.setItems([
      { id: 'bottom', rowId: 'row', start: '2026-01-06', end: '2026-01-08' },
      { id: 'top', rowId: 'row', start: '2026-01-06', end: '2026-01-08' },
    ]);
    flushFrame();
    expect([...container.querySelectorAll<HTMLElement>('[data-chronaxis-item-id]')]
      .map((item) => item.dataset.chronaxisItemId)).toEqual(['bottom', 'top']);
  });

  it('reflows keyed browser nodes for stack overlap updates without losing selection or focus', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.rows = [
      { id: 'row', label: 'First' },
      { id: 'second', label: 'Second' },
    ];
    options.items = [
      { id: 'first', rowId: 'row', start: '2026-01-05', end: '2026-01-10', label: 'First' },
      { id: 'item', rowId: 'row', start: '2026-01-10', end: '2026-01-15', label: 'Selected' },
      { id: 'tail', rowId: 'second', start: '2026-01-09', end: '2026-01-16', label: 'Tail' },
    ];
    options.overlap = { mode: 'stack', laneGap: 6 };
    const renderRowLabel = vi.fn((row: { label: string }) => `Row: ${row.label}`);
    options.renderRowLabel = renderRowLabel;
    options.renderItem = (item) => {
      const content = container.ownerDocument.createElement('span');
      content.textContent = `Custom ${item.label ?? item.id}`;
      return content;
    };
    const timeline = createTimeline(container, options);
    const firstRow = container.querySelector<HTMLElement>('[data-chronaxis-row-id="row"]')!;
    const secondRow = container.querySelector<HTMLElement>('[data-chronaxis-row-id="second"]')!;
    const selected = itemOf(container);

    expect(firstRow.style.height).toBe('56px');
    expect(secondRow.style.top).toBe('56px');
    timeline.selectItem('item');
    flushFrame();
    selected.focus();

    // Create an overlap: the row expands and the same selected DOM node moves into lane 1.
    timeline.setItems([
      { id: 'first', rowId: 'row', start: '2026-01-05', end: '2026-01-12', label: 'First' },
      { id: 'item', rowId: 'row', start: '2026-01-08', end: '2026-01-15', label: 'Selected' },
      { id: 'tail', rowId: 'second', start: '2026-01-09', end: '2026-01-16', label: 'Tail' },
    ]);
    flushFrame();

    expect(itemOf(container)).toBe(selected);
    expect(firstRow.style.height).toBe('88px');
    expect(secondRow.style.top).toBe('88px');
    expect(Number.parseFloat(itemOf(container, 'item').style.top))
      .toBeGreaterThan(Number.parseFloat(itemOf(container, 'first').style.top));
    expect(itemOf(container).querySelector('span')?.textContent).toBe('Custom Selected');
    expect(itemOf(container).dataset.selected).toBe('true');
    expect(document.activeElement).toBe(selected);

    // Remove the overlap: lanes collapse and the following row moves back up.
    timeline.setItems([
      { id: 'first', rowId: 'row', start: '2026-01-05', end: '2026-01-10', label: 'First' },
      { id: 'item', rowId: 'row', start: '2026-01-10', end: '2026-01-15', label: 'Selected' },
      { id: 'tail', rowId: 'second', start: '2026-01-09', end: '2026-01-16', label: 'Tail' },
    ]);
    flushFrame();

    expect(firstRow.style.height).toBe('56px');
    expect(secondRow.style.top).toBe('56px');

    // Moving the selected item into another row recomputes only the affected row geometry.
    timeline.setItems([
      { id: 'first', rowId: 'row', start: '2026-01-05', end: '2026-01-10', label: 'First' },
      { id: 'item', rowId: 'second', start: '2026-01-08', end: '2026-01-15', label: 'Selected' },
      { id: 'tail', rowId: 'second', start: '2026-01-09', end: '2026-01-16', label: 'Tail' },
    ]);
    flushFrame();

    expect(itemOf(container)).toBe(selected);
    expect(itemOf(container).dataset.rowId).toBe('second');
    expect(secondRow.style.top).toBe('56px');
    expect(secondRow.style.height).toBe('88px');
    expect(timeline.getSelectedItemId()).toBe('item');
    expect(document.activeElement).toBe(selected);
    expect(renderRowLabel).toHaveBeenCalledTimes(2);
    expect(secondRow.querySelector('.chronaxis-row-label')?.textContent).toBe('Row: Second');
  });
});

describe('data reconciliation', () => {
  it('keeps selection across metadata, date, and row changes without emitting a selection event', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.rows = [
      { id: 'row', label: 'First' },
      { id: 'second', label: 'Second' },
    ];
    const timeline = createTimeline(container, options);
    const changes = vi.fn();
    timeline.on('selectionChange', changes);
    timeline.selectItem('item');
    changes.mockClear();
    timeline.setItems([{
      id: 'item', rowId: 'second', start: '2026-01-15', end: '2026-01-20',
      label: 'Updated item', data: { owner: 'Casey' },
    }]);
    flushFrame();

    expect(timeline.getSelectedItemId()).toBe('item');
    expect(itemOf(container)).toMatchObject({ textContent: 'Updated item' });
    expect(itemOf(container).dataset.rowId).toBe('second');
    expect(itemOf(container).dataset.selected).toBe('true');
    expect(changes).not.toHaveBeenCalled();
  });

  it('clears a removed selection synchronously exactly once with data source', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    const changes: TimelineEventMap<{ owner: string }>['selectionChange'][] = [];
    timeline.selectItem('item');
    timeline.on('selectionChange', (event) => changes.push(event));
    timeline.setItems([]);

    expect(timeline.getSelectedItemId()).toBeNull();
    expect(changes).toEqual([{ selectedItem: null, source: 'data' }]);
    expect(frames.size).toBe(1);
  });

  it('emits current item snapshots after replacement', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const clicks: TimelineEventMap<{ owner: string }>['itemClick'][] = [];
    timeline.on('itemClick', (event) => clicks.push(event));
    timeline.setItems([{
      id: 'item', rowId: 'row', start: '2026-01-08', end: '2026-01-12',
      label: 'New snapshot', data: { owner: 'Dana' },
    }]);
    flushFrame();
    itemOf(container).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(clicks[0]?.item).toMatchObject({
      label: 'New snapshot', data: { owner: 'Dana' },
      start: Date.UTC(2026, 0, 8),
    });
  });

  it('restores focused items by ID after data changes and does not restore removed items', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.rows = [{ id: 'row', label: 'First' }, { id: 'second', label: 'Second' }];
    const timeline = createTimeline(container, options);
    itemOf(container).focus();
    timeline.setItems([{
      id: 'item', rowId: 'second', start: '2026-01-12', end: '2026-01-18', label: 'Moved', data: { owner: 'Alex' },
    }]);
    flushFrame();
    expect(document.activeElement).toBe(itemOf(container));
    expect(itemOf(container).dataset.rowId).toBe('second');

    timeline.setItems([]);
    flushFrame();
    expect(document.activeElement?.getAttribute('data-chronaxis-item-id')).toBeNull();
  });

  it('does not steal outside focus during a data update', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    timeline.setItems([{ id: 'item', rowId: 'row', start: 0, label: 'Updated' }]);
    flushFrame();
    expect(document.activeElement).toBe(outside);
  });
});

describe('dynamic data typing', () => {
  it('preserves the instance generic for inputs and updated event snapshots', () => {
    type ProjectTask = { owner: string; status: 'active' | 'done' };
    expectTypeOf<TimelineInstance<ProjectTask>['setItems']>()
      .parameter(0).toEqualTypeOf<readonly TimelineItem<ProjectTask>[]>();
    expectTypeOf<TimelineEventMap<ProjectTask>['itemClick']['item']['data']>()
      .toEqualTypeOf<ProjectTask | undefined>();

    if (false) {
      const typedTimeline = null as unknown as TimelineInstance<ProjectTask>;
      // @ts-expect-error Incorrect item data is rejected by the instance generic.
      typedTimeline.setItems([{ id: 'x', rowId: 'row', start: 0, data: { priority: 1 } }]);
    }
  });
});

describe('overlap-aware layout', () => {
  it('renders stack lanes as separate wrappers while preserving input order and one custom row label', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.items = [
      { id: 'checkout', rowId: 'row', start: '2026-01-05', end: '2026-01-18', label: 'Checkout UI', data: { owner: 'Alex' } },
      { id: 'experiment', rowId: 'row', start: '2026-01-10', end: '2026-01-22', label: 'Experiment wiring', data: { owner: 'Bea' } },
    ];
    options.overlap = { mode: 'stack', laneGap: 8 };
    options.renderRowLabel = vi.fn((row) => `${row.label} (2 items)`);

    createTimeline(container, options);

    const [checkout, experiment] = [itemOf(container, 'checkout'), itemOf(container, 'experiment')];
    expect(checkout.style.top).toBe('15px');
    expect(experiment.style.top).toBe('49px');
    expect(checkout.style.height).toBe('26px');
    expect(experiment.style.height).toBe('26px');
    expect(rowsOf(container)[0]?.style.height).toBe('90px');
    expect(rowLabels(container)).toEqual(['Original row (2 items)']);
    expect(options.renderRowLabel).toHaveBeenCalledTimes(1);
    expect([...container.querySelectorAll<HTMLElement>('[data-chronaxis-item-id]')]
      .map((node) => node.dataset.chronaxisItemId)).toEqual(['checkout', 'experiment']);
  });

  it('recomputes stack lanes and row heights for item and row updates while selection and focus follow the item ID', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.items = [
      { id: 'first', rowId: 'row', start: '2026-01-05', end: '2026-01-08', label: 'First', data: { owner: 'Alex' } },
      { id: 'second', rowId: 'row', start: '2026-01-12', end: '2026-01-18', label: 'Second', data: { owner: 'Bea' } },
    ];
    options.overlap = { mode: 'stack' };
    const timeline = createTimeline(container, options);
    timeline.selectItem('second');
    flushFrame();
    itemOf(container, 'second').focus();

    timeline.setItems([
      { id: 'first', rowId: 'row', start: '2026-01-05', end: '2026-01-18', label: 'First', data: { owner: 'Alex' } },
      { id: 'second', rowId: 'row', start: '2026-01-10', end: '2026-01-22', label: 'Second', data: { owner: 'Bea' } },
    ]);
    flushFrame();
    expect(rowsOf(container)[0]?.style.height).toBe('86px');
    expect(itemOf(container, 'first').style.top).not.toBe(itemOf(container, 'second').style.top);
    expect(itemOf(container, 'second').dataset.selected).toBe('true');
    expect(document.activeElement).toBe(itemOf(container, 'second'));

    timeline.setItems([
      { id: 'first', rowId: 'row', start: '2026-01-05', end: '2026-01-08', label: 'First', data: { owner: 'Alex' } },
      { id: 'second', rowId: 'row', start: '2026-01-12', end: '2026-01-18', label: 'Second', data: { owner: 'Bea' } },
    ]);
    flushFrame();
    expect(rowsOf(container)[0]?.style.height).toBe('56px');
    expect(itemOf(container, 'first').style.top).toBe(itemOf(container, 'second').style.top);
    expect(itemOf(container, 'second').dataset.selected).toBe('true');
    expect(document.activeElement).toBe(itemOf(container, 'second'));

    timeline.setData({
      rows: [{ id: 'row', label: 'Original row' }, { id: 'moved', label: 'Moved work' }],
      items: [
        { id: 'first', rowId: 'moved', start: '2026-01-05', end: '2026-01-18', label: 'First', data: { owner: 'Alex' } },
        { id: 'second', rowId: 'moved', start: '2026-01-10', end: '2026-01-22', label: 'Second', data: { owner: 'Bea' } },
      ],
    });
    flushFrame();
    expect(rowsOf(container).map((row) => row.style.height)).toEqual(['56px', '86px']);
    expect(itemOf(container, 'second').dataset.rowId).toBe('moved');
    expect(itemOf(container, 'second').dataset.selected).toBe('true');
    expect(document.activeElement).toBe(itemOf(container, 'second'));
  });

  it('keeps stack lane positions fixed through viewport changes', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.items = [
      { id: 'first', rowId: 'row', start: '2026-01-05', end: '2026-01-23', label: 'First', data: { owner: 'Alex' } },
      { id: 'second', rowId: 'row', start: '2026-01-10', end: '2026-01-20', label: 'Second', data: { owner: 'Bea' } },
    ];
    options.overlap = { mode: 'stack' };
    const timeline = createTimeline(container, options);
    const firstTop = itemOf(container, 'first').style.top;
    const secondTop = itemOf(container, 'second').style.top;

    timeline.scrollTo('2026-01-16');
    flushFrame();
    timeline.zoomIn();
    flushFrame();
    expect(itemOf(container, 'first').style.top).toBe(firstTop);
    expect(itemOf(container, 'second').style.top).toBe(secondTop);

    timeline.setRange({ start: '2026-01-01', end: '2026-02-01' });
    flushFrame();
    expect(itemOf(container, 'first').style.top).toBe(firstTop);
    expect(itemOf(container, 'second').style.top).toBe(secondTop);
  });
});

describe('rendering customization', () => {
  it('reuses keyed row and item roots across viewport-only renders', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    const renderItem = vi.fn((item: TimelineItemSnapshot<{ owner: string }>) => item.label ?? '');
    const renderRowLabel = vi.fn((row: { label: string }) => row.label);
    options.renderItem = renderItem;
    options.renderRowLabel = renderRowLabel;
    const timeline = createTimeline(container, options);
    const originalItem = itemOf(container);
    const originalRow = container.querySelector<HTMLElement>('.chronaxis-row');

    timeline.zoomIn();
    flushFrame();

    expect(itemOf(container)).toBe(originalItem);
    expect(container.querySelector('.chronaxis-row')).toBe(originalRow);
    expect(renderItem).toHaveBeenCalledTimes(1);
    expect(renderRowLabel).toHaveBeenCalledTimes(1);
  });

  it('refreshes only selection-sensitive item content when selection changes', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.items = [
      ...options.items,
      { id: 'other', rowId: 'row', start: '2026-01-12', label: 'Other', data: { owner: 'Bea' } },
    ];
    const calls: string[] = [];
    options.renderItem = (item, context) => {
      calls.push(`${item.id}:${context.selected}`);
      return item.label ?? '';
    };
    const timeline = createTimeline(container, options);
    calls.length = 0;

    timeline.selectItem('item');
    flushFrame();
    expect(calls).toEqual(['item:true']);

    calls.length = 0;
    timeline.selectItem('other');
    flushFrame();
    expect(calls.sort()).toEqual(['item:false', 'other:true']);
  });

  it('updates reused roots and removes stale consumer classes after data replacement', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.getItemClassName = (item) => `owner-${item.data?.owner.toLowerCase()}`;
    options.getRowClassName = (row) => `row-${row.label.toLowerCase().replace(/\s+/g, '-')}`;
    const timeline = createTimeline(container, options);
    const originalItem = itemOf(container);
    const originalRow = container.querySelector<HTMLElement>('.chronaxis-row')!;

    timeline.setData({
      rows: [{ id: 'row', label: 'Updated row' }],
      items: [{ id: 'item', rowId: 'row', start: '2026-01-08', label: 'Updated item', data: { owner: 'Bea' } }],
    });
    flushFrame();

    expect(itemOf(container)).toBe(originalItem);
    expect(itemOf(container).textContent).toBe('Updated item');
    expect(itemOf(container).getAttribute('aria-label')).toBe('Updated item');
    expect(itemOf(container).classList.contains('owner-alex')).toBe(false);
    expect(itemOf(container).classList.contains('owner-bea')).toBe(true);
    expect(container.querySelector('.chronaxis-row')).toBe(originalRow);
    expect(originalRow.classList.contains('row-original-row')).toBe(false);
    expect(originalRow.classList.contains('row-updated-row')).toBe(true);
  });

  it('restores item focus after an atomic large-data rebuild', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.items = Array.from({ length: 120 }, (_, index) => ({
      id: `item-${index}`,
      rowId: 'row',
      start: '2026-01-08',
      label: `Original ${index}`,
      data: { owner: 'Alex' },
    }));
    const timeline = createTimeline(container, options);
    itemOf(container, 'item-0').focus();

    timeline.setItems(options.items.map((item, index) => ({ ...item, label: `Updated ${index}` })));
    flushFrame();

    expect(itemOf(container, 'item-0').textContent).toBe('Updated 0');
    expect(document.activeElement).toBe(itemOf(container, 'item-0'));
  });

  it('keeps the live DOM intact when a callback fails during a large-data rebuild', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.items = Array.from({ length: 120 }, (_, index) => ({
      id: `item-${index}`,
      rowId: 'row',
      start: '2026-01-08',
      label: `Original ${index}`,
      data: { owner: 'Alex' },
    }));
    let shouldThrow = false;
    options.renderItem = (item) => {
      if (shouldThrow && item.id === 'item-60') throw new Error('Large renderer failed');
      return item.label ?? '';
    };
    const timeline = createTimeline(container, options);
    const original = itemOf(container, 'item-0');
    shouldThrow = true;

    timeline.setItems(options.items.map((item, index) => ({ ...item, label: `Updated ${index}` })));
    expect(flushFrame).toThrow('Large renderer failed');
    expect(itemOf(container, 'item-0')).toBe(original);
    expect(original.textContent).toBe('Original 0');
  });

  it('preserves default item, row, and tick labels without callbacks', () => {
    const container = containerAt(600);
    createTimeline(container, timelineOptions());
    expect(itemOf(container).textContent).toBe('Original item');
    expect(rowLabels(container)).toEqual(['Original row']);
    expect(container.querySelector('.chronaxis-tick-label')?.textContent).toBe('Jan 5');
  });

  it('renders custom strings as text inside the Chronaxis-owned item root', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.renderItem = () => '<strong>Safe text</strong>';
    createTimeline(container, options);
    const item = itemOf(container);

    expect(item.textContent).toBe('<strong>Safe text</strong>');
    expect(item.querySelector('strong')).toBeNull();
    expect(item.classList.contains('chronaxis-item')).toBe(true);
    expect(item.dataset.chronaxisItemId).toBe('item');
    expect(item.getAttribute('role')).toBe('button');
    expect(item.tabIndex).toBe(0);
    expect(item.getAttribute('aria-pressed')).toBe('false');
    expect(item.getAttribute('aria-label')).toBe('Original item');
  });

  it('accepts HTMLElement, Text, DocumentFragment, and null contents', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.items = [
      { id: 'element', rowId: 'row', start: '2026-01-05', label: 'Element' },
      { id: 'text', rowId: 'row', start: '2026-01-10', label: 'Text' },
      { id: 'fragment', rowId: 'row', start: '2026-01-15', label: 'Fragment' },
      { id: 'empty', rowId: 'row', start: '2026-01-20', label: 'Empty' },
    ];
    options.renderItem = (item) => {
      if (item.id === 'element') {
        const strong = container.ownerDocument.createElement('strong');
        strong.textContent = 'Strong';
        return strong;
      }
      if (item.id === 'text') return container.ownerDocument.createTextNode('Text node');
      if (item.id === 'fragment') {
        const fragment = container.ownerDocument.createDocumentFragment();
        fragment.append('First', container.ownerDocument.createElement('span'));
        return fragment;
      }
      return null;
    };
    createTimeline(container, options);

    expect(itemOf(container, 'element').querySelector('strong')?.textContent).toBe('Strong');
    expect(itemOf(container, 'text').textContent).toBe('Text node');
    expect(itemOf(container, 'fragment').textContent).toBe('First');
    expect(itemOf(container, 'empty').textContent).toBe('');
  });

  it('provides immutable typed snapshots and current selected context', () => {
    const container = containerAt(600);
    const calls: Array<{ item: TimelineItemSnapshot<{ owner: string }>; context: ItemRenderContext }> = [];
    const options = timelineOptions();
    options.renderItem = (item, context) => {
      calls.push({ item, context });
      return `${item.data?.owner}:${context.selected}`;
    };
    const timeline = createTimeline(container, options);
    expect(itemOf(container).textContent).toBe('Alex:false');
    expect(Object.isFrozen(calls[0]?.item)).toBe(true);
    expect(Object.isFrozen(calls[0]?.context)).toBe(true);

    timeline.selectItem('item');
    flushFrame();
    expect(itemOf(container).textContent).toBe('Alex:true');
    expect(itemOf(container).getAttribute('aria-pressed')).toBe('true');
  });

  it('uses the latest item snapshot and classes after setItems', () => {
    const container = containerAt(600);
    const seenLabels: string[] = [];
    const options = timelineOptions();
    options.renderItem = (item) => {
      seenLabels.push(item.label ?? '');
      return item.label ?? null;
    };
    options.getItemClassName = (item) => `status-${item.data?.owner.toLowerCase()}  emphasized`;
    const timeline = createTimeline(container, options);
    timeline.setItems([{
      id: 'item', rowId: 'row', start: '2026-01-08', label: 'Updated', data: { owner: 'Bea' },
    }]);
    flushFrame();

    const item = itemOf(container);
    expect(seenLabels.at(-1)).toBe('Updated');
    expect(item.textContent).toBe('Updated');
    expect(item.classList.contains('chronaxis-item')).toBe(true);
    expect(item.classList.contains('status-bea')).toBe(true);
    expect(item.classList.contains('emphasized')).toBe(true);
  });

  it('customizes row label contents and classes using current row snapshots', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.renderRowLabel = (row) => {
      const fragment = container.ownerDocument.createDocumentFragment();
      const strong = container.ownerDocument.createElement('strong');
      strong.textContent = row.label;
      fragment.append('◆ ', strong);
      return fragment;
    };
    options.getRowClassName = (row) => `team-${row.id} highlighted`;
    const timeline = createTimeline(container, options);
    let row = container.querySelector<HTMLElement>('.chronaxis-row')!;
    expect(row.dataset.chronaxisRowId).toBe('row');
    expect(row.classList.contains('chronaxis-row')).toBe(true);
    expect(row.classList.contains('team-row')).toBe(true);
    expect(row.querySelector('strong')?.textContent).toBe('Original row');

    timeline.setRows([{ id: 'row', label: 'Updated row' }]);
    flushFrame();
    row = container.querySelector<HTMLElement>('.chronaxis-row')!;
    expect(row.querySelector('strong')?.textContent).toBe('Updated row');
  });

  it('supports string and null row-label render results', () => {
    const stringOptions = timelineOptions();
    stringOptions.renderRowLabel = (row) => `<${row.label}>`;
    const stringContainer = containerAt(600);
    createTimeline(stringContainer, stringOptions);
    expect(stringContainer.querySelector('.chronaxis-row-label')?.textContent).toBe('<Original row>');

    const nullOptions = timelineOptions();
    nullOptions.renderRowLabel = () => null;
    const nullContainer = containerAt(600);
    createTimeline(nullContainer, nullOptions);
    expect(nullContainer.querySelector('.chronaxis-row-label')?.textContent).toBe('');
  });

  it('formats ticks with immutable public interval metadata across granularities', () => {
    const container = containerAt(600);
    const contexts: Array<{ unit: string; step: number; defaultLabel: string; frozen: boolean }> = [];
    const options = timelineOptions();
    options.formatTick = (context) => {
      contexts.push({
        unit: context.unit,
        step: context.step,
        defaultLabel: context.defaultLabel,
        frozen: Object.isFrozen(context),
      });
      return `${context.unit}:${context.step}`;
    };
    const timeline = createTimeline(container, options);
    expect(container.querySelector('.chronaxis-tick-label')?.textContent).toMatch(/^(day|week):/);
    expect(contexts.every((context) => context.frozen && context.defaultLabel.length > 0)).toBe(true);
    const initialUnit = contexts[0]?.unit;

    contexts.length = 0;
    timeline.setRange({ start: 0, end: 60 * 60 * 1000 });
    flushFrame();
    expect(contexts[0]?.unit).not.toBe(initialUnit);
    expect(container.querySelector('.chronaxis-tick-label')?.textContent).toMatch(/^(minute|hour):/);
  });

  it('leaves the live DOM intact after an item renderer failure and recovers later', () => {
    const container = containerAt(600);
    let shouldThrow = false;
    const options = timelineOptions();
    options.renderItem = (item) => {
      if (shouldThrow) throw new Error('Item renderer failed');
      return item.label ?? null;
    };
    const timeline = createTimeline(container, options);
    shouldThrow = true;
    timeline.setItems([{
      id: 'item', rowId: 'row', start: '2026-01-15', label: 'Committed update', data: { owner: 'Alex' },
    }]);
    expect(flushFrame).toThrow('Item renderer failed');
    expect(itemOf(container).textContent).toBe('Original item');
    expect(timeline.getSelectedItemId()).toBeNull();

    shouldThrow = false;
    timeline.zoomIn();
    flushFrame();
    expect(itemOf(container).textContent).toBe('Committed update');
  });

  it('leaves the live DOM intact after a row renderer failure and recovers later', () => {
    const container = containerAt(600);
    let shouldThrow = false;
    const options = timelineOptions();
    options.renderRowLabel = (row) => {
      if (shouldThrow) throw new Error('Row renderer failed');
      return row.label;
    };
    const timeline = createTimeline(container, options);
    shouldThrow = true;
    timeline.setRows([{ id: 'row', label: 'Committed row' }]);
    expect(flushFrame).toThrow('Row renderer failed');
    expect(rowLabels(container)).toEqual(['Original row']);

    shouldThrow = false;
    timeline.zoomIn();
    flushFrame();
    expect(rowLabels(container)).toEqual(['Committed row']);
  });

  it('preserves activation, focus, panning, zooming, and data updates with custom contents', () => {
    const container = containerAt(600);
    const options = timelineOptions();
    options.renderItem = (item) => {
      const span = container.ownerDocument.createElement('span');
      span.textContent = item.label ?? item.id;
      return span;
    };
    const timeline = createTimeline(container, options);
    const clicks = vi.fn();
    timeline.on('itemClick', clicks);
    itemOf(container).focus();
    itemOf(container).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    flushFrame();
    expect(clicks).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(itemOf(container));

    const beforePan = timeline.getRange();
    pointer(rootOf(container), 'pointerdown', { clientX: 350 });
    pointer(rootOf(container), 'pointermove', { clientX: 375 });
    pointer(rootOf(container), 'pointerup', { clientX: 375 });
    expect(timeline.getRange()).not.toEqual(beforePan);
    flushFrame();
    expect(document.activeElement).toBe(itemOf(container));
    timeline.zoomIn();
    flushFrame();
    expect(document.activeElement).toBe(itemOf(container));
    timeline.setItems([{
      id: 'item', rowId: 'row', start: '2026-01-07', label: 'Still interactive', data: { owner: 'Alex' },
    }]);
    flushFrame();
    expect(itemOf(container).querySelector('span')?.textContent).toBe('Still interactive');
  });

  it('keeps inline geometry stable when public theme variables are overridden', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const before = itemOf(container).style.cssText;
    container.style.setProperty('--chronaxis-item-border-color', '#000');
    container.style.setProperty('--chronaxis-item-border-radius', '12px');
    container.style.setProperty('--chronaxis-font-family', 'serif');
    notifyResize();
    flushFrame();
    expect(itemOf(container).style.cssText).toBe(before);
    expect(timeline.getRange()).toEqual({
      start: Date.UTC(2026, 0, 1),
      end: Date.UTC(2026, 1, 1),
    });
  });
});

describe('customization typing', () => {
  it('preserves item data types in rendering and class hooks', () => {
    type DemoData = { owner: string; status: 'active' | 'done' };
    type Options = TimelineOptions<DemoData>;
    expectTypeOf<NonNullable<Options['renderItem']>>()
      .parameter(0).toEqualTypeOf<TimelineItemSnapshot<DemoData>>();
    expectTypeOf<NonNullable<Options['getItemClassName']>>()
      .parameter(0).toEqualTypeOf<TimelineItemSnapshot<DemoData>>();

    if (false) {
      const renderItem = null as unknown as NonNullable<Options['renderItem']>;
      renderItem({} as TimelineItemSnapshot<DemoData>, { selected: false });
      // @ts-expect-error DemoData does not contain priority.
      renderItem({ data: { priority: 1 } } as TimelineItemSnapshot<DemoData>, { selected: false });
    }
  });
});

describe('rangeChange events', () => {
  it('emits after rendering with the latest range and latest synchronous source', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    const events: TimelineEventMap['rangeChange'][] = [];
    timeline.on('rangeChange', (event) => events.push(event));
    timeline.setRange({ start: 0, end: 1_000_000 });
    timeline.scrollTo(2_000_000);
    timeline.zoomIn();
    expect(events).toHaveLength(0);
    flushFrame();
    expect(events).toHaveLength(1);
    expect(events[0]?.source).toBe('zoomIn');
    expect(events[0]?.range).toEqual(timeline.getRange());
    expect(Object.isFrozen(events[0])).toBe(true);
    expect(Object.isFrozen(events[0]?.range)).toBe(true);
  });

  it('does not emit for unchanged state, including a round trip before rendering', () => {
    const timeline = createTimeline(containerAt(600), timelineOptions());
    const events = vi.fn();
    timeline.on('rangeChange', events);
    const initial = timeline.getRange();
    timeline.setRange(initial);
    expect(frames.size).toBe(0);
    timeline.setRange({ start: 0, end: 1_000 });
    timeline.setRange(initial);
    flushFrame();
    expect(events).not.toHaveBeenCalled();
  });

  it('reports sources for every viewport operation', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const root = rootOf(container);
    const sources: string[] = [];
    timeline.on('rangeChange', (event) => sources.push(event.source));

    timeline.setRange({ start: 0, end: 1_000_000 });
    flushFrame();
    timeline.fit();
    flushFrame();
    timeline.zoomIn();
    flushFrame();
    timeline.zoomOut();
    flushFrame();
    timeline.scrollTo(0);
    flushFrame();
    wheel(root, { deltaY: -100, ctrlKey: true });
    flushFrame();
    pointer(root, 'pointerdown', { clientX: 300 });
    pointer(root, 'pointermove', { clientX: 320 });
    flushFrame();
    pointer(root, 'pointercancel', { clientX: 320 });

    expect(sources).toEqual(['setRange', 'fit', 'zoomIn', 'zoomOut', 'scrollTo', 'wheel', 'pan']);
  });
});

describe('keyboard and focus', () => {
  it('makes items focusable buttons and activates with Enter and Space', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    const item = itemOf(container);
    const selectionSources: string[] = [];
    const clicks = vi.fn();
    timeline.on('selectionChange', (event) => selectionSources.push(event.source));
    timeline.on('itemClick', clicks);
    expect(item.tabIndex).toBe(0);
    expect(item.getAttribute('role')).toBe('button');
    expect(item.getAttribute('aria-label')).toBe('Original item');

    item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    item.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(selectionSources).toEqual(['keyboard']);
    expect(clicks).toHaveBeenCalledTimes(2);
  });

  it('restores item focus after rerender without stealing outside focus', () => {
    const container = containerAt(600);
    const timeline = createTimeline(container, timelineOptions());
    itemOf(container).focus();
    timeline.zoomIn();
    flushFrame();
    expect(document.activeElement).toBe(itemOf(container));

    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    timeline.zoomOut();
    flushFrame();
    expect(document.activeElement).toBe(outside);
  });
});
