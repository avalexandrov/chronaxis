import { batch, createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Timeline, type TimelineInstance, type TimelineProps } from '../src/index.js';

interface Task { owner: string }
let target: HTMLElement;
let dispose: (() => void) | undefined;
let frames: Map<number, FrameRequestCallback>;
let disconnect: ReturnType<typeof vi.fn>;

beforeEach(() => {
  target = document.createElement('main');
  document.body.append(target);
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

afterEach(() => {
  dispose?.();
  dispose = undefined;
  target.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function flush() {
  const pending = [...frames.values()];
  frames.clear();
  pending.forEach(callback => callback(0));
}

function item(id: string) {
  return target.querySelector<HTMLElement>(`[data-chronaxis-item-id="${id}"]`)!;
}

function mount() {
  const [rows, setRows] = createSignal<TimelineProps<Task>['rows']>([{ id: 'r', label: 'Design' }]);
  const [items, setItems] = createSignal<TimelineProps<Task>['items']>([
    { id: 'a', rowId: 'r', start: 10, end: 60, label: 'First', data: { owner: 'Mina' } },
    { id: 'b', rowId: 'r', start: 40, end: 80, label: 'Second', data: { owner: 'Alex' } },
  ]);
  const [props, setProps] = createSignal<Partial<TimelineProps<Task>>>({});
  const ref = vi.fn<(instance: TimelineInstance<Task> | null) => void>();
  dispose = render(() => (
    <Timeline<Task>
      rows={rows()} items={items()} initialRange={{ start: 0, end: 100 }}
      overlap={{ mode: 'stack' }} viewport={{ minZoomDuration: 1 }}
      class="host" aria-label="Schedule" {...props()} ref={ref}
    />
  ), target);
  expect(ref).toHaveBeenCalledTimes(1);
  const instance = ref.mock.calls[0]![0]!;
  return { instance, ref, setRows, setItems, setProps, sync: vi.spyOn(instance, 'setData') };
}

describe('Timeline', () => {
  it('renders stacked items and forwards only host attributes', () => {
    const { instance, setProps, sync } = mount();
    const host = target.querySelector('.host')!;
    expect(host.getAttribute('aria-label')).toBe('Schedule');
    expect(host.hasAttribute('rows')).toBe(false);
    expect(item('a').style.top).not.toBe(item('b').style.top);
    setProps({ class: 'updated', initialRange: { start: 100, end: 200 }, overlap: { mode: 'overlay' } });
    flush();
    expect(host.className).toBe('updated');
    expect(instance.getRange()).toEqual({ start: 0, end: 100 });
    expect(sync).not.toHaveBeenCalled();
  });

  it('batches disjoint row and item replacements while retaining the viewport', () => {
    const { instance, sync, setRows, setItems, ref } = mount();
    const root = target.querySelector('.chronaxis');
    instance.zoomIn();
    const range = instance.getRange();
    instance.selectItem('a');
    batch(() => {
      setRows([{ id: 'new', label: 'Development' }]);
      setItems([{ id: 'c', rowId: 'new', start: 50, label: 'Third' }]);
    });
    flush();
    expect(sync).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledTimes(1);
    expect(target.querySelector('.chronaxis')).toBe(root);
    expect(instance.getRange()).toEqual(range);
    expect(instance.getSelectedItemId()).toBeNull();
    expect(item('c').textContent).toBe('Third');
    expect(item('a')).toBeNull();
  });

  it('refreshes rendering functions together and restores defaults when removed', () => {
    const { sync, setProps } = mount();
    setProps({
      renderItem: entry => entry.data!.owner,
      renderRowLabel: row => row.label.toUpperCase(),
      getItemClassName: () => 'custom',
      getRowClassName: () => 'custom-row',
      formatTick: () => 'Tick',
    });
    flush();
    expect(sync).toHaveBeenCalledTimes(1);
    expect(item('a').textContent).toBe('Mina');
    expect(item('a').classList.contains('custom')).toBe(true);
    expect(target.querySelector('.custom-row')?.textContent).toContain('DESIGN');
    expect(target.textContent).toContain('Tick');
    setProps({});
    flush();
    expect(item('a').textContent).toBe('First');
    expect(target.textContent).toContain('Design');
    expect(target.textContent).not.toContain('Tick');
    expect(target.querySelector('.custom, .custom-row')).toBeNull();
  });

  it('uses the latest event handlers without tracking their signal reads', () => {
    const { instance, sync, setProps, setItems } = mount();
    const [value, setValue] = createSignal(0);
    const old = vi.fn();
    const click = vi.fn();
    const range = vi.fn();
    const selection = vi.fn(() => value());
    setProps({ onSelectionChange: old });
    setProps({ onItemClick: click, onRangeChange: range, onSelectionChange: selection });
    item('a').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    instance.zoomIn();
    flush();
    expect(click).toHaveBeenCalledWith(expect.objectContaining({ item: expect.objectContaining({ data: { owner: 'Mina' } }) }));
    expect(range).toHaveBeenCalledWith(expect.objectContaining({ source: 'zoomIn' }));
    expect(selection).toHaveBeenCalledTimes(1);
    expect(old).not.toHaveBeenCalled();
    expect(sync).not.toHaveBeenCalled();
    setItems([]);
    setValue(1);
    expect(selection).toHaveBeenCalledTimes(2);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it('destroys once, clears the ref, and remounts with one root', () => {
    const { instance, ref } = mount();
    const destroy = vi.spyOn(instance, 'destroy');
    instance.zoomIn();
    dispose!();
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledTimes(2);
    expect(ref).toHaveBeenLastCalledWith(null);
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);
    expect(target.querySelector('.chronaxis')).toBeNull();
    mount();
    expect(target.querySelectorAll('.chronaxis')).toHaveLength(1);
  });
});
