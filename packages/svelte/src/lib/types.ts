import type { HTMLAttributes } from 'svelte/elements';
import type {
  ItemClickEvent, RangeChangeEvent, SelectionChangeEvent, TimeRangeInput,
  TimelineInstance, TimelineOptions,
} from '@chronaxis/browser/runtime';

/** The component owns the div's contents. Remaining HTML attributes go to the host. */
export type TimelineProps<T = unknown> =
  Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof TimelineOptions<T>>
  & Omit<TimelineOptions<T>, 'range'>
  & {
    /** Applied on mount. Use getInstance()?.setRange() for later changes. */
    initialRange: TimeRangeInput;
    onRangeChange?: (event: RangeChangeEvent) => void;
    onItemClick?: (event: ItemClickEvent<T>) => void;
    onSelectionChange?: (event: SelectionChangeEvent<T>) => void;
  };

/** Exposed by bind:this. The component owns the instance lifecycle. */
export interface ChronaxisSvelteHandle<T = unknown> {
  getInstance(): TimelineInstance<T> | null;
}
