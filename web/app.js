import { advanceWorkflow, filterFields, filterTasks, getTaskStatus, initialState, sampleDiff, statusLabels, tasks, versions } from './workflow.js';
import { enableCursorTrail } from './preview.js';

const storageKey = 'passthrough-demo-v1';
const statusFilters = [['all', 'All'], ['running', 'Running'], ['finished', 'Finished'], ['planned', 'Planned']];
const filters = { status: 'all' };
const select = selector => document.querySelector(selector);
const dialog = select('#task-dialog');
const taskList = select('#task-list');
const controls = select('.segments');
const filtersMenu = select('.filter');
const notice = select('#notice');
let activeTask;
let noticeTimer;
let state = initialState;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && [null, 'v04'].includes(saved.approvedVersion) &&
      ['planned', 'running', 'finished'].includes(saved.integration) && Array.isArray(saved.history)) {
    state = saved;
  }
} catch {
  // A fresh demo is available if local storage cannot be read.
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function taskBadge(task, status) {
  const label = task.id === 'slasher-integration' && !state.approvedVersion ? 'Blocked' : statusLabels[status];
  return `<span class="status ${status}">${label}</span>`;
}

function renderTasks() {
  for (const button of controls.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.status === filters.status));
  }
  const visible = filterTasks(state, filters);
  select('#task-count').textContent = `${visible.length} of ${tasks.length} tasks`;
  select('#filter-count').textContent = filterFields.filter(([field]) => filters[field]).length || '';
  taskList.innerHTML = visible.map(task => {
    const status = getTaskStatus(task, state);
    return `<li><button type="button" class="task-row" data-open-task="${task.id}">
      <span class="task-symbol ${status}" aria-hidden="true"></span>
      <span class="task-title"><strong>${task.title}</strong><small>${task.description}</small></span>
      <span class="task-agent">${task.agent}</span><span class="task-type">${task.type}</span>
      ${taskBadge(task, status)}
      <span class="row-chevron" aria-hidden="true"></span>
    </button></li>`;
  }).join('') || '<li class="empty">No tasks match these filters.</li>';
}

function renderOverview() {
  const finished = tasks.filter(task => getTaskStatus(task, state) === 'finished').length;
  const running = tasks.filter(task => getTaskStatus(task, state) === 'running').length;
  const planned = tasks.length - finished - running;
  const percent = Math.round(finished / tasks.length * 100);
  select('#progress-number').textContent = `${percent}%`;
  select('#progress-copy').textContent = `${finished} of ${tasks.length} tasks finished`;
  select('#progress-track').setAttribute('aria-valuenow', percent);
  select('#progress-track div').style.width = `${percent}%`;
  select('#metrics').innerHTML = [[running, 'Running'], [finished, 'Finished'], [planned, 'Planned']]
    .map(([count, label]) => `<div><strong>${count}</strong><span>${label}</span></div>`).join('');
  const badge = select('#review-status');
  badge.className = `status ${state.approvedVersion ? 'finished' : 'awaiting'}`;
  badge.textContent = state.approvedVersion ? 'Approved' : 'Needs approval';
  select('#review-description').textContent = state.approvedVersion
    ? 'v04 is pinned as the input for integration.'
    : 'Review the changes from v03 before Claude Code integrates v04.';
}

function historyMarkup() {
  if (!state.history.length) return '';
  return `<section class="history"><h3>Handoff history</h3><ol>${state.history.map(entry =>
    `<li><time>${escapeHtml(new Date(entry.time).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }))}</time><span>${escapeHtml(entry.text)}</span></li>`
  ).join('')}</ol></section>`;
}

function reviewMarkup() {
  return `<div class="version-grid">${versions.map(version => `<article class="version">
    <div><div class="version-heading"><h3>Slasher ${version.id}</h3><span class="muted">${version.label}</span></div>
    <p>${version.notes}</p><small>${version.source}</small></div>
  </article>`).join('')}</div>
  <div class="dialog-actions">${state.approvedVersion
    ? '<span class="status finished">v04 approved</span><button class="primary" data-open-task="slasher-integration">Open integration task</button>'
    : '<p class="muted">Approval pins v04 and unblocks integration.</p><button class="primary" data-action="approve">Approve v04</button>'}</div>
  ${historyMarkup()}`;
}

function integrationMarkup() {
  const branch = 'draft/slasher_integration';
  const action = {
    planned: '<button class="primary" data-action="start">Start demo run</button>',
    running: '<button class="primary" data-action="finish">Complete demo run</button>',
    finished: '',
  }[state.integration];
  const diff = sampleDiff.split('\n').map(line => {
    const kind = line.startsWith('+') ? 'addition' : line.startsWith('-') ? 'deletion' : '';
    return `<span class="${kind}">${escapeHtml(line)}</span>`;
  }).join('\n');
  return `<dl class="integration-meta"><div><dt>Input</dt><dd>${state.approvedVersion ? 'Slasher v04' : 'Awaiting asset approval'}</dd></div>
    <div><dt>Branch</dt><dd><code>${branch}</code></dd></div></dl>
    ${state.approvedVersion ? `<div class="dialog-actions"><p class="muted">Simulated Claude Code session</p>${action}</div>`
      : '<div class="dialog-actions"><p class="muted">Approve a model version to start integration.</p><button class="primary" data-open-task="slasher-review">Compare versions</button></div>'}
    ${state.integration === 'finished' ? `<section class="diff"><h3>Sample Git diff</h3><pre tabindex="0"><code>${diff}</code></pre><p class="muted">Sample smoke test passed.</p></section>` : ''}
    ${historyMarkup()}`;
}

function openTask(taskId, moveFocus = true) {
  activeTask = tasks.find(task => task.id === taskId);
  if (!activeTask) return;
  const { id, title, description, agent, model, type, session } = activeTask;
  const body = id === 'slasher-review' ? reviewMarkup()
    : id === 'slasher-integration' ? integrationMarkup()
    : session ? `<p class="muted">Sample session ${session}</p><button class="primary" data-open-task="slasher-review">View asset handoff</button>`
    : '';
  dialog.innerHTML = `<div class="dialog-content">
    <button class="close" type="button" aria-label="Close task details" data-close>×</button>
    <p class="eyebrow">${agent} / ${type}</p><h2 id="dialog-title" tabindex="-1">${title}</h2><p class="dialog-description">${description}</p>
    <div class="detail-meta">${taskBadge(activeTask, getTaskStatus(activeTask, state))}<span>${model}</span></div>${body}
  </div>`;
  if (!dialog.open) dialog.showModal();
  if (moveFocus) select('#dialog-title').focus();
}

function saveState(nextState) {
  state = nextState;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function announce(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 4200);
}

controls.innerHTML = statusFilters.map(([id, label]) =>
  `<button type="button" data-status="${id}">${label}</button>`).join('');
select('#filter-body').innerHTML = filterFields.map(([field, label]) => {
  const options = [...new Set(tasks.map(task => task[field]))].sort();
  return `<label>${label}<select name="${field}"><option value="">Any</option>${options.map(option =>
    `<option>${option}</option>`).join('')}</select></label>`;
}).join('') + '<button type="button" class="text-button" data-clear-filters>Clear filters</button>';

filtersMenu.addEventListener('change', event => {
  filters[event.target.name] = event.target.value;
  renderTasks();
});

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!filtersMenu.contains(event.target)) filtersMenu.open = false;
  if (!button) return;
  if (button.dataset.openTask) openTask(button.dataset.openTask);
  if (button.hasAttribute('data-close')) dialog.close();
  if (button.dataset.status) {
    filters.status = button.dataset.status;
    renderTasks();
  }
  if (button.hasAttribute('data-clear-filters')) {
    for (const [field] of filterFields) {
      filters[field] = '';
      filtersMenu.querySelector(`[name="${field}"]`).value = '';
    }
    renderTasks();
  }
  if (button.dataset.action) {
    const next = advanceWorkflow(state, button.dataset.action, new Date().toISOString());
    if (next === state) return;
    const saved = saveState(next);
    renderOverview();
    renderTasks();
    openTask(activeTask.id);
    announce(next.history.at(-1).text + (saved ? '' : ' Changes are limited to this page.'));
  }
  if (button.id === 'reset-demo') {
    saveState(initialState);
    renderOverview();
    renderTasks();
    announce('Demo reset.');
  }
});

dialog.addEventListener('close', () => {
  if (document.activeElement === document.body) select('.review-body button').focus();
});

renderOverview();
renderTasks();
enableCursorTrail(select('#cursor-trail'));
