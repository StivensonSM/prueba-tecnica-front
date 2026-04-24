import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';
import { TaskListStore } from './task-list.store';
import { TaskService } from '../services/task.service';
import { Task } from '../models/task.model';

// ── helpers ──────────────────────────────────────────────────────────────────

function makeTask(id: string): Task {
  return {
    id,
    title: `Task ${id}`,
    description: `Description ${id}`,
    dueDate: new Date('2026-01-01'),
    state: 'new',
    notes: [],
  };
}

function makeTasks(count: number): Task[] {
  return Array.from({ length: count }, (_, i) => makeTask(String(i + 1)));
}

// ── test setup ───────────────────────────────────────────────────────────────

function setup(tasks: Task[] = []) {
  const taskServiceSpy = jasmine.createSpyObj<TaskService>('TaskService', ['getTasks']);
  taskServiceSpy.getTasks.and.returnValue(of(tasks));

  TestBed.configureTestingModule({
    providers: [
      TaskListStore,
      { provide: TaskService, useValue: taskServiceSpy },
    ],
  });

  const store = TestBed.inject(TaskListStore);
  return { store, taskServiceSpy };
}

// ── TaskListStore ─────────────────────────────────────────────────────────────

describe('TaskListStore', () => {
  // ── initial state ───────────────────────────────────────────────────────

  describe('initial state', () => {
    it('should expose an empty tasks signal before remote data arrives', () => {
      const taskServiceSpy = jasmine.createSpyObj<TaskService>('TaskService', ['getTasks']);
      taskServiceSpy.getTasks.and.returnValue(of([]));
      TestBed.configureTestingModule({
        providers: [TaskListStore, { provide: TaskService, useValue: taskServiceSpy }],
      });
      const store = TestBed.inject(TaskListStore);
      expect(store.tasks().length).toBe(0);
    });

    it('should start on page 1', () => {
      const { store } = setup();
      expect(store.currentPage()).toBe(1);
    });

    it('totalPages should be 1 when task list is empty', () => {
      const { store } = setup([]);
      expect(store.totalPages()).toBe(1);
    });
  });

  // ── toSignal / remote tasks ─────────────────────────────────────────────

  describe('remote tasks via toSignal()', () => {
    it('should populate tasks signal from TaskService Observable', fakeAsync(() => {
      const tasks = makeTasks(3);
      const { store } = setup(tasks);
      tick(); // flush microtasks
      expect(store.tasks().length).toBe(3);
    }));

    it('tasks() should equal the array returned by the service', fakeAsync(() => {
      const tasks = makeTasks(2);
      const { store } = setup(tasks);
      tick();
      expect(store.tasks()).toEqual(tasks);
    }));
  });

  // ── addTask ─────────────────────────────────────────────────────────────

  describe('addTask()', () => {
    it('should append a task to the tasks signal', fakeAsync(() => {
      const { store } = setup([]);
      tick();
      const newTask = makeTask('99');
      store.addTask(newTask);
      expect(store.tasks()).toContain(newTask);
      expect(store.tasks().length).toBe(1);
    }));

    it('should merge remote and locally added tasks', fakeAsync(() => {
      const remote = makeTasks(2);
      const { store } = setup(remote);
      tick();
      const local = makeTask('99');
      store.addTask(local);
      expect(store.tasks().length).toBe(3);
      expect(store.tasks()[2]).toEqual(local);
    }));
  });

  // ── totalPages (computed) ───────────────────────────────────────────────

  describe('totalPages computed signal', () => {
    it('should be 1 for 5 tasks (exactly one page)', fakeAsync(() => {
      const { store } = setup(makeTasks(5));
      tick();
      expect(store.totalPages()).toBe(1);
    }));

    it('should be 2 for 6 tasks', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      expect(store.totalPages()).toBe(2);
    }));

    it('should be 2 for 10 tasks', fakeAsync(() => {
      const { store } = setup(makeTasks(10));
      tick();
      expect(store.totalPages()).toBe(2);
    }));

    it('should be 3 for 11 tasks', fakeAsync(() => {
      const { store } = setup(makeTasks(11));
      tick();
      expect(store.totalPages()).toBe(3);
    }));

    it('should update reactively when a task is added', fakeAsync(() => {
      const { store } = setup(makeTasks(5));
      tick();
      expect(store.totalPages()).toBe(1);
      store.addTask(makeTask('99'));
      expect(store.totalPages()).toBe(2);
    }));
  });

  // ── pagedTasks (computed) ───────────────────────────────────────────────

  describe('pagedTasks computed signal', () => {
    it('should return first 5 tasks on page 1', fakeAsync(() => {
      const tasks = makeTasks(8);
      const { store } = setup(tasks);
      tick();
      expect(store.pagedTasks().length).toBe(5);
      expect(store.pagedTasks()[0].id).toBe('1');
    }));

    it('should return remaining tasks on last page', fakeAsync(() => {
      const tasks = makeTasks(8);
      const { store } = setup(tasks);
      tick();
      store.nextPage();
      expect(store.pagedTasks().length).toBe(3);
      expect(store.pagedTasks()[0].id).toBe('6');
    }));

    it('should return all tasks when count equals PAGE_SIZE', fakeAsync(() => {
      const tasks = makeTasks(5);
      const { store } = setup(tasks);
      tick();
      expect(store.pagedTasks().length).toBe(5);
    }));
  });

  // ── hasPrev / hasNext (computed) ────────────────────────────────────────

  describe('hasPrev and hasNext computed signals', () => {
    it('hasPrev should be false on page 1', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      expect(store.hasPrev()).toBeFalse();
    }));

    it('hasNext should be true when more pages exist', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      expect(store.hasNext()).toBeTrue();
    }));

    it('hasNext should be false on the last page', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      store.nextPage();
      expect(store.hasNext()).toBeFalse();
    }));

    it('hasPrev should be true after navigating to page 2', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      store.nextPage();
      expect(store.hasPrev()).toBeTrue();
    }));
  });

  // ── nextPage / prevPage ─────────────────────────────────────────────────

  describe('nextPage()', () => {
    it('should advance currentPage by 1', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      store.nextPage();
      expect(store.currentPage()).toBe(2);
    }));

    it('should not advance beyond the last page', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      store.nextPage();
      store.nextPage(); // attempt to go beyond last page
      expect(store.currentPage()).toBe(2);
    }));
  });

  describe('prevPage()', () => {
    it('should decrease currentPage by 1', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      store.nextPage();
      store.prevPage();
      expect(store.currentPage()).toBe(1);
    }));

    it('should not go below page 1', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      store.prevPage(); // already on page 1
      expect(store.currentPage()).toBe(1);
    }));
  });

  // ── goToPage ────────────────────────────────────────────────────────────

  describe('goToPage()', () => {
    it('should jump to the requested page', fakeAsync(() => {
      const { store } = setup(makeTasks(11));
      tick();
      store.goToPage(3);
      expect(store.currentPage()).toBe(3);
    }));

    it('should clamp to page 1 for values below 1', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      store.goToPage(0);
      expect(store.currentPage()).toBe(1);
    }));

    it('should clamp to last page for values above totalPages', fakeAsync(() => {
      const { store } = setup(makeTasks(6));
      tick();
      store.goToPage(999);
      expect(store.currentPage()).toBe(2);
    }));
  });
});
