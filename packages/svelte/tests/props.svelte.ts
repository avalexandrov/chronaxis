import type { TimelineProps } from '../src/lib/index.js';

export function createProps() {
  const props = $state<TimelineProps<{ owner: string }>>({
    rows: [{ id: 'row', label: 'Design' }],
    items: [
      { id: 'a', rowId: 'row', start: 10, end: 60, label: 'First', data: { owner: 'Mina' } },
      { id: 'b', rowId: 'row', start: 40, end: 80, label: 'Second', data: { owner: 'Alex' } },
    ],
    initialRange: { start: 0, end: 100 },
    viewport: { minZoomDuration: 1 },
    overlap: { mode: 'stack' },
    class: 'test-host',
    'aria-label': 'Schedule',
  });
  return props;
}
