import { Component, effect, inject, output, signal, untracked } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Task, TaskState } from '../../../models/task.model';
import { TaskListStore } from '../../../store/task-list.store';

function atLeastOneNoteRequired(control: AbstractControl): ValidationErrors | null {
  const array = control as FormArray;
  const hasNote = array.controls.some((c) => c.value?.trim().length > 0);
  return hasNote ? null : { atLeastOneNoteRequired: true };
}

@Component({
  selector: 'app-task-form',
  imports: [ReactiveFormsModule],
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.scss',
})
export class TaskFormComponent {
  taskSaved = output<Task>();

  /** Toggles to true on successful save, auto-clears after 3 s via effect() */
  readonly submitSuccess = signal(false);

  readonly states: TaskState[] = ['new', 'active', 'resolved', 'closed'];

  readonly stateLabelMap: Record<TaskState, string> = {
    new: 'New',
    active: 'Active',
    resolved: 'Resolved',
    closed: 'Closed',
  };

  private readonly fb = inject(FormBuilder);
  private readonly store = inject(TaskListStore);

  constructor() {
    /**
     * effect(): auto-dismiss the success banner 3 s after it appears.
     * untracked() prevents the set() call from re-triggering the effect.
     */
    effect(() => {
      if (this.submitSuccess()) {
        untracked(() => setTimeout(() => this.submitSuccess.set(false), 3000));
      }
    });
  }

  readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.required, Validators.maxLength(500)]],
    dueDate: ['', Validators.required],
    state: ['new' as TaskState, Validators.required],
    notes: this.fb.array(
      [this.fb.control('', Validators.required)],
      atLeastOneNoteRequired,
    ),
  });

  get notesArray(): FormArray<FormControl<string | null>> {
    return this.form.get('notes') as FormArray<FormControl<string | null>>;
  }

  addNote(): void {
    this.notesArray.push(this.fb.control('', Validators.required));
  }

  removeNote(index: number): void {
    if (this.notesArray.length > 1) {
      this.notesArray.removeAt(index);
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const task: Task = {
      id: crypto.randomUUID(),
      title: raw.title!,
      description: raw.description!,
      dueDate: new Date(raw.dueDate!),
      state: raw.state as TaskState,
      notes: (raw.notes as (string | null)[]).filter((n): n is string => !!n?.trim()),
    };

    this.store.addTask(task);
    this.taskSaved.emit(task);
    this.submitSuccess.set(true);
    // Clear array BEFORE form.reset() so reset() doesn't touch the new control
    this.notesArray.clear();
    this.form.reset({ state: 'new' });
    this.notesArray.push(this.fb.control('', Validators.required));
  }
}
