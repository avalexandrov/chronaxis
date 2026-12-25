<script lang="ts" generics="T = unknown">
  import { onMount, untrack } from 'svelte';
  import { createTimeline, type TimelineInstance } from '@chronaxis/browser/runtime';
  import type { TimelineProps } from './types.js';

  let {
    rows, items, initialRange, viewport, interactions, overlap,
    defaultRowHeight, rulerHeight, rowLabelWidth, itemHeight, minimumItemWidth,
    renderItem, renderRowLabel, formatTick, getItemClassName, getRowClassName,
    onRangeChange, onItemClick, onSelectionChange, ...attributes
  }: TimelineProps<T> = $props();

  let host: HTMLDivElement;
  let instance: TimelineInstance<T> | null = null;
  let synced: ReturnType<typeof inputs> | undefined;

  export function getInstance(): TimelineInstance<T> | null {
    return instance;
  }

  function inputs() {
    return [rows, items, renderItem, renderRowLabel, formatTick, getItemClassName, getRowClassName] as const;
  }

  onMount(() => {
    synced = inputs();
    const timeline = createTimeline<T>(host, {
      range: initialRange, rows, items, viewport, interactions, overlap,
      defaultRowHeight, rulerHeight, rowLabelWidth, itemHeight, minimumItemWidth,
      renderItem: (item, context) => renderItem ? renderItem(item, context) : item.label ?? '',
      renderRowLabel: row => renderRowLabel ? renderRowLabel(row) : row.label,
      formatTick: context => formatTick?.(context) ?? context.defaultLabel,
      getItemClassName: item => getItemClassName?.(item),
      getRowClassName: row => getRowClassName?.(row),
    });
    instance = timeline;
    const unsubscribers = [
      timeline.on('rangeChange', event => onRangeChange?.(event)),
      timeline.on('itemClick', event => onItemClick?.(event)),
      timeline.on('selectionChange', event => onSelectionChange?.(event)),
    ];
    return () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
      timeline.destroy();
      instance = null;
      synced = undefined;
    };
  });

  // Observe only top-level replacements. The browser may read thousands of
  // nested values and call consumer callbacks during a single data update.
  $effect(() => {
    const next = inputs();
    if (!instance || next.every((value, i) => value === synced?.[i])) return;
    untrack(() => instance?.setData({ rows, items }));
    synced = next;
  });
</script>

<div {...attributes} bind:this={host}></div>
