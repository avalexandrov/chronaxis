import { Timeline, type TimelineInstance, type TimelineItem, type TimelineProps } from '@chronaxis/solid';

interface Task { owner: string }
const items: readonly TimelineItem<Task>[] = [
  { id: 'one', rowId: 'r', start: 5, data: { owner: 'Alex' } },
];
const rows = [{ id: 'r', label: 'Review' }];
const initialRange = { start: 0, end: 100 };

function inspect(value: TimelineInstance<Task> | null) {
  value?.fit();
}

<Timeline
  rows={rows}
  items={items}
  initialRange={initialRange}
  ref={inspect}
  class="timeline"
  renderItem={item => item.data?.owner.toUpperCase() ?? ''}
  onItemClick={event => event.item.data?.owner.toLowerCase()}
  onSelectionChange={event => event.selectedItem?.data?.owner.toUpperCase()}
/>;

// @ts-expect-error A range is required.
<Timeline rows={rows} items={items} />;
// @ts-expect-error Render callbacks retain the item type.
const invalid: TimelineProps<Task>['renderItem'] = item => item.data?.missing;
// @ts-expect-error The ref receives null on disposal.
const unsafe: TimelineProps<Task>['ref'] = (value: TimelineInstance<Task>) => value.fit();
void invalid;
void unsafe;
