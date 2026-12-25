import { Component, computed, signal, viewChild } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  TimelineComponent, type ItemClassNameGetter, type ItemRenderer, type TimelineData,
  type TimelineItemSnapshot, type TimeRange,
} from '@chronaxis/angular';

interface Task { owner: string; short: string }

const plan: TimelineData<Task> = {
  rows: [
    { id: 'design', label: 'Design' },
    { id: 'build', label: 'Engineering' },
    { id: 'qa', label: 'Testing' },
  ],
  items: [
    { id: 'flows', rowId: 'design', label: 'User flows', start: '2026-03-02', end: '2026-03-10', data: { short: 'Flows', owner: 'Mina' } },
    { id: 'review', rowId: 'design', label: 'Design review', start: '2026-03-07', end: '2026-03-15', data: { short: 'UX', owner: 'Alex' } },
    { id: 'api', rowId: 'build', label: 'API integration', start: '2026-03-05', end: '2026-03-16', data: { short: 'API', owner: 'Nora' } },
    { id: 'client', rowId: 'build', label: 'Client build', start: '2026-03-17', end: '2026-03-25', data: { short: 'Build', owner: 'Ben' } },
    { id: 'tests', rowId: 'qa', label: 'Regression tests', start: '2026-03-14', end: '2026-03-23', data: { short: 'Tests', owner: 'Iris' } },
    { id: 'signoff', rowId: 'qa', label: 'Sign-off', start: '2026-03-24', end: '2026-03-29', data: { short: 'QA', owner: 'Alex' } },
  ],
};

const date = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

@Component({
  selector: 'app-root',
  imports: [TimelineComponent],
  templateUrl: './app.html',
})
class App {
  readonly timeline = viewChild(TimelineComponent<Task>);
  readonly visible = signal(true);
  readonly launch = signal(false);
  readonly selected = signal<TimelineItemSnapshot<Task> | null>(null);
  readonly initialRange = { start: Date.UTC(2026, 2, 1), end: Date.UTC(2026, 3, 1) };
  readonly range = signal<TimeRange>(this.initialRange);
  readonly dates = computed(() => date.formatRange(this.range().start, this.range().end));
  readonly itemClass: ItemClassNameGetter<Task> = item => 'team-' + item.rowId;
  readonly renderTask: ItemRenderer<Task> = item => {
    const label = document.createElement('span');
    label.className = 'task-label';
    label.textContent = item.label ?? item.id;
    label.dataset.short = item.data?.short ?? label.textContent;
    return label;
  };
  readonly data = computed<TimelineData<Task>>(() => this.launch() ? {
    rows: [...plan.rows, { id: 'launch', label: 'Launch' }],
    items: [...plan.items, {
      id: 'release', rowId: 'launch', label: 'Rollout', start: '2026-03-23', end: '2026-03-31',
      data: { short: 'Ship', owner: 'Sam' },
    }],
  } : plan);

  toggleTimeline() {
    this.visible.update(value => !value);
    this.selected.set(null);
    this.range.set(this.initialRange);
  }
}

bootstrapApplication(App);
