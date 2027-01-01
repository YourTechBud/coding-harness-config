import assert from 'node:assert/strict';
import test from 'node:test';

import { completionReportPrompt } from '../src/completion.js';
import { renderWorkflowStatus } from '../src/feedback.js';

const phase = { phaseNumber: 2, phaseCount: 4, entryPlanPath: 'plans/index.md' };

for (const autoReview of [false, true]) {
  test(`pre-review prompt separates outstanding work and human verification with review=${autoReview}`, () => {
    const prompt = completionReportPrompt({ ...phase, checkpoint: 'before-review', autoReview });
    assert.match(prompt, /phase 2 of 4 in plans\/index.md/);
    assert.match(prompt, autoReview ? /before human verification and automatic review/ : /automatic review is disabled/);
    assert.match(prompt, /entire agreed phase scope/);
    assert.match(prompt, /## Anything left in the phase/);
    assert.match(prompt, /## Anything the human needs to verify/);
    assert.match(prompt, /previously identified checks that have not been completed/);
    assert.match(prompt, /before automatic review, if review is enabled/);
    assert.match(prompt, /Any question or request for planner confirmation returns to the planner.*including non-blocking questions/);
    assert.match(prompt, /reporting only; do not implement changes/);
  });
}

test('post-review prompt checks remaining work after review without reopening human verification', () => {
  const prompt = completionReportPrompt({ ...phase, checkpoint: 'after-review', autoReview: true });
  assert.match(prompt, /^Automatic review has completed/);
  assert.match(prompt, /## Anything left in the phase/);
  assert.doesNotMatch(prompt, /## Anything the human needs to verify/);
  assert.match(prompt, /Any question or request for planner confirmation returns to the planner, including non-blocking questions/);
  assert.match(prompt, /Repeat checks only when changes or unresolved failures make that evidence stale/);
  assert.match(prompt, /reporting only; do not implement changes/);
});

test('completion feedback distinguishes both gates', () => {
  assert.deepEqual(renderWorkflowStatus({ kind: 'completion-check', phase: 2, phaseCount: 4, checkpoint: 'before-review' }), {
    kind: 'info', phase: 'phase-completeness', message: 'Checking phase 2 of 4: remaining work and required human verification.',
  });
  assert.deepEqual(renderWorkflowStatus({ kind: 'completion-check', phase: 2, phaseCount: 4, checkpoint: 'after-review' }), {
    kind: 'info', phase: 'phase-final-check', message: 'Checking phase 2 of 4: remaining work after review.',
  });
});
