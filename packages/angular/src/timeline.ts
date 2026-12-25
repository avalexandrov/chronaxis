import {
  afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef,
  inject, Input, output, type OnChanges, type SimpleChanges,
} from '@angular/core';
import {
  createTimeline, type ItemClassNameGetter, type ItemClickEvent, type ItemRenderer,
  type OverlapOptions, type RangeChangeEvent, type RowClassNameGetter,
  type RowLabelRenderer, type SelectionChangeEvent, type TickFormatter,
  type TimeRangeInput, type TimelineInstance, type TimelineInteractionOptions,
  type TimelineItem, type TimelineRow, type TimelineViewportOptions,
} from '@chronaxis/browser/runtime';

const reactiveInputs = [
  'rows', 'items', 'renderItem', 'renderRowLabel', 'formatTick', 'getItemClassName', 'getRowClassName',
] as const;

/** Owns the host element. Chronaxis owns its contents and viewport. */
@Component({
  selector: 'chronaxis-timeline',
  standalone: true,
  template: '',
  styles: [':host { display: block; }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineComponent<T = unknown> implements OnChanges {
  @Input({ required: true }) rows!: readonly TimelineRow[];
  @Input({ required: true }) items!: readonly TimelineItem<T>[];
  /** Applied on mount. Use instance.setRange for later changes. */
  @Input({ required: true }) initialRange!: TimeRangeInput;
  @Input() viewport?: TimelineViewportOptions;
  @Input() interactions?: TimelineInteractionOptions;
  @Input() overlap?: OverlapOptions;
  @Input() defaultRowHeight?: number;
  @Input() rulerHeight?: number;
  @Input() rowLabelWidth?: number;
  @Input() itemHeight?: number;
  @Input() minimumItemWidth?: number;

  @Input() renderItem?: ItemRenderer<T>;
  @Input() renderRowLabel?: RowLabelRenderer;
  @Input() formatTick?: TickFormatter;
  @Input() getItemClassName?: ItemClassNameGetter<T>;
  @Input() getRowClassName?: RowClassNameGetter;

  readonly rangeChange = output<RangeChangeEvent>();
  readonly itemClick = output<ItemClickEvent<T>>();
  readonly selectionChange = output<SelectionChangeEvent<T>>();

  private timeline: TimelineInstance<T> | null = null;

  /** Available after the first client render until destruction. */
  get instance(): TimelineInstance<T> | null {
    return this.timeline;
  }

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const timeline = createTimeline<T>(host, {
        range: this.initialRange,
        rows: this.rows,
        items: this.items,
        viewport: this.viewport,
        interactions: this.interactions,
        overlap: this.overlap,
        defaultRowHeight: this.defaultRowHeight,
        rulerHeight: this.rulerHeight,
        rowLabelWidth: this.rowLabelWidth,
        itemHeight: this.itemHeight,
        minimumItemWidth: this.minimumItemWidth,
        renderItem: (item, context) => this.renderItem
          ? this.renderItem(item, context) : item.label ?? '',
        renderRowLabel: (row) => this.renderRowLabel ? this.renderRowLabel(row) : row.label,
        formatTick: (context) => this.formatTick?.(context) ?? context.defaultLabel,
        getItemClassName: (item) => this.getItemClassName?.(item),
        getRowClassName: (row) => this.getRowClassName?.(row),
      });
      this.timeline = timeline;
      const subscriptions = [
        timeline.on('rangeChange', event => this.rangeChange.emit(event)),
        timeline.on('itemClick', event => this.itemClick.emit(event)),
        timeline.on('selectionChange', event => this.selectionChange.emit(event)),
      ];
      destroyRef.onDestroy(() => {
        for (const unsubscribe of subscriptions) unsubscribe();
        timeline.destroy();
        this.timeline = null;
      });
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Angular delivers all input replacements for this check together.
    if (this.timeline && reactiveInputs.some(key => changes[key])) {
      this.timeline.setData({ rows: this.rows, items: this.items });
    }
  }
}
