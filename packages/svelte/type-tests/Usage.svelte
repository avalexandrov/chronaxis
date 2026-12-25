<script lang="ts">
  import {
    Timeline, type ChronaxisSvelteHandle, type TimelineInstance, type TimelineItem, type TimelineProps,
  } from '@chronaxis/svelte';

  interface Task { owner: string }
  const items: readonly TimelineItem<Task>[] = [
    { id: 'a', rowId: 'r', start: 5, data: { owner: 'Alex' } },
  ];
  let timeline: ChronaxisSvelteHandle<Task> | undefined;
  function show(owner: string | undefined, instance?: TimelineInstance<Task> | null) {
    if (owner) instance?.fit();
  }

  // @ts-expect-error Item renderers must use the declared data shape.
  const invalid: TimelineProps<Task>['renderItem'] = item => item.data?.missing;
  // @ts-expect-error initialRange is required.
  const incomplete: TimelineProps<Task> = { rows: [], items };
  void invalid;
  void incomplete;
</script>

<Timeline
  bind:this={timeline}
  class="timeline"
  rows={[{ id: 'r', label: 'Review' }]}
  {items}
  initialRange={{ start: 0, end: 100 }}
  renderItem={item => item.data?.owner ?? ''}
  onItemClick={event => show(event.item.data?.owner, timeline?.getInstance())}
  onSelectionChange={event => show(event.selectedItem?.data?.owner)}
/>
