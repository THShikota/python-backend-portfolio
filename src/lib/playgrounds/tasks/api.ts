import { parseTask, TaskInputError } from './input.ts';

export const TASKS_CONTRACT = 'tasks-flask-crud-5.2.2.B';
const MAX_ID = String(Number.MAX_SAFE_INTEGER);
const collectionAllow = ['GET', 'HEAD', 'OPTIONS', 'POST'];
const itemAllow = ['DELETE', 'GET', 'HEAD', 'OPTIONS', 'PUT'];

export interface Task {
  id: number;
  title: string;
  description: string;
  completed: boolean;
}

export interface TaskState {
  tasks: Task[];
  nextId: number | null;
}

interface Request {
  method: string;
  path: string;
  body: Uint8Array;
  media?: string;
  declaredBytes?: number;
}

type TaskBody = Task | { tasks: Task[]; total_tasks: number } | { message: string; id?: number; code?: string; field?: string };

export interface TaskResponse {
  status: number;
  headers: Record<string, string>;
  body?: TaskBody;
}

function route(path: string): { id?: number; allow: string[] } | undefined {
  let pathname: string;
  try {
    pathname = decodeURIComponent(path.split(/[?#]/, 1)[0]);
  } catch {
    return undefined;
  }
  if (pathname === '/tasks') return { allow: collectionAllow };
  const match = /^\/tasks\/([0-9]+)$/.exec(pathname);
  const digits = match?.[0] === pathname ? match[1].replace(/^0+/, '') : undefined;
  if (!digits || digits.length > MAX_ID.length || (digits.length === MAX_ID.length && digits > MAX_ID)) return undefined;
  return { id: Number(digits), allow: itemAllow };
}

function respond(status: number, body: TaskBody, extra: Record<string, string> = {}): TaskResponse {
  return { status, headers: { 'Content-Type': 'application/json', ...extra }, body };
}

function failure(status: number, code: string, message: string, field?: string, extra?: Record<string, string>) {
  return respond(status, { message, code, ...(field === undefined ? {} : { field }) }, extra);
}

export class TasksApi {
  private stored: Task[];
  private nextId: number | null;

  constructor(initial: TaskState = { tasks: [], nextId: 1 }) {
    this.stored = initial.tasks.map(task => ({ ...task }));
    this.nextId = initial.nextId;
  }

  snapshot(): TaskState {
    return { tasks: this.stored.map(task => ({ ...task })), nextId: this.nextId };
  }

  execute(request: Request): TaskResponse {
    const method = request.method.toUpperCase();
    let result: TaskResponse;
    try {
      result = this.dispatch(request, method);
    } catch (error) {
      result = error instanceof TaskInputError
        ? failure(error.status, error.code, error.message, error.field)
        : failure(500, 'internal_error', 'Erro interno do servidor');
    }
    return method === 'HEAD' ? { status: result.status, headers: result.headers } : result;
  }

  private dispatch(request: Request, method: string): TaskResponse {
    const endpoint = route(request.path);
    if (!endpoint) return failure(404, 'route_not_found', 'Rota não encontrada');
    const allow = { Allow: endpoint.allow.join(', ') };
    if (!endpoint.allow.includes(method)) return failure(405, 'method_not_allowed', 'Método não permitido', undefined, allow);
    if (method === 'OPTIONS') return { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', ...allow } };

    if (endpoint.id === undefined) {
      if (method !== 'POST') {
        const { tasks } = this.snapshot();
        return respond(200, { tasks, total_tasks: tasks.length });
      }
      const fields = parseTask(request.body, request.media, true, request.declaredBytes);
      const id = this.nextId;
      if (id === null) return failure(500, 'internal_error', 'Erro interno do servidor');
      this.stored.push({ id, ...fields });
      this.nextId = id === Number.MAX_SAFE_INTEGER ? null : id + 1;
      return respond(201, { message: 'Nova tarefa criada com sucesso', id }, { Location: '/tasks/' + id });
    }

    const index = this.stored.findIndex(task => task.id === endpoint.id);
    if (index < 0) return failure(404, 'task_not_found', 'Não foi possível encontrar a atividade');
    if (method === 'DELETE') {
      this.stored.splice(index, 1);
      return respond(200, { message: 'Tarefa deletada com sucesso' });
    }
    if (method === 'PUT') {
      const fields = parseTask(request.body, request.media, false, request.declaredBytes);
      this.stored[index] = { id: endpoint.id, ...fields };
      return respond(200, { message: 'Tarefa atualizada com sucesso' });
    }
    return respond(200, { ...this.stored[index] });
  }
}
