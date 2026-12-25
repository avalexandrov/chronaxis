import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Timeline, type ChronaxisSvelteHandle } from '../src/lib/index.js';
import { createProps } from './props.svelte.js';

let target: HTMLElement;
let handle: ChronaxisSvelteHandle<{ owner: string }> | undefined;
let props: ReturnType<typeof createProps>;
let frames: Map<number, FrameRequestCallback>;
let disconnect: ReturnType<typeof vi.fn>;

function render() {
  handle = mount(Timeline<{ owner: string }>, { target, props });
  flushSync();
  return handle.getInstance()!;
}

function update() {
  flushSync();
  const pending = [...frames.values()];
  frames.clear();
  pending.forEach(callback => callback(0));
}

function item(id: string) {
  return target.querySelector<HTMLElement>(`[data-chronaxis-item-id="${id}"]`)!;
}

beforeEach(() => {
  target = document.createElement('main');
  document.body.append(target);
  props = createProps();
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
  disconnect = vi.fn();
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect = disconnect;
  });
  frames = new Map();
  let id = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
});

afterEach(async () => {
  if (handle) await unmount(handle);
  handle = undefined;
  target.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Timeline', () => {
  it('renders stacked items in a single host and forwards div attributes', () => {
    const instance = render();
    expect(target.querySelectorAll('.chronaxis')).toHaveLength(1);
    expect(target.querySelector('.test-host')?.getAttribute('aria-label')).toBe('Schedule');
    expect(item('a').style.top).not.toBe(item('b').style.top);
    expect(instance.getRange()).toEqual({ start: 0, end: 100 });
    props.class = 'updated';
    update();
    expect(target.querySelector('.updated .chronaxis')).toBeTruthy();
  });

  it('batches paired replacements, retaining the root and navigated viewport', () => {
    const instance = render();
    const root = target.querySelector('.chronaxis');
    const sync = vi.spyOn(instance, 'setData');
    instance.zoomIn();
    const navigated = instance.getRange();
    instance.selectItem('a');
    props.initialRange = { start: 500, end: 900 };
    props.overlap = { mode: 'overlay' };
    update();
    expect(sync).not.toHaveBeenCalled();
    props.rows = [{ id: 'other', label: 'Delivery' }];
    props.items = [{ id: 'c', rowId: 'other', start: 45, label: 'Third' }];
    update();
    expect(sync).toHaveBeenCalledTimes(1);
    expect(handle!.getInstance()).toBe(instance);
    expect(target.querySelector('.chronaxis')).toBe(root);
    expect(instance.getRange()).toEqual(navigated);
    expect(instance.getSelectedItemId()).toBeNull();
    expect(item('c').textContent).toBe('Third');
    expect(item('a')).toBeNull();
  });

  it('does not track nested reads during data synchronization', () => {
    const instance = render();
    const sync = vi.spyOn(instance, 'setData');
    props.items = [...props.items];
    update();
    props.items[0]!.data!.owner = 'Ada';
    update();
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it('refreshes rendering callbacks together and restores defaults on removal', () => {
    const instance = render();
    const sync = vi.spyOn(instance, 'setData');
    props.renderItem = item => item.data!.owner;
    props.renderRowLabel = row => row.label.toUpperCase();
    props.getItemClassName = () => 'custom';
    props.getRowClassName = () => 'custom-row';
    props.formatTick = () => 'Tick';
    update();
    expect(sync).toHaveBeenCalledTimes(1);
    expect(item('a').textContent).toBe('Mina');
    expect(item('a').classList.contains('custom')).toBe(true);
    expect(target.querySelector('.custom-row')?.textContent).toContain('DESIGN');
    expect(target.textContent).toContain('Tick');
    props.renderItem = props.renderRowLabel = props.getItemClassName = undefined;
    props.getRowClassName = props.formatTick = undefined;
    update();
    expect(item('a').textContent).toBe('First');
    expect(target.textContent).toContain('Design');
    expect(target.textContent).not.toContain('Tick');
    expect(target.querySelector('.custom, .custom-row')).toBeNull();
  });

  it('routes events to current callbacks without refreshing data', () => {
    const old = vi.fn();
    props.onSelectionChange = old;
    const instance = render();
    const sync = vi.spyOn(instance, 'setData');
    const selection = vi.fn();
    const click = vi.fn();
    const range = vi.fn();
    props.onSelectionChange = selection;
    props.onItemClick = click;
    props.onRangeChange = range;
    update();
    item('a').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    instance.zoomIn();
    update();
    expect(selection).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledWith(expect.objectContaining({ item: expect.objectContaining({ data: { owner: 'Mina' } }) }));
    expect(range).toHaveBeenCalledWith(expect.objectContaining({ source: 'zoomIn' }));
    props.onSelectionChange = undefined;
    update();
    instance.clearSelection();
    expect(selection).toHaveBeenCalledTimes(1);
    expect(old).not.toHaveBeenCalled();
    expect(sync).not.toHaveBeenCalled();
  });

  it('clears the handle, cancels work and disconnects on unmount', async () => {
    const instance = render();
    const destroy = vi.spyOn(instance, 'destroy');
    instance.zoomIn();
    await unmount(handle!);
    expect(handle!.getInstance()).toBeNull();
    handle = undefined;
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);
    expect(target.querySelector('.chronaxis')).toBeNull();
    render();
    expect(target.querySelectorAll('.chronaxis')).toHaveLength(1);
  });
});
