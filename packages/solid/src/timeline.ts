import { createEffect, mergeProps, onCleanup, onMount, splitProps, untrack, type JSX } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import {
  createTimeline, type ItemClickEvent, type RangeChangeEvent, type SelectionChangeEvent,
  type TimelineInstance, type TimelineOptions, type TimeRangeInput,
} from '@chronaxis/browser/runtime';

/** Chronaxis owns the div contents. Other HTML attributes go to the host. */
export type TimelineProps<T = unknown> =
  Omit<JSX.HTMLAttributes<HTMLDivElement>, 'ref' | 'children' | 'innerHTML' | 'textContent' | 'innerText'
    | 'onItemClick' | 'onRangeChange' | 'onSelectionChange'>
  & Omit<TimelineOptions<T>, 'range'>
  & {
    /** Applied on mount. Use the instance to navigate after mount. */
    initialRange: TimeRangeInput;
    ref?: (instance: TimelineInstance<T> | null) => void;
    onRangeChange?: (event: RangeChangeEvent) => void;
    onItemClick?: (event: ItemClickEvent<T>) => void;
    onSelectionChange?: (event: SelectionChangeEvent<T>) => void;
  };

/** A single browser timeline for the lifetime of the Solid component. */
export function Timeline<T = unknown>(props: TimelineProps<T>): JSX.Element {
  const [options, attributes] = splitProps(props, [
    'rows', 'items', 'initialRange', 'viewport', 'interactions', 'overlap',
    'defaultRowHeight', 'rulerHeight', 'rowLabelWidth', 'itemHeight', 'minimumItemWidth',
    'renderItem', 'renderRowLabel', 'formatTick', 'getItemClassName', 'getRowClassName',
    'onRangeChange', 'onItemClick', 'onSelectionChange', 'ref',
  ]);
  let host!: HTMLDivElement;
  let instance: TimelineInstance<T> | undefined;

  // Subscribe before mount so the first run only records the current references.
  // Browser reads of store contents and consumer callbacks stay outside the effect.
  createEffect<readonly unknown[]>(previous => {
    const next = [
      options.rows, options.items, options.renderItem, options.renderRowLabel,
      options.formatTick, options.getItemClassName, options.getRowClassName,
    ] as const;
    if (instance && previous && next.some((value, i) => value !== previous[i])) {
      untrack(() => instance?.setData({ rows: next[0], items: next[1] }));
    }
    return next;
  });

  onMount(() => {
    const timeline = createTimeline<T>(host, {
      range: options.initialRange,
      rows: options.rows,
      items: options.items,
      viewport: options.viewport,
      interactions: options.interactions,
      overlap: options.overlap,
      defaultRowHeight: options.defaultRowHeight,
      rulerHeight: options.rulerHeight,
      rowLabelWidth: options.rowLabelWidth,
      itemHeight: options.itemHeight,
      minimumItemWidth: options.minimumItemWidth,
      renderItem: (item, context) => options.renderItem
        ? options.renderItem(item, context) : item.label ?? '',
      renderRowLabel: row => options.renderRowLabel ? options.renderRowLabel(row) : row.label,
      formatTick: context => options.formatTick?.(context) ?? context.defaultLabel,
      getItemClassName: item => options.getItemClassName?.(item),
      getRowClassName: row => options.getRowClassName?.(row),
    });
    instance = timeline;
    const unsubscribers = [
      timeline.on('rangeChange', event => options.onRangeChange?.(event)),
      timeline.on('itemClick', event => options.onItemClick?.(event)),
      timeline.on('selectionChange', event => options.onSelectionChange?.(event)),
    ];
    const ref = options.ref;
    onCleanup(() => {
      for (const unsubscribe of unsubscribers) unsubscribe();
      timeline.destroy();
      instance = undefined;
      ref?.(null);
    });
    ref?.(timeline);
  });

  // Solid resolves the same module to the DOM or SSR implementation of the host.
  return Dynamic<'div'>(mergeProps(attributes, {
    component: 'div' as const,
    ref: (element: HTMLDivElement) => { host = element; },
  }));
}
