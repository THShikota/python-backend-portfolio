import type { TaskStore } from './tasks.ts';

const exampleTitle = 'Criar testes';
const completed = 'concluído';
const pending = 'pendente';

export const sqlQueries = {
  SELECT: 'SELECT * FROM tasks;',
  INSERT: `INSERT INTO tasks (title, status)\nVALUES ('${exampleTitle}', '${pending}');`,
  UPDATE: `UPDATE tasks\nSET status = '${completed}'\nWHERE id = 1;`,
  DELETE: 'DELETE FROM tasks\nWHERE id = 2;',
};

export type SqlOperation = keyof typeof sqlQueries;

export function simulateQuery(store: TaskStore, operation: SqlOperation, english = false): { affected: number; message: string } {
  switch (operation) {
    case 'SELECT':
      return { affected: 0, message: english ? `Records read: ${store.list().length}.` : `Registros consultados: ${store.list().length}.` };
    case 'INSERT': {
      const task = store.create(exampleTitle);
      return task
        ? { affected: 1, message: english ? `Task created with ID ${task.id}.` : `Tarefa criada com ID ${task.id}.` }
        : { affected: 0, message: english ? 'Invalid title.' : 'Título inválido.' };
    }
    case 'UPDATE': {
      const task = store.find(1);
      if (!task) return { affected: 0, message: english ? 'Task 1 was not found.' : 'Tarefa 1 não encontrada.' };
      if (task.status === completed) return { affected: 0, message: english ? 'Task 1 is already complete.' : 'A tarefa 1 já está concluída.' };
      store.complete(1);
      return { affected: 1, message: english ? 'Task 1 completed.' : 'Tarefa 1 concluída.' };
    }
    case 'DELETE':
      return store.delete(2)
        ? { affected: 1, message: english ? 'Task 2 deleted.' : 'Tarefa 2 excluída.' }
        : { affected: 0, message: english ? 'Task 2 was not found.' : 'Tarefa 2 não encontrada.' };
  }
}
