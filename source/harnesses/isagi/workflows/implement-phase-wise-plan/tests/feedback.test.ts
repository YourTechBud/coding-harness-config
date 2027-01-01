import assert from 'node:assert/strict';
import test from 'node:test';

import { renderWorkflowStatus } from '../src/feedback.js';

test('a discovered plan is informational rather than a confirmation checkpoint', () => {
  assert.deepEqual(
    renderWorkflowStatus({
      kind: 'plan-ready',
      entryPlanPath: 'scratch/plans/current-plan/index.md',
      decisionLogPath: 'scratch/plans/current-plan/decisions.md',
      phaseCount: 4,
      completedPhaseCount: 1,
      nextPhase: 2,
    }),
    {
      kind: 'info',
      phase: 'plan-ready',
      message: [
        'Plan: scratch/plans/current-plan/index.md',
        'Decision log: scratch/plans/current-plan/decisions.md',
        'Phases: 4',
        'Completed: 1',
        'Next: Phase 2 of 4',
      ].join('\n\n'),
    },
  );
});

test('severe flag feedback is an actionable warning', () => {
  assert.deepEqual(renderWorkflowStatus({ kind: 'severe-flag', phase: 2 }), {
    kind: 'warning',
    phase: 'human-intervention',
    message:
      'Phase 2 paused — the planner requested human escalation.\n\nResolve it in the planner pane, then Continue. The latest planner response will be forwarded to the implementer with human-resolution context.',
  });
});

test('commit status describes the post-phase work', () => {
  assert.deepEqual(renderWorkflowStatus({ kind: 'commit', phase: 2, phaseCount: 4 }), {
    kind: 'info',
    phase: 'phase-commit',
    message: 'Creating a commit for phase 2 of 4',
  });
});

test('required human verification explains the forced checkpoint', () => {
  assert.deepEqual(
    renderWorkflowStatus({ kind: 'human-verification', phase: 2, phaseCount: 4, autoReview: true }),
    {
      kind: 'info',
      phase: 'phase-human-verification',
      message:
        'Phase 2 of 4 is awaiting required human verification. Complete the manual checks described by the implementer, then Continue to run automatic review and finish the phase.',
    },
  );
  assert.deepEqual(
    renderWorkflowStatus({ kind: 'human-verification', phase: 2, phaseCount: 4, autoReview: false }),
    {
      kind: 'info',
      phase: 'phase-human-verification',
      message:
        'Phase 2 of 4 is awaiting required human verification. Complete the manual checks described by the implementer, then Continue to finish the phase.',
    },
  );
});

test('mock checkpoint explains the human-owned work and conditional commit handoff', () => {
  const committed = renderWorkflowStatus({
    kind: 'mock-human-completion',
    phase: 2,
    phaseCount: 4,
    phaseSlug: 'phase-02-dashboard-mock',
    autoReview: true,
    autoCommit: true,
  });
  assert.match(committed.message ?? '', /UI-heavy pane/);
  assert.match(committed.message ?? '', /visual iteration/);
  assert.match(committed.message ?? '', /decision-log handoff/);
  assert.match(committed.message ?? '', /After the completeness check.*run the code review/);
  assert.match(committed.message ?? '', /Continue when ready.*check phase completeness/);
  assert.match(committed.message ?? '', /Leave the changes uncommitted/);

  const uncommitted = renderWorkflowStatus({
    kind: 'mock-human-completion',
    phase: 2,
    phaseCount: 4,
    phaseSlug: 'phase-02-dashboard-mock',
    autoReview: false,
    autoCommit: false,
  });
  assert.match(uncommitted.message ?? '', /Automatic review is disabled/);
  assert.doesNotMatch(uncommitted.message ?? '', /run the code review/);
  assert.doesNotMatch(uncommitted.message ?? '', /Leave the changes uncommitted/);
});

test('classifier activity is represented by business-facing alignment feedback', () => {
  assert.deepEqual(renderWorkflowStatus({ kind: 'planner-reviewing', phase: 3, phaseCount: 5 }), {
    kind: 'info',
    phase: 'phase-alignment',
    message: 'Planner reviewing phase 3 of 5',
  });
});
