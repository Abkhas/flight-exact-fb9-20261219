// Staged goals for each sortie. Progress is tracked for every goal; the active
// stage's rows are shown on the goals card and the stage advances when its rows
// are complete (or when the course boundary is crossed).

import { sortieStage, sortieGoal } from './sortieBoard.js';

export function createGoalProgress(sortie) {
  const progress = {};
  for (const g of sortie.goals) {
    progress[g.id] = { value: 0, target: g.target ?? 1, done: false };
  }
  return progress;
}

export function setGoalValue(progress, goalId, value) {
  const p = progress[goalId];
  if (!p) return;
  p.value = Math.max(0, value);
  if (p.target > 1) p.done = p.value >= p.target;
  else p.done = p.value >= 1;
}

export function bumpGoal(progress, goalId, delta = 1) {
  const p = progress[goalId];
  if (!p) return;
  setGoalValue(progress, goalId, p.value + delta);
}

export function setGoalDone(progress, goalId, done = true) {
  const p = progress[goalId];
  if (!p) return;
  p.done = done;
  if (done && p.target > 1) p.value = Math.max(p.value, p.target);
  if (done && p.target <= 1) p.value = 1;
}

export function isGoalDone(progress, goalId) {
  return Boolean(progress[goalId]?.done);
}

export function formatGoalLabel(goal, prog) {
  if (!goal) return '';
  const value = prog?.value ?? 0;
  const target = goal.target ?? 1;
  if (goal.label.includes('{v}')) {
    return goal.label.replace('{v}', String(value)).replace('{t}', String(target));
  }
  if (goal.type === 'rings') return `${goal.label} ${value}/${target}`;
  if ((goal.type === 'flare' || goal.type === 'drop') && target > 1) return `${goal.label} ${value}/${target}`;
  return goal.label;
}

export function stageGoalRows(sortie, stageIndex, progress) {
  const stage = sortieStage(sortie, stageIndex);
  return stage.goalIds.map((id) => {
    const goal = sortieGoal(sortie, id);
    const prog = progress[id] ?? { value: 0, target: 1, done: false };
    return {
      id,
      type: goal?.type ?? 'goal',
      label: formatGoalLabel(goal, prog),
      checked: Boolean(prog.done),
      value: prog.value,
      target: prog.target ?? 1,
    };
  });
}

export function goalsSummary(sortie, stageIndex, progress) {
  const stage = sortieStage(sortie, stageIndex);
  const rows = stageGoalRows(sortie, stageIndex, progress);
  const done = rows.filter((r) => r.checked).length;
  return {
    stageLabel: `STAGE ${stageIndex + 1}/${sortie.stages.length}`,
    goalsLabel: `GOALS ${done}/${rows.length}`,
    title: stage.name,
    rows,
    done,
    total: rows.length,
  };
}

export function stageComplete(sortie, stageIndex, progress) {
  const stage = sortieStage(sortie, stageIndex);
  return stage.goalIds.every((id) => progress[id]?.done);
}

export function advanceStage(sortie, stageIndex, progress) {
  let idx = stageIndex;
  while (idx < sortie.stages.length - 1 && stageComplete(sortie, idx, progress)) idx += 1;
  return idx;
}

export function allStagesComplete(sortie, progress) {
  return sortie.stages.every((_, i) => stageComplete(sortie, i, progress));
}

export function goalsDoneCount(sortie, progress) {
  return sortie.goals.filter((g) => progress[g.id]?.done).length;
}

export function stageIndexForBoundary(sortie, s) {
  const frac = s / sortie.courseLength;
  let idx = 0;
  for (let i = 0; i < sortie.stageBoundaries.length; i += 1) {
    if (frac >= sortie.stageBoundaries[i]) idx = i + 1;
  }
  return Math.min(sortie.stages.length - 1, idx);
}
