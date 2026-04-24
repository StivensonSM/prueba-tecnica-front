import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';
import { TaskListComponent } from './task-list.component';
import { TaskListStore } from '../../../store/task-list.store';
import { TaskService } from '../../../services/task.service';
import { Task } from '../../../models/task.model';
import { By } from '@angular/platform-browser';

// ── helpers ──────────────────────────────────────────────────────────────────

function makeTask(id: string): Task {
  return {
    id,
    title: `Task ${id}`,
    description: `Desc ${id}`,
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
    imports: [TaskListComponent],
    providers: [
      TaskListStore,
      { provide: TaskService, useValue: taskServiceSpy },
    ],
  });

  const fixture: ComponentFixture<TaskListComponent> = TestBed.createComponent(TaskListComponent);
  const store = TestBed.inject(TaskListStore);
  fixture.detectChanges();
  return { fixture, store };
}

// ── TaskListComponent ─────────────────────────────────────────────────────────

describe('TaskListComponent', () => {

  // ── empty state ─────────────────────────────────────────────────────────

  describe('when task list is empty', () => {
    it('should render the "No tasks found" message', fakeAsync(() => {
      const { fixture } = setup([]);
      tick();
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      expect(el.textContent).toContain('No tasks found');
    }));

    it('should NOT render the task list ul', fakeAsync(() => {
      const { fixture } = setup([]);
      tick();
      fixture.detectChanges();
      const ul = fixture.debugElement.query(By.css('.task-list__items'));
      expect(ul).toBeNull();
    }));

    it('should NOT render pagination nav', fakeAsync(() => {
      const { fixture } = setup([]);
      tick();
      fixture.detectChanges();
      const nav = fixture.debugElement.query(By.css('.task-list__pagination'));
      expect(nav).toBeNull();
    }));
  });

  // ── tasks present ───────────────────────────────────────────────────────

  describe('when tasks are present', () => {
    it('should render the task list section', fakeAsync(() => {
      const { fixture } = setup(makeTasks(3));
      tick();
      fixture.detectChanges();
      const ul = fixture.debugElement.query(By.css('.task-list__items'));
      expect(ul).not.toBeNull();
    }));

    it('should render one list-item per task on page 1 (≤5)', fakeAsync(() => {
      const { fixture } = setup(makeTasks(3));
      tick();
      fixture.detectChanges();
      const items = fixture.debugElement.queryAll(By.css('.task-list__item'));
      expect(items.length).toBe(3);
    }));

    it('should render exactly PAGE_SIZE items when tasks > PAGE_SIZE', fakeAsync(() => {
      const { fixture } = setup(makeTasks(8));
      tick();
      fixture.detectChanges();
      const items = fixture.debugElement.queryAll(By.css('.task-list__item'));
      expect(items.length).toBe(5);
    }));
  });

  // ── pagination UI ───────────────────────────────────────────────────────

  describe('pagination', () => {
    it('should show pagination nav when tasks > PAGE_SIZE', fakeAsync(() => {
      const { fixture } = setup(makeTasks(6));
      tick();
      fixture.detectChanges();
      const nav = fixture.debugElement.query(By.css('.task-list__pagination'));
      expect(nav).not.toBeNull();
    }));

    it('should display correct page info text', fakeAsync(() => {
      const { fixture } = setup(makeTasks(6));
      tick();
      fixture.detectChanges();
      const info: HTMLElement = fixture.debugElement.query(
        By.css('.task-list__page-info'),
      ).nativeElement;
      expect(info.textContent?.trim()).toBe('Page 1 of 2');
    }));

    it('Prev button should be disabled on page 1', fakeAsync(() => {
      const { fixture } = setup(makeTasks(6));
      tick();
      fixture.detectChanges();
      const btns = fixture.debugElement.queryAll(By.css('.task-list__page-btn'));
      const prevBtn: HTMLButtonElement = btns[0].nativeElement;
      expect(prevBtn.disabled).toBeTrue();
    }));

    it('Next button should be enabled on page 1 when more pages exist', fakeAsync(() => {
      const { fixture } = setup(makeTasks(6));
      tick();
      fixture.detectChanges();
      const btns = fixture.debugElement.queryAll(By.css('.task-list__page-btn'));
      const nextBtn: HTMLButtonElement = btns[1].nativeElement;
      expect(nextBtn.disabled).toBeFalse();
    }));

    it('clicking Next should move to page 2 and update the store', fakeAsync(() => {
      const { fixture, store } = setup(makeTasks(6));
      tick();
      fixture.detectChanges();
      const btns = fixture.debugElement.queryAll(By.css('.task-list__page-btn'));
      btns[1].nativeElement.click();
      fixture.detectChanges();
      expect(store.currentPage()).toBe(2);
    }));

    it('clicking Next then Prev should return to page 1', fakeAsync(() => {
      const { fixture, store } = setup(makeTasks(6));
      tick();
      fixture.detectChanges();
      const btns = fixture.debugElement.queryAll(By.css('.task-list__page-btn'));
      btns[1].nativeElement.click(); // next
      fixture.detectChanges();
      btns[0].nativeElement.click(); // prev
      fixture.detectChanges();
      expect(store.currentPage()).toBe(1);
    }));

    it('should render remaining items on last page', fakeAsync(() => {
      const { fixture, store } = setup(makeTasks(7));
      tick();
      fixture.detectChanges();
      store.nextPage();
      fixture.detectChanges();
      const items = fixture.debugElement.queryAll(By.css('.task-list__item'));
      expect(items.length).toBe(2);
    }));

    it('page info should update after navigating', fakeAsync(() => {
      const { fixture, store } = setup(makeTasks(6));
      tick();
      fixture.detectChanges();
      store.nextPage();
      fixture.detectChanges();
      const info: HTMLElement = fixture.debugElement.query(
        By.css('.task-list__page-info'),
      ).nativeElement;
      expect(info.textContent?.trim()).toBe('Page 2 of 2');
    }));

    it('Next button should be disabled on the last page', fakeAsync(() => {
      const { fixture, store } = setup(makeTasks(6));
      tick();
      fixture.detectChanges();
      store.nextPage();
      fixture.detectChanges();
      const btns = fixture.debugElement.queryAll(By.css('.task-list__page-btn'));
      const nextBtn: HTMLButtonElement = btns[1].nativeElement;
      expect(nextBtn.disabled).toBeTrue();
    }));
  });

  // ── signal reactivity ───────────────────────────────────────────────────

  describe('signal reactivity', () => {
    it('should re-render when a task is added via store.addTask()', fakeAsync(() => {
      const { fixture, store } = setup([]);
      tick();
      fixture.detectChanges();
      store.addTask(makeTask('99'));
      fixture.detectChanges();
      const items = fixture.debugElement.queryAll(By.css('.task-list__item'));
      expect(items.length).toBe(1);
    }));

    it('should update totalPages signal after addTask pushes list past PAGE_SIZE', fakeAsync(() => {
      const { fixture, store } = setup(makeTasks(5));
      tick();
      fixture.detectChanges();
      expect(store.totalPages()).toBe(1);
      store.addTask(makeTask('99'));
      fixture.detectChanges();
      expect(store.totalPages()).toBe(2);
      const info: HTMLElement = fixture.debugElement.query(
        By.css('.task-list__page-info'),
      ).nativeElement;
      expect(info.textContent?.trim()).toBe('Page 1 of 2');
    }));
  });
});
