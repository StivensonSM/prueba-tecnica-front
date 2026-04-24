import { Component, effect, input, signal, computed, untracked } from '@angular/core';
import { DatePipe, NgClass } from '@angular/common';
import { Task, TaskState } from '../../../models/task.model';

/** Module-level constant — defined once, not re-created per instance */
const STATE_LABEL_MAP: Record<TaskState, string> = {
  new: 'New',
  active: 'Active',
  resolved: 'Resolved',
  closed: 'Closed',
};

@Component({
  selector: 'app-task-card',
  imports: [DatePipe, NgClass],
  templateUrl: './task-card.component.html',
  styleUrl: './task-card.component.scss',
})
export class TaskCardComponent {
  task = input.required<Task>();

  notesExpanded = signal(false);

  /** Derived label for current state — recalculated only when task.state changes */
  readonly stateLabel = computed(() => STATE_LABEL_MAP[this.task().state]);

  constructor() {
    /**
     * effect(): collapse the notes section whenever a different task is assigned
     * to this component instance (e.g. virtual scrolling / list re-use).
     * Reading task().id tracks the identity; untracked() prevents the
     * notesExpanded write from creating a circular dependency.
     */
    effect(() => {
      void this.task().id; // track task identity
      untracked(() => this.notesExpanded.set(false));
    });
  }

  toggleNotes(): void {
    this.notesExpanded.update((v) => !v);
  }
}
