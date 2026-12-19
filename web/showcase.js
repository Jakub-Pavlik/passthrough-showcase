import './flow.js';

const stages = ['Project brief', 'Task breakdown', 'Agent assignments', 'Need more info', 'Execution'];
const agents = ['ChatGPT', 'Codex', 'Claude Code', 'Qwen · Local'];
const outputs = ['API contract', 'Invite endpoint', 'Team settings', 'Test report'];
const initial = {
  step: 0, bulk: false, extraTest: false, role: '', expiry: '', focused: true,
  phase: 0, paused: false, approved: false,
};
let state = { ...initial };
let timer;
let draft = 'Test expired invite links';
let reply = '';

function command() {
  if (state.step === 4) return '';
  return `<form class="command">
    <label>Ask Passthrough
      <input name="request" required maxlength="120" placeholder="Test expired invite links">
    </label>
    <button>Send →</button>
    <p role="status">${reply || 'Try “Add CSV import” or “Test expired invite links”.'}</p>
  </form>`;
}

function button(action, label, style = '') {
  return `<button data-action="${action}" class="${style}">${label}</button>`;
}

function choice(action, label, active) {
  return `<button data-action="${action}" aria-pressed="${active}">${label}</button>`;
}

function tasks() {
  const invite = state.bulk ? 'CSV and email invites' : 'Email invites';
  const expiry = state.expiry ? ` · Expires in ${state.expiry}` : '';
  const role = state.role ? ` · ${state.role} by default` : '';
  return [
    'Define roles and the API contract',
    invite + expiry,
    'Build the team settings screen' + role,
    'Test permissions' + (state.extraTest ? ' and expired links' : ''),
  ];
}

function status(index) {
  if (state.step < 2) return 'Available';
  if (state.step < 4) return 'Assigned';
  const wave = [0, 1, 1, 2][index];
  if (wave < state.phase) return 'Finished';
  if (wave > state.phase) return 'Queued';
  return state.paused ? 'Paused' : 'Running';
}

function queue() {
  const jobs = tasks();
  return agents.map((agent, index) => {
    const label = status(index);
    return `<div class="job"><div class="line"><strong>${agent}</strong>
      <small class="${label}">${label}</small></div>
      <p>${state.step < 2 ? ['Planning', 'Backend', 'Frontend', 'Validation'][index] : jobs[index]}</p></div>`;
  }).join('');
}

function context() {
  const locked = state.step === 4;
  const summary = state.focused ? '2,400 tokens · 70% fewer' : '8,000 tokens';
  return `<div class="context"><small>Sample input · ${summary}</small>
    ${locked ? '' : `<div class="controls">${choice('full', 'Full thread', !state.focused)}
      ${choice('focus', 'Focused', state.focused)}</div>`}
    <p>${state.focused ? 'Brief, decisions and API contract' : 'Full conversation including earlier drafts'}</p></div>`;
}

function execution() {
  const finished = state.phase === 3;
  const heading = state.approved ? 'Release approved' : finished ? 'Ready for review' :
    state.paused ? 'Run paused' : ['Planning the release', 'Building in parallel', 'Checking permissions'][state.phase];
  const next = finished ? state.approved ? button('reset','Replay preview') :
    button('approve','Approve release','primary') : button('pause',state.paused ? 'Resume run' : 'Pause run');
  const nodes = agents.map((name, i) => `<div class="node ${status(i)}">${name}<small>${status(i)}</small></div>`);
  return `<h3>${heading}</h3>
    <div class="pipeline">${nodes[0]}<div class="fork">${nodes[1]}${nodes[2]}</div>${nodes[3]}</div>
    <p>${state.role} by default · Links expire in ${state.expiry}</p>
    <p>${outputs.filter((_, i) => status(i) === 'Finished').join(' · ') || 'Waiting for the API contract'}</p>
    ${finished ? `<p>Passed · Role permissions${state.extraTest ? ' and expired links' : ''}</p>` : ''}
    <div class="controls">${next}</div>`;
}

function panel() {
  switch (state.step) {
    case 0:
      return `<small>Sample prompt</small><h3>Plan the next release</h3>
        <blockquote>“Let workspace owners invite teammates by email${state.bulk ? ' or upload a CSV' : ''}.
        Add viewer and editor roles, build a team settings screen and test permissions${state.extraTest ? ' and expired links' : ''}.”</blockquote>
        <div class="controls">${choice('bulk', state.bulk ? '✓ CSV import' : '+ CSV import', state.bulk)}</div>
        <div class="controls">${button('next','Break down roadmap →','primary')}</div>`;
    case 1:
    case 2: {
      const assign = state.step === 2;
      const rows = tasks().map((task,i) => `<li>${task}<small>${assign ? agents[i] :
        ['Start here', 'After the contract', 'After the contract', 'After both builds'][i]}</small></li>`).join('');
      return `<h3>${assign ? 'Suggested agents' : 'Four tasks, three stages'}</h3>
        <ol class="plan">${rows}</ol><p>The API and settings screen can be built in parallel.</p>
        <div class="controls">${button('back','Back')}${button('next',assign ? 'Review questions →' : 'Assign agents →','primary')}</div>`;
    }
    case 3:
      return `<h3>Need more info</h3>
        <p>Which role should new members get?</p>
        <div class="controls">${choice('viewer','Viewer',state.role === 'Viewer')}${choice('editor','Editor',state.role === 'Editor')}</div>
        <p>When should invite links expire?</p>
        <div class="controls">${choice('day','24 hours',state.expiry === '24 hours')}${choice('week','7 days',state.expiry === '7 days')}</div>
        <div class="controls">${button('back','Back')}<button class="primary" data-action="next"
          ${state.role && state.expiry ? '' : 'disabled'}>Start simulation →</button></div>`;
    default:
      return execution();
  }
}

function render() {
  const active = document.activeElement;
  const parent = active.closest('#desktop, #handset, #agents');
  const action = active.dataset.action;
  document.querySelector('#stages').innerHTML = stages.map((label,i) =>
    `<li ${state.step === i ? 'aria-current="step"' : ''}>${i < state.step ? '✓' : i+1} &nbsp; ${label}</li>`).join('');
  const content = panel();
  document.querySelector('#desktop').innerHTML = content + command();
  document.querySelector('#agents').innerHTML = '<h3>Agent queue</h3>' + queue() + context();
  document.querySelector('#handset').innerHTML = `<small>Team invites · ${state.step+1}/5</small>
    ${content}
    ${command()}
    ${state.step === 4 ? queue() : ''}`;
  document.querySelectorAll('.command input').forEach(input => input.value = draft);
  if (parent && action) {
    const target = parent.querySelector(`[data-action="${action}"]`) || parent.querySelector('button:not(:disabled)');
    target?.focus({preventScroll:true});
  }
}

function update(action) {
  switch (action) {
    case 'bulk': state.bulk = !state.bulk; reply = ''; break;
    case 'back': state.step--; break;
    case 'next': state.step++; break;
    case 'viewer': state.role = 'Viewer'; break;
    case 'editor': state.role = 'Editor'; break;
    case 'day': state.expiry = '24 hours'; break;
    case 'week': state.expiry = '7 days'; break;
    case 'full': state.focused = false; break;
    case 'focus': state.focused = true; break;
    case 'pause': state.paused = !state.paused; break;
    case 'advance': state.phase++; break;
    case 'approve': state.approved = true; break;
    case 'reset':
      state = { ...initial };
      draft = 'Test expired invite links';
      reply = '';
      break;
  }
  clearTimeout(timer);
  render();
  if (state.step === 4 && !state.paused && state.phase < 3) {
    timer = setTimeout(() => update('advance'), 3200);
  }
}

document.addEventListener('input', event => {
  if (!event.target.matches('.command input')) return;
  draft = event.target.value;
  document.querySelectorAll('.command input').forEach(input => {
    if (input !== event.target) input.value = draft;
  });
});

document.addEventListener('submit', event => {
  if (!event.target.matches('.command')) return;
  event.preventDefault();
  const parent = event.target.parentElement;
  const csv = /\bcsv\b/i.test(draft);
  const test = /\b(test|expired|expiry)\b/i.test(draft);
  if (csv || test) {
    state.bulk ||= csv;
    state.extraTest ||= test;
    reply = [csv && 'Codex · CSV import added.', test && 'Qwen · Expired link test added.']
      .filter(Boolean).join(' ');
    draft = '';
  } else {
    reply = 'This simulation accepts CSV import and expired link tests. Try one of those requests.';
  }
  render();
  parent.querySelector('input').focus({ preventScroll: true });
});

document.addEventListener('click', event => {
  const control = event.target.closest('button[data-action]');
  if (control) update(control.dataset.action);
});
render();

const scenarios = document.querySelectorAll('#why [aria-controls]');
for (const button of scenarios) {
  button.addEventListener('click', () => {
    for (const option of scenarios) {
      option.setAttribute('aria-pressed', option === button);
      document.getElementById(option.getAttribute('aria-controls')).hidden = option !== button;
    }
  });
}

const pauseModel = document.querySelector('#pause-model');
pauseModel.addEventListener('click', () => {
  const job = document.querySelector('#model-job');
  const paused = job.classList.toggle('paused');
  const status = job.querySelector('[role=status]');
  status.className = status.textContent = paused ? 'Paused' : 'Running';
  pauseModel.textContent = paused ? 'Resume TRELLIS.2' : 'Pause TRELLIS.2';
});

const redistribute = document.querySelector('#redistribute');
function showAllocation(distributed) {
  const tools = [
    { name: 'Codex', used: 98, projected: 98, before: '2 tasks queued', after: 'No new tasks' },
    { name: 'Claude', used: 21, projected: 35, before: 'Available', after: 'Update the level selector' },
    { name: 'Gemini', used: 0, projected: 8, before: 'Available', after: 'Run inventory tests' },
  ];
  document.querySelector('#queue-summary').textContent = distributed
    ? 'Projected usage · 2 tasks reassigned'
    : 'Current usage · 2 tasks waiting';
  document.querySelector('#allocation').innerHTML = tools.map(({ name, used, projected, before, after }) => {
    const value = distributed ? projected : used;
    const change = distributed && used !== projected ? `${used}% → ` : '';
    return `<div class="job ${value >= 95 ? 'near-limit' : ''}">
      <div class="line"><strong>${name}</strong><strong>${change}${value}%</strong></div>
      <progress value="${value}" max="100" aria-label="${name} usage"></progress>
      <p>${distributed ? after : before}</p></div>`;
  }).join('');
  redistribute.textContent = distributed ? 'Reset queue' : 'Redistribute tasks →';
  redistribute.onclick = () => showAllocation(!distributed);
}
showAllocation(false);
