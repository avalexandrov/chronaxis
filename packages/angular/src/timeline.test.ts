// @vitest-environment happy-dom
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TimelineComponent } from './index';

beforeAll(() => {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  return () => TestBed.resetTestEnvironment();
});

afterEach(() => {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();
});

function mount() {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
  const fixture = TestBed.createComponent(TimelineComponent);
  const component = fixture.componentInstance;
  expect(component.instance).toBeNull();
  const set = fixture.componentRef.setInput.bind(fixture.componentRef);
  set('rows', [{ id: 'a', label: 'Alpha' }]);
  set('items', [{ id: 'task', label: 'Task', rowId: 'a', start: 5 }]);
  set('initialRange', { start: 0, end: 100 });
  fixture.detectChanges();
  const host: HTMLElement = fixture.nativeElement;
  const instance = component.instance!;
  expect(host.querySelectorAll('.chronaxis')).toHaveLength(1);
  return { fixture, host, component, instance, set };
}

describe('TimelineComponent', () => {
  it('updates disjoint datasets together without resetting navigation', () => {
    const { fixture, component, instance, set } = mount();
    const update = vi.spyOn(instance, 'setData');
    instance.setRange({ start: 0, end: 50 });
    const range = instance.getRange();
    set('initialRange', { start: 200, end: 300 });
    set('overlap', { mode: 'stack' });
    fixture.detectChanges();
    expect(update).not.toHaveBeenCalled();
    set('rows', [{ id: 'b', label: 'Beta' }]);
    set('items', [{ id: 'other', rowId: 'b', start: 10 }]);
    fixture.detectChanges();
    expect(update).toHaveBeenCalledTimes(1);
    expect(component.instance).toBe(instance);
    expect(instance.getRange()).toEqual(range);
  });

  it('refreshes and restores the default renderer', async () => {
    const { fixture, host, set } = mount();
    set('renderItem', () => 'Custom');
    fixture.detectChanges();
    await vi.waitFor(() => expect(host.textContent).toContain('Custom'));
    set('renderItem', undefined);
    fixture.detectChanges();
    await vi.waitFor(() => expect(host.textContent).toContain('Task'));
  });

  it('forwards outputs and disposes the instance once', async () => {
    const { fixture, component, host, instance } = mount();
    const click = vi.fn();
    const selection = vi.fn();
    const range = vi.fn();
    component.itemClick.subscribe(click);
    component.selectionChange.subscribe(selection);
    component.rangeChange.subscribe(range);
    host.querySelector<HTMLElement>('[data-chronaxis-item-id="task"]')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(click).toHaveBeenCalledTimes(1);
    expect(selection).toHaveBeenCalledTimes(1);
    instance.setRange({ start: 0, end: 80 });
    await vi.waitFor(() => expect(range).toHaveBeenCalledTimes(1));
    const destroy = vi.spyOn(instance, 'destroy');
    fixture.destroy();
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(component.instance).toBeNull();
    expect(host.querySelector('.chronaxis')).toBeNull();
  });

  it('cancels the pending mount when destroyed before first render', () => {
    const fixture = TestBed.createComponent(TimelineComponent);
    fixture.destroy();
    TestBed.tick();
    expect(fixture.componentInstance.instance).toBeNull();
  });
});
