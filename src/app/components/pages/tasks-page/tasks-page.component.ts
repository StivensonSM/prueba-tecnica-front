import { Component, inject } from '@angular/core';
import { TaskFormComponent } from '../../organisms/task-form/task-form.component';
import { TaskListComponent } from '../../organisms/task-list/task-list.component';
import { ErrorStateComponent } from '../../atoms/error-state/error-state.component';
import { ApiErrorService } from '../../../interceptors/api-error.service';

@Component({
  selector: 'app-tasks-page',
  imports: [TaskFormComponent, TaskListComponent, ErrorStateComponent],
  templateUrl: './tasks-page.component.html',
  styleUrl: './tasks-page.component.scss',
})
export class TasksPageComponent {
  protected readonly apiError = inject(ApiErrorService).error;
}
