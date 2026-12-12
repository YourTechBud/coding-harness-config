import assert from 'node:assert/strict';
import test from 'node:test';

import { initialReviewerPrompt, initialWriterPrompt, reviewToWriterPrompt, writerToReviewerPrompt } from '../src/prompts.js';

const input = {
  repositoryPath: '/workspace',
  story: 'https://github.com/owner/repo/issues/2',
  currentStatePath: 'scratch/current-state/issue-2.md',
  architecturePath: 'scratch/architecture/issue-2.md',
  artifactPath: 'scratch/program-design/issue-2.md',
};

test('writers and reviewers distinguish story suggestions from binding scope', () => {
  for (const prompt of [initialWriterPrompt(input), initialReviewerPrompt(input), reviewToWriterPrompt('Review'), writerToReviewerPrompt('Response')]) {
    assert.match(prompt, /story defines the bounded scope through its acceptance criteria, provided contracts, and explicitly agreed design decisions/);
    assert.match(prompt, /strong starting suggestions rather than requirements/);
    assert.match(prompt, /simplest program design within the completed architecture that fulfills that scope/);
    assert.match(prompt, /scope change as a decision for the user/);
  }
});

test('writers build on the reviewed predecessor artifacts', () => {
  for (const prompt of [initialWriterPrompt(input), reviewToWriterPrompt('Review')]) {
    assert.match(prompt, /current-state analysis and architecture have already been written and independently reviewed/);
    assert.match(prompt, /Build on both rather than restating or re-deriving them/);
  }
});

test('writers settle uncertainties with sub-agent prototypes and reviewers verify them independently', () => {
  for (const prompt of [initialWriterPrompt(input), reviewToWriterPrompt('Review')]) {
    assert.match(prompt, /Settle every factual question/);
    assert.match(prompt, /dispatch sub-agents to resolve it empirically through targeted prototypes/);
  }
  for (const prompt of [initialReviewerPrompt(input), writerToReviewerPrompt('Response')]) {
    assert.match(prompt, /dispatch sub-agents to run your own prototypes/);
    assert.match(prompt, /defers to implementation for confirmation, under \*\*Missing Program Decisions\*\*/);
  }
});

test('writers and reviewers share the story evidence folder', () => {
  for (const prompt of [initialWriterPrompt(input), initialReviewerPrompt(input)]) {
    assert.match(prompt, /scratch\/program-design\/evidence/);
    assert.match(prompt, /how it was established/);
  }
});
