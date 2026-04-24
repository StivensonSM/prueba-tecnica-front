import { Component } from '@angular/core';
import { TasksPageComponent } from './components/pages/tasks-page/tasks-page.component';

@Component({
  selector: 'app-root',
  imports: [TasksPageComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
