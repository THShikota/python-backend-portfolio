import { TasksApi } from '../../../lib/playgrounds/tasks/api';
import { MAX_TASK_BODY_BYTES } from '../../../lib/playgrounds/tasks/input';
import { fieldError } from './field-error';

export function initializeTasksPlayground() {
  const en = document.documentElement.lang === 'en';
  const root = document.querySelector('.tasks-playground');
  if (!root) return;
  const form = root.querySelector<HTMLFormElement>('[data-task-form]');
  const main = root.querySelector<HTMLElement>('[data-tasks-interface]');
  const fallback = root.querySelector<HTMLElement>('[data-task-fallback]');
  const example = root.querySelector<HTMLSelectElement>('[data-task-example]');
  const method = root.querySelector<HTMLSelectElement>('#tasks-method');
  const path = root.querySelector<HTMLInputElement>('#tasks-path');
  const media = root.querySelector<HTMLInputElement>('#tasks-media');
  const body = root.querySelector<HTMLTextAreaElement>('#tasks-body');
  const feedback = root.querySelector<HTMLElement>('[data-task-feedback]');
  const exchange = root.querySelector<HTMLElement>('[data-task-exchange]');
  const idle = root.querySelector<HTMLElement>('[data-task-idle]');
  const status = root.querySelector<HTMLElement>('[data-task-status]');
  const headers = root.querySelector<HTMLElement>('[data-task-headers]');
  const output = root.querySelector<HTMLElement>('[data-task-output]');
  const rows = root.querySelector<HTMLElement>('[data-task-rows]');
  const count = root.querySelector<HTMLElement>('[data-task-count]');
  const copy = root.querySelector<HTMLButtonElement>('[data-task-copy]');
  const clear = root.querySelector<HTMLButtonElement>('[data-task-clear]');
  const restart = root.querySelector<HTMLButtonElement>('[data-task-restart]');
  const fieldMessage = root.querySelector<HTMLElement>('#tasks-field-error');
  if (!form || !main || !fallback || !example || !method || !path || !media || !body || !feedback
      || !exchange || !idle || !status || !headers || !output || !rows || !count || !copy || !clear || !restart || !fieldMessage) return;
  const error = fieldError(fieldMessage);

  let api = new TasksApi();
  const encoder = new TextEncoder();
  const buffer = new Uint8Array(MAX_TASK_BODY_BYTES + 1);
  let lastResponse: string | undefined;

  const refresh = () => {
    const state = api.snapshot();
    count.textContent = state.tasks.length + (state.tasks.length === 1 ? (en ? " task" : ' tarefa') : (en ? " tasks" : ' tarefas')) + (en ? " · Next ID " : ' · Próximo ID ') + (state.nextId ?? (en ? "exhausted" : 'esgotado'));
    rows.replaceChildren(...state.tasks.map(task => {
      const row = document.createElement('tr');
      for (const value of [String(task.id), task.title, task.description, task.completed ? (en ? "Completed" : 'Concluída') : (en ? "Pending" : 'Pendente')]) {
        const item = document.createElement('td');
        item.textContent = value;
        row.append(item);
      }
      return row;
    }));
  };

  example.addEventListener('change', () => {
    const item = '/tasks/' + (api.snapshot().tasks[0]?.id ?? 1);
    const examples: Record<string, [string, string, string?]> = {
      create: ['POST', '/tasks', en ? '{"title":"Study HTTP contracts"}' : '{"title":"Estudar contratos HTTP"}'],
      list: ['GET', '/tasks'],
      get: ['GET', item],
      update: ['PUT', item, en ? '{"title":"Review HTTP contracts","description":"CRUD lifecycle","completed":true}'
        : '{"title":"Revisar contratos HTTP","description":"Ciclo CRUD","completed":true}'],
      remove: ['DELETE', item],
      missing: ['GET', '/tasks/9007199254740991'],
      invalid: ['POST', '/tasks', '{"title":""}'],
      options: ['OPTIONS', item],
    };
    const chosen = examples[example.value];
    if (!chosen) return;
    method.value = chosen[0];
    path.value = chosen[1];
    body.value = chosen[2] ?? '';
    media.value = 'application/json';
    error.clear();
  });

  form.addEventListener('input', error.clear);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const encoded = encoder.encodeInto(body.value, buffer);
    const bytes = encoded.read === body.value.length ? buffer.subarray(0, encoded.written) : buffer;
    const response = api.execute({ method: method.value, path: path.value, media: media.value, body: bytes });
    error.clear();
    status.textContent = 'HTTP ' + response.status;
    headers.textContent = Object.entries(response.headers).map(([key, value]) => key + ': ' + value).join('\n');
    lastResponse = response.body === undefined ? undefined : JSON.stringify(response.body, null, 2);
    output.textContent = lastResponse ?? (en ? "No body" : 'Sem corpo');
    copy.disabled = lastResponse === undefined;
    idle.hidden = true;
    exchange.hidden = false;
    refresh();
    const prefix = (en ? 'Simulated HTTP response ' : 'Resposta simulada HTTP ') + response.status + '.';
    const issue = response.body && 'code' in response.body ? response.body : undefined;
    const control = response.status === 404 ? path : response.status === 405 ? method : response.status === 415 ? media
      : [400, 413, 422].includes(response.status) ? body : undefined;
    feedback.textContent = '';
    if (control && issue) {
      const english = response.status === 404 ? 'Check that the path identifies an existing route or task.'
        : response.status === 405 ? 'Select a method allowed for this path.'
          : response.status === 415 ? 'Use application/json or application/*+json.'
            : response.status === 413 ? 'Reduce the JSON body to at most 16 KiB.'
              : response.status === 400 ? 'Enter a valid JSON body.' : 'Check the required JSON fields, values and types.';
      const message = `${prefix} ${en ? english : issue.message}${issue.field ? ` (${issue.field})` : ''}`;
      const alreadyFocused = document.activeElement === control;
      error.show(control, message);
      if (alreadyFocused) feedback.textContent = message;
      return;
    }
    const action = response.status === 201 ? (en ? 'Task created.' : 'Tarefa criada.')
      : response.status === 200 && method.value === 'PUT' ? (en ? 'Task updated.' : 'Tarefa atualizada.')
        : response.status === 200 && method.value === 'DELETE' ? (en ? 'Task deleted.' : 'Tarefa excluída.') : '';
    const length = rows.childElementCount;
    const list = length === 0 ? (en ? 'The list is empty.' : 'A lista está vazia.')
      : en ? `${length} ${length === 1 ? 'task' : 'tasks'} in memory.` : `${length} ${length === 1 ? 'tarefa' : 'tarefas'} em memória.`;
    feedback.textContent = action ? `${prefix} ${action} ${list}`
      : response.status === 200 && method.value === 'GET' && response.body && 'tasks' in response.body ? `${prefix} ${list}` : prefix;
  });
  form.addEventListener('reset', () => {
    error.clear();
    feedback.textContent = (en ? "Form restored." : 'Formulário restaurado.');
  });
  clear.addEventListener('click', () => {
    lastResponse = undefined;
    output.textContent = '';
    idle.hidden = false;
    exchange.hidden = true;
    path.focus();
    feedback.textContent = (en ? "Result cleared." : 'Resultado limpo.');
  });
  restart.addEventListener('click', () => {
    api = new TasksApi();
    refresh();
    feedback.textContent = (en ? "Storage reset to an empty list with next ID 1." : 'Armazenamento reiniciado com a lista vazia e próximo ID 1.');
  });
  copy.addEventListener('click', async () => {
    const text = lastResponse;
    if (text === undefined) return;
    try {
      await navigator.clipboard.writeText(text);
      if (lastResponse === text) feedback.textContent = (en ? "Response copied." : 'Resposta copiada.');
    } catch {
      if (lastResponse !== text) return;
      const range = document.createRange();
      range.selectNodeContents(output);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      feedback.textContent = (en ? "The JSON is selected for manual copying." : 'O JSON foi selecionado para cópia manual.');
    }
  });

  refresh();
  fallback.hidden = true;
  main.hidden = false;
}
