export const versions = [
  { id: 'v03', label: 'Previous', source: 'Codex session CX-031', notes: 'Narrow blades and a compact stance. The silhouette was hard to read at game scale.' },
  { id: 'v04', label: 'Candidate', source: 'Codex session CX-044', notes: 'Wider blade tips, stronger shoulder shapes, and a more open attack stance.' },
];

export const tasks = [
  { id: 'slasher-review', title: 'Review Slasher model', description: 'Compare the two model versions and pick the input for integration.', agent: 'Codex', model: 'GPT-6', type: 'Asset review', status: 'awaiting' },
  { id: 'terrain', title: 'Refine terrain navigation', description: 'Check pathing around chasms and blocked cells.', agent: 'Claude Code', model: 'Claude Sonnet', type: 'Implementation', status: 'running' },
  { id: 'animations', title: 'Plan Slasher attack animations', description: 'Define the windup and recovery poses for the approved model.', agent: 'Codex', model: 'GPT-6', type: 'Planning', status: 'planned' },
  { id: 'slasher-integration', title: 'Integrate Slasher into the game', description: 'Wire the approved model into the unit prefab and run its smoke test.', agent: 'Claude Code', model: 'Claude Sonnet', type: 'Implementation', status: 'planned' },
  { id: 'generate', title: 'Generate the Slasher v04 model', description: 'Produce a revised version from the v03 feedback.', agent: 'Codex', model: 'GPT-6', type: 'Asset generation', status: 'finished', session: 'CX-044' },
  { id: 'geometry', title: 'Validate the asset geometry', description: 'Check the mesh bounds and export format before review.', agent: 'Qwen', model: 'Qwen Local', type: 'Validation', status: 'finished' },
  { id: 'brief', title: 'Define the Slasher brief', description: 'Set the silhouette, weapon shape, and animation requirements.', agent: 'Codex', model: 'GPT-6', type: 'Planning', status: 'finished' },
];

export const statusLabels = {
  awaiting: 'Needs approval',
  running: 'Running',
  finished: 'Finished',
  planned: 'Planned',
};

export const filterFields = [
  ['agent', 'Agent'],
  ['model', 'Model'],
  ['type', 'Task type'],
];

export const initialState = { approvedVersion: null, integration: 'planned', history: [] };

export function getTaskStatus(task, state) {
  if (task.id === 'slasher-review' && state.approvedVersion) return 'finished';
  if (task.id === 'slasher-integration') return state.integration;
  return task.status;
}

export function filterTasks(state, filters) {
  return tasks.filter(task => {
    const status = getTaskStatus(task, state);
    const matchesStatus = filters.status === 'all' || filters.status === status ||
      (filters.status === 'planned' && status === 'awaiting');
    return matchesStatus && filterFields.every(([field]) => !filters[field] || filters[field] === task[field]);
  });
}

export function advanceWorkflow(state, action, time) {
  if (action === 'approve' && !state.approvedVersion) {
    return {
      ...state,
      approvedVersion: 'v04',
      history: [...state.history, { time, text: 'Slasher v04 approved. Integration unblocked.' }],
    };
  }
  if (action === 'start' && state.approvedVersion && state.integration === 'planned') {
    return {
      ...state,
      integration: 'running',
      history: [...state.history, { time, text: 'Simulated integration started using Slasher v04.' }],
    };
  }
  if (action === 'finish' && state.integration === 'running') {
    return {
      ...state,
      integration: 'finished',
      history: [...state.history, { time, text: 'Simulated integration finished. Sample diff ready for review.' }],
    };
  }
  return state;
}

export const sampleDiff = `diff --git a/game/units/slasher.tscn b/game/units/slasher.tscn
--- a/game/units/slasher.tscn
+++ b/game/units/slasher.tscn
@@ -1,3 +1,3 @@
-[ext_resource type="PackedScene" path="res://assets/slasher_v03.glb" id="1"]
+[ext_resource type="PackedScene" path="res://assets/slasher_v04.glb" id="1"]
\x20
 [node name="Slasher" instance=ExtResource("1")]`;
