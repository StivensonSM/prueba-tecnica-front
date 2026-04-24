import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { DbTask, Task, mapDbTask } from '../models/task.model';

interface DbResponse {
  tasks: DbTask[];
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);

  getTasks(): Observable<Task[]> {
    return this.http
      .get<DbResponse>('/db 2.json')
      .pipe(map((res) => res.tasks.map(mapDbTask)));
  }
}
