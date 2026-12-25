<script lang="ts">
  import {
    Timeline, type ChronaxisSvelteHandle, type TimelineData,
    type TimelineItem, type TimelineItemSnapshot,
  } from '@chronaxis/svelte';

  interface Session { engineer: string; room: string }
  const time = (hour: number) => Date.UTC(2026, 3, 17, hour);
  const initialRange = { start: time(8), end: time(20) };
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' });
  const calendar = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });

  function session(rowId: string, label: string, start: number, end: number, engineer: string, room: string): TimelineItem<Session> {
    return { id: label, rowId, label, start: time(start), end: time(end), data: { engineer, room } };
  }

  const schedule: TimelineData<Session> = {
    rows: [
      { id: 'record', label: 'Recording' },
      { id: 'edit', label: 'Editing' },
      { id: 'mix', label: 'Mixing' },
    ],
    items: [
      session('record', 'Drums', 9, 12, 'Lea', 'Studio A'),
      session('record', 'Guitar', 11, 14, 'Max', 'Studio B'),
      session('record', 'Vocals', 15, 19, 'Lea', 'Studio A'),
      session('edit', 'Cuts', 10, 13, 'Jo', 'Suite 1'),
      session('edit', 'Timing', 14, 17, 'Jo', 'Suite 1'),
      session('mix', 'Balance', 12, 15, 'Iris', 'Mix room'),
      session('mix', 'Review', 16, 19, 'Iris', 'Mix room'),
    ],
  };
  let timeline: ChronaxisSvelteHandle<Session> | undefined;
  let mastering = $state(false);
  let range = $state.raw(initialRange);
  let selected = $state.raw<TimelineItemSnapshot<Session> | null>(null);
  const data = $derived<TimelineData<Session>>(mastering ? {
    rows: [...schedule.rows, { id: 'master', label: 'Mastering' }],
    items: [...schedule.items, session('master', 'Final pass', 16, 20, 'Sam', 'Suite 2')],
  } : schedule);
</script>

<main>
  <header>
    <div class="brand">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M3 14v4m5-9v14m5-19v24m6-18v12m5-15v18m5-12v6" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
      </svg>
      Chronaxis
    </div>
    <span>Svelte 5 preview</span>
  </header>

  <div class="title">
    <div>
      <h1>Studio schedule</h1>
      <p>Drag to pan. Select a session to see its room and engineer.</p>
    </div>
    <button class="accent" onclick={() => mastering = !mastering}>
      {mastering ? 'Remove mastering' : 'Add mastering'}
    </button>
  </div>

  <section aria-label="Session planner">
    <div class="toolbar">
      <div class="range">
        <strong>{calendar.formatRange(range.start, range.end)}</strong>
        <span>{clock.format(range.start)} – {clock.format(range.end)} UTC</span>
      </div>
      <div class="controls">
        <button onclick={() => timeline?.getInstance()?.zoomOut()}>Zoom out</button>
        <button onclick={() => timeline?.getInstance()?.zoomIn()}>Zoom in</button>
        <button onclick={() => timeline?.getInstance()?.setRange(initialRange)}>Reset view</button>
      </div>
    </div>

    <Timeline
      bind:this={timeline}
      role="region"
      aria-label="Studio sessions"
      rows={data.rows}
      items={data.items}
      {initialRange}
      viewport={{ minZoomDuration: 60 * 60 * 1000, maxZoomDuration: 24 * 60 * 60 * 1000 }}
      overlap={{ mode: 'stack' }}
      rowLabelWidth={108}
      defaultRowHeight={74}
      itemHeight={36}
      getItemClassName={item => 'session-' + item.rowId}
      formatTick={tick => clock.format(tick.time)}
      onRangeChange={event => range = event.range}
      onSelectionChange={event => selected = event.selectedItem}
    />

    <div class="details">
      <div role="status">
        {#if selected}
          <strong>{selected.label}</strong> · {selected.data?.room} · Engineer: {selected.data?.engineer}
          <span>{clock.format(selected.start)} – {clock.format(selected.end)} UTC</span>
        {:else}
          No session selected
        {/if}
      </div>
      {#if selected}
        <button onclick={() => timeline?.getInstance()?.clearSelection()}>Clear selection</button>
      {/if}
    </div>
  </section>
</main>
