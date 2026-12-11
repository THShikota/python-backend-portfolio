import type { Task, TaskStore } from './tasks.ts';

export const apiRequests = {
  GET: { endpoint: '/tasks' },
  POST: { endpoint: '/tasks', body: { title: 'Criar testes' } },
  PUT: { endpoint: '/tasks/1', body: { title: 'Revisar Python', status: 'concluído' } },
  DELETE: { endpoint: '/tasks/1' },
} as const;

export type ApiMethod = keyof typeof apiRequests;
type ApiResponse = {
  status: string;
  body?: Task | readonly Task[] | { error: string };
  location?: string;
};

export function simulateRequest(store: TaskStore, method: ApiMethod): ApiResponse {
  switch (method) {
    case 'GET':
      return { status: '200 OK', body: store.list() };
    case 'POST': {
      const task = store.create(apiRequests.POST.body.title);
      return task
        ? { status: '201 Created', body: task, location: `/tasks/${task.id}` }
        : { status: '400 Bad Request', body: { error: 'Título inválido.' } };
    }
    case 'PUT': {
      const { title, status } = apiRequests.PUT.body;
      const task = store.replace(1, title, status);
      return task ? { status: '200 OK', body: task } : missingTask();
    }
    case 'DELETE':
      return store.delete(1) ? { status: '204 No Content' } : missingTask();
  }
}

function missingTask(): ApiResponse {
  return { status: '404 Not Found', body: { error: 'Tarefa 1 não encontrada.' } };
}
