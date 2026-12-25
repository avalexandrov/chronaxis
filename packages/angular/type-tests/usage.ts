import { Component } from '@angular/core';
import type { TimelineInstance, TimelineItem } from '@chronaxis/angular';
import { TimelineComponent } from '@chronaxis/angular';

interface Task { owner: string }

@Component({
  imports: [TimelineComponent],
  template: `
    <chronaxis-timeline #timeline [rows]="[]" [items]="items"
      [initialRange]="{ start: 0, end: 100 }"
      (itemClick)="inspect($event.item.data, timeline.instance)"
      (selectionChange)="inspect($event.selectedItem?.data, timeline.instance)" />
  `,
})
export class Consumer {
  readonly items: TimelineItem<Task>[] = [];
  inspect(task: Task | undefined, instance: TimelineInstance<Task> | null): void {
    instance?.getRange();
    task?.owner.toUpperCase();
  }
}

declare const timeline: TimelineComponent<Task>;
// @ts-expect-error The renderer must use the declared data shape.
timeline.renderItem = item => item.data?.missing;
// @ts-expect-error The browser instance is read-only.
timeline.instance = null;
