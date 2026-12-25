import { batch, createSignal, Show } from 'solid-js';
import { render } from 'solid-js/web';
import {
  Timeline, type TimelineInstance, type TimelineItem, type TimelineItemSnapshot, type TimelineRow,
} from '@chronaxis/solid';
import '@chronaxis/browser/styles.css';
import './style.css';

interface Observation { observer: string }
const time = (hour: number) => Date.UTC(2026, 9, 18, hour);
const night = { start: time(20), end: time(30) };
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

function booking(rowId: string, label: string, start: number, end: number, observer: string): TimelineItem<Observation> {
  return { id: label, rowId, label, start: time(start), end: time(end), data: { observer } };
}

const domes: TimelineRow[] = [
  { id: 'north', label: 'North' },
  { id: 'east', label: 'East' },
  { id: 'west', label: 'West' },
];
const bookings = [
  booking('north', 'Vega', 20, 23, 'Nora'),
  booking('north', 'Deneb', 22, 25, 'Lin'),
  booking('north', 'Capella', 26, 29, 'Nora'),
  booking('east', 'M31', 21, 24, 'Ari'),
  booking('east', 'M45', 25, 29, 'Ari'),
  booking('west', 'Polaris', 20, 24, 'Mina'),
  booking('west', 'Rigel', 26, 30, 'Ben'),
];

function App() {
  let instance: TimelineInstance<Observation> | null = null;
  const [rows, setRows] = createSignal(domes);
  const [items, setItems] = createSignal(bookings);
  const [selected, setSelected] = createSignal<TimelineItemSnapshot<Observation> | null>(null);
  const [range, setRange] = createSignal(night);
  const hasSouth = () => rows().length > domes.length;

  function toggleSouth() {
    const remove = hasSouth();
    batch(() => {
      setRows(remove ? domes : [...domes, { id: 'south', label: 'South' }]);
      setItems(remove ? bookings : [...bookings, booking('south', 'M42', 26, 30, 'Sam')]);
    });
  }

  return (
    <main>
      <header>
        <div class="brand">
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="10" fill="currentColor" />
            <ellipse cx="16" cy="16" rx="16" ry="5" transform="rotate(-32 16 16)" stroke="currentColor" fill="none" stroke-width="2" />
          </svg>
          Chronaxis
        </div>
        <span>Solid preview</span>
      </header>
      <div class="intro">
        <p class="date">18–19 October 2026</p>
        <h1>Observatory bookings</h1>
        <p>Each row shows one dome. Select a target to see the observer and time slot.</p>
      </div>
      <section aria-label="Observing plan">
        <div class="toolbar">
          <strong>{clock.format(range().start)} – {clock.format(range().end)} UTC</strong>
          <div class="controls">
            <button onClick={() => instance?.zoomOut()}>Zoom out</button>
            <button onClick={() => instance?.zoomIn()}>Zoom in</button>
            <button onClick={() => instance?.setRange(night)}>Full night</button>
          </div>
        </div>
        <Timeline
          ref={value => { instance = value; }}
          role="region"
          aria-label="Telescope bookings"
          rows={rows()} items={items()} initialRange={night}
          overlap={{ mode: 'stack' }} viewport={{ minZoomDuration: 3600000, maxZoomDuration: 86400000 }}
          defaultRowHeight={70} rowLabelWidth={90} itemHeight={34}
          getItemClassName={item => 'dome-' + item.rowId}
          formatTick={tick => clock.format(tick.time)}
          onRangeChange={event => setRange(event.range)}
          onSelectionChange={event => setSelected(event.selectedItem)}
        />
        <div class="details">
          <div role="status">
            <Show when={selected()} fallback="No booking selected">
              {item => <>
                <strong>{item().label}</strong> · Observer: {item().data?.observer}
                <span> {clock.format(item().start)} – {clock.format(item().end)} UTC</span>
              </>}
            </Show>
          </div>
          <Show when={selected()}>
            <button onClick={() => instance?.clearSelection()}>Clear selection</button>
          </Show>
        </div>
      </section>
      <footer>
        <button class="accent" onClick={toggleSouth}>{hasSouth() ? 'Remove south dome' : 'Add south dome'}</button>
        <span>Drag the timeline to pan.</span>
      </footer>
    </main>
  );
}

render(App, document.getElementById('app')!);
