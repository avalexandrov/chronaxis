import { createSignal, Show } from 'solid-js';
import { Timeline } from '@chronaxis/solid';

export function App() {
  const [visible, setVisible] = createSignal(true);
  const [activations, setActivations] = createSignal(0);
  return (
    <main>
      <button onClick={() => setVisible(value => !value)}>Toggle timeline</button>
      <Show when={visible()}>
        <Timeline
          id="timeline"
          rows={[{ id: 'release', label: 'Release' }]}
          items={[{ id: 'review', rowId: 'release', label: 'Review', start: 10, end: 70 }]}
          initialRange={{ start: 0, end: 100 }}
          onItemClick={() => setActivations(count => count + 1)}
        />
      </Show>
      <p role="status">Activations: {activations()}</p>
    </main>
  );
}
