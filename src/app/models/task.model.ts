export type TaskState = 'new' | 'active' | 'resolved' | 'closed';

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: Date;
  state: TaskState;
  notes: string[];
}

// ── Raw shape returned by db 2.json ──────────────────────────────────────────

export interface DbStateHistoryEntry {
  state: string;
  date: string;
}

export interface DbTask {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  completed: boolean;
  stateHistory: DbStateHistoryEntry[];
  notes: string[];
}

const VALID_STATES = new Set<TaskState>(['new', 'active', 'resolved', 'closed']);

export function mapDbTask(raw: DbTask): Task {
  const lastEntry = raw.stateHistory.at(-1);
  const rawState = raw.completed ? 'resolved' : (lastEntry?.state ?? 'new');
  const state: TaskState = VALID_STATES.has(rawState as TaskState)
    ? (rawState as TaskState)
    : 'new';

  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    dueDate: new Date(raw.dueDate),
    state,
    notes: raw.notes,
  };
}
