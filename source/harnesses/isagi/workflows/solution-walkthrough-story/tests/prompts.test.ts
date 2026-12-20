import assert from 'node:assert/strict';
import test from 'node:test';

import {
  genericDeckArchitecturePrompt,
  genericDeckAssemblyPrompt,
  genericDeckNeighborhoodPrompt,
  genericDeckShellPrompt,
  interactiveAmendmentPrompt,
  interactiveWalkthroughPrompt,
  walkthroughPlanInitialReviewerPrompt,
  walkthroughPlanInitialWriterPrompt,
  type PromptInput,
} from '../src/prompts.js';
import { walkthroughPaths } from '../src/paths.js';
import { plan, sources } from './fixtures.js';

const input: PromptInput = {
  repositoryPath: '/workspace',
  story: 'Story 42',
  sources,
  paths: walkthroughPaths('review'),
  audienceProfile: { familiarity: 'new', technicalDepth: 'system-design' },
};

test('deck architecture owns narrative and coverage without shell mechanics', () => {
  const prompt = genericDeckArchitecturePrompt(input);
  assert.match(prompt, /narrative architecture, not slide allocation/i);
  assert.match(prompt, /every retained coverage item exactly once/i);
  assert.match(prompt, /schemas, APIs, events, state machines, security boundaries/i);
  assert.match(prompt, /deck creator will decide how many slides/i);
  assert.doesNotMatch(prompt, /data-slide-viewport/);
  assert.doesNotMatch(prompt, /Mermaid/);
  assert.doesNotMatch(prompt, /full available browser viewport/);
});

test('shell owns the full-width presentation environment and inspectable diagrams', () => {
  const prompt = genericDeckShellPrompt(input);
  assert.match(prompt, /full available browser viewport/);
  assert.match(prompt, /overflow and scrolling dependable/);
  assert.match(prompt, /Set up Mermaid/);
  assert.match(prompt, /every rendered diagram independently inspectable/i);
  assert.match(prompt, /zoom, pan, and reset/i);
  assert.match(prompt, /does not disrupt slide navigation or ordinary slide scrolling/i);
  assert.match(prompt, /data-walkthrough-deck/);
  assert.match(prompt, /walkthrough-content-end/);
  assert.match(prompt, /not any neighborhood content/);
});

test('neighborhood and assembly prompts preserve creator freedom and protocol mappings', () => {
  const deckPlan = plan();
  const neighborhood = genericDeckNeighborhoodPrompt(input, deckPlan, deckPlan.neighborhoods[0]!, 0);
  const assembly = genericDeckAssemblyPrompt(input);
  assert.match(neighborhood, /content moments define the conclusions and coverage that must survive; they are not prescribed slides/i);
  assert.match(neighborhood, /Decide the number and order of slides/);
  assert.match(neighborhood, /data-content-moments/);
  assert.match(neighborhood, /sequence, state, flow, dependency, and data-model diagrams/i);
  assert.match(assembly, /compression pass/);
  assert.match(assembly, /Preserve the opening promise, neighborhood order, every content moment/);
  assert.match(assembly, /No model reviewer follows this assembly/);
  assert.match(assembly, /1440×900, 1280×720, and 1024×768/);
});

test('walkthrough plan writer calibrates familiarity, technical depth, pseudo-code seams, and extra machinery', () => {
  const prompt = walkthroughPlanInitialWriterPrompt({
    repositoryPath: input.repositoryPath,
    story: input.story,
    sources: input.sources,
    artifactPath: input.paths.walkthroughPlanPath,
    audienceProfile: input.audienceProfile,
  });
  assert.match(prompt, /Audience: familiarity=new, technicalDepth=system-design/);
  assert.match(prompt, /baseline mental map/);
  assert.match(prompt, /pseudo-code blocks/);
  assert.match(prompt, /Extra machinery \/ complexity/);
  assert.match(prompt, /Deferred \/ explicitly skipped/);
  assert.match(prompt, /review\/\.walkthrough\/walkthrough-plan\.md/);
  assert.match(prompt, /Work unattended/);

  const productFamiliar = walkthroughPlanInitialWriterPrompt({
    repositoryPath: input.repositoryPath,
    story: input.story,
    sources: input.sources,
    artifactPath: input.paths.walkthroughPlanPath,
    audienceProfile: { familiarity: 'familiar', technicalDepth: 'product' },
  });
  assert.match(productFamiliar, /skip baseline codebase orientation/i);
  assert.match(productFamiliar, /omit contract pseudo-code/i);
});

test('walkthrough plan reviewer enforces prioritized lenses and Blocker/Concern/Optional closure', () => {
  const prompt = walkthroughPlanInitialReviewerPrompt({
    repositoryPath: input.repositoryPath,
    story: input.story,
    sources: input.sources,
    artifactPath: input.paths.walkthroughPlanPath,
    audienceProfile: input.audienceProfile,
  });
  assert.match(prompt, /Consequential Coverage & Factual Grounding \(Highest/);
  assert.match(prompt, /External Seams & Pseudo-Code Quality/);
  assert.match(prompt, /Cognitive Budget & Pacing/);
  assert.match(prompt, /No re-review needed\./);
});

test('interactive walkthrough guide conducts a concise decision-first review without quizzes or running ledgers', () => {
  const prompt = interactiveWalkthroughPrompt(input);
  assert.match(prompt, /Walkthrough plan: review\/\.walkthrough\/walkthrough-plan\.md/);
  assert.match(prompt, /pseudo-code blocks from the plan as-is/);
  assert.match(prompt, /Extra machinery \/ complexity/);
  assert.match(prompt, /Final Summary/);
  assert.match(prompt, /Do not run prediction or comprehension quizzes/);
  assert.doesNotMatch(prompt, /Work unattended/);
});

test('interactive amendment records settled decisions in the design documents and the story issue only when needed', () => {
  const prompt = interactiveAmendmentPrompt(input);
  assert.match(prompt, new RegExp(`Amend ${sources.architecturePath} and ${sources.programDesignPath}`));
  assert.match(prompt, /Story 42/);
  assert.match(prompt, /GitHub issue/);
  assert.match(prompt, /unchanged when nothing it covers changed/);
});
