import { Component, signal } from '@angular/core';
import { TimelineComponent } from '@chronaxis/angular';

@Component({
  selector: 'app-root',
  imports: [TimelineComponent],
  template: `
    <button (click)="visible.set(!visible())">Toggle timeline</button>
    @if (visible()) {
      <chronaxis-timeline [rows]="rows" [items]="items" [initialRange]="range"
        (itemClick)="activate()" />
    }
    <p role="status">Activations: {{ activations() }}</p>
  `,
})
export class App {
  readonly visible = signal(true);
  readonly activations = signal(0);
  readonly rows = [{ id: 'release', label: 'Release' }];
  readonly items = [{ id: 'review', rowId: 'release', label: 'Review', start: 10, end: 70 }];
  readonly range = { start: 0, end: 100 };

  activate() {
    this.activations.update(count => count + 1);
  }
}
