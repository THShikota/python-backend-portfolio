export type TaskStatus = 'pendente' | 'concluído';
export type Task = Readonly<{ id: number; title: string; status: TaskStatus }>;

export const initialTasks: readonly Task[] = [
  { id: 1, title: 'Estudar Python', status: 'pendente' },
  { id: 2, title: 'Desenvolver API REST', status: 'pendente' },
  { id: 3, title: 'Modelar banco de dados', status: 'concluído' },
];

export class TaskStore {
  #tasks = new Map<number, Task>();
  #nextId = 1;

  constructor(initial: readonly Task[] = initialTasks) {
    this.reset(initial);
  }

  reset(initial: readonly Task[] = initialTasks) {
    this.#tasks = new Map(initial.map((task) => [task.id, { ...task }]));
    this.#nextId = Math.max(0, ...this.#tasks.keys()) + 1;
  }

  list(): readonly Task[] {
    return [...this.#tasks.values()];
  }

  find(id: number) {
    return this.#tasks.get(id);
  }

  create(title: string) {
    const normalized = title.trim();
    if (!normalized) return undefined;
    const task: Task = { id: this.#nextId++, title: normalized, status: 'pendente' };
    this.#tasks.set(task.id, task);
    return task;
  }

  replace(id: number, title: string, status: TaskStatus) {
    const normalized = title.trim();
    if (!normalized || !this.#tasks.has(id)) return undefined;
    const task: Task = { id, title: normalized, status };
    this.#tasks.set(id, task);
    return task;
  }

  complete(id: number) {
    const task = this.find(id);
    return task && this.replace(id, task.title, 'concluído');
  }

  delete(id: number) {
    return this.#tasks.delete(id);
  }
}

const localChecks = [
  { label: 'Criação de tarefa', check: (store: TaskStore) => {
    const task = store.create('  Escrever teste  ');
    return task?.id === 1 && task.title === 'Escrever teste' && task.status === 'pendente' && store.list().length === 1;
  } },
  { label: 'Conclusão de tarefa', check: (store: TaskStore) => {
    const task = store.create('Escrever teste');
    return task !== undefined && store.complete(task.id)?.status === 'concluído' && store.find(task.id)?.status === 'concluído';
  } },
  { label: 'Validação de título', check: (store: TaskStore) => store.create('  ') === undefined && store.list().length === 0 },
  { label: 'Exclusão de tarefa', check: (store: TaskStore) => {
    const task = store.create('Escrever teste');
    return task !== undefined && store.delete(task.id) && !store.delete(task.id) && store.list().length === 0;
  } },
];

export const localCheckLabels = localChecks.map(({ label }) => label);

export function runLocalChecks() {
  return localChecks.map(({ label, check }) => {
    try {
      return { label, passed: check(new TaskStore([])) };
    } catch {
      return { label, passed: false };
    }
  });
}
