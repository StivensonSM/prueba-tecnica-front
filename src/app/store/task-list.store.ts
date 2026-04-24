import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { TaskService } from '../services/task.service';
import { ApiErrorService } from '../interceptors/api-error.service';
import { Task } from '../models/task.model';

const PAGE_SIZE = 5;

@Injectable({ providedIn: 'root' })
export class TaskListStore {
  private readonly taskService = inject(TaskService);
  private readonly apiErrorService = inject(ApiErrorService);

  /** Expose API error signal for templates */
  readonly apiError = this.apiErrorService.error;

  /** Tasks fetched from db.json — Observable guarded then converted via toSignal() */
  private readonly _fetched = toSignal(
    this.taskService.getTasks().pipe(catchError(() => of([] as Task[]))),
    { initialValue: [] as Task[] },
  );

  /** Tasks added locally (e.g. via the form) */
  private readonly _added = signal<Task[]>([]);

  private readonly _currentPage = signal(1);

  /** Combined view: remote + locally added */
  private readonly _allTasks = computed(() => [...this._fetched(), ...this._added()]);

  readonly tasks = this._allTasks;
  readonly currentPage = this._currentPage.asReadonly();

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this._allTasks().length / PAGE_SIZE)),
  );

  readonly pagedTasks = computed(() => {
    const page = this._currentPage();
    const start = (page - 1) * PAGE_SIZE;
    return this._allTasks().slice(start, start + PAGE_SIZE);
  });

  readonly hasPrev = computed(() => this._currentPage() > 1);
  readonly hasNext = computed(() => this._currentPage() < this.totalPages());

  constructor() {
    // Restore last visited page from sessionStorage on startup
    const saved = sessionStorage.getItem('tasks-current-page');
    if (saved) {
      const parsed = Number(saved);
      if (!isNaN(parsed) && parsed > 0) {
        this._currentPage.set(parsed);
      }
    }

    // Persist current page whenever it changes — side-effect via effect()
    effect(() => {
      const page = this._currentPage();
      untracked(() => sessionStorage.setItem('tasks-current-page', String(page)));
    });
  }

  addTask(task: Task): void {
    this._added.update((prev) => [...prev, task]);
  }

  nextPage(): void {
    if (this.hasNext()) {
      this._currentPage.update((p) => p + 1);
    }
  }

  prevPage(): void {
    if (this.hasPrev()) {
      this._currentPage.update((p) => p - 1);
    }
  }

  goToPage(page: number): void {
    const clamped = Math.min(Math.max(1, page), this.totalPages());
    this._currentPage.set(clamped);
  }
}
