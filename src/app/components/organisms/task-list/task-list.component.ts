import { Component, inject } from '@angular/core';
import { TaskCardComponent } from '../../molecules/task-card/task-card.component';
import { TaskListStore } from '../../../store/task-list.store';

@Component({
  selector: 'app-task-list',
  imports: [TaskCardComponent],
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss',
})
export class TaskListComponent {
  readonly store = inject(TaskListStore);
}
