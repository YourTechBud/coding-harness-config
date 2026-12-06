import assert from 'node:assert/strict';
import test from 'node:test';

import { parsePullRequestReport, pullRequestExtractionPrompt, pullRequestPrompt, storyLinkLine, verifyPullRequest } from '../src/pull-request.js';

test('story link chooses closing syntax for GitHub issues and a related-story line otherwise', () => {
  assert.equal(storyLinkLine('https://github.com/owner/repository/issues/123'), 'Closes owner/repository#123');
  assert.equal(storyLinkLine('#45'), 'Closes #45');
  assert.equal(storyLinkLine('owner/repository#67'), 'Closes owner/repository#67');
  assert.equal(storyLinkLine('https://linear.app/team/issue/ABC-89/story'), 'Related story: https://linear.app/team/issue/ABC-89/story');
});

test('pull-request prompt assigns authorship and submission to the agent without another commit', () => {
  const prompt = pullRequestPrompt({
    worktreePath: '/workspace',
    story: 'https://github.com/owner/repository/issues/123',
    currentStatePath: 'scratch/story/design/current-state.md',
    architecturePath: 'scratch/story/design/architecture.md',
    programDesignPath: 'scratch/story/design/program-design.md',
    entryPlanPath: 'scratch/story/implementation/index.md',
  });
  assert.match(prompt, /Create or update the pull request yourself now/);
  assert.match(prompt, /all implementation commits have already been made/);
  assert.match(prompt, /Target base branch: main/);
  assert.match(prompt, /Closes owner\/repository#123/);
  assert.match(prompt, /Do not create, amend, reset, or remove commits/);
  assert.match(prompt, /Push the current branch/);
  assert.match(prompt, /End with a short report of the pull request/);
  assert.doesNotMatch(prompt, /JSON object/);
});

const story = 'https://github.com/owner/repository/issues/123';
const report = {
  outcome: 'submitted',
  number: 123,
  url: 'https://github.com/owner/repository/pull/123',
  title: 'Deliver the story',
  body: '## Summary\n\nDelivered.\n\nCloses owner/repository#123',
  baseBranch: 'main',
  headBranch: 'story-123',
  state: 'OPEN',
} as const;

test('the extraction prompt carries the agent reply and both result shapes', () => {
  const prompt = pullRequestExtractionPrompt('Opened #123.');
  assert.match(prompt, /Opened #123\./);
  assert.match(prompt, /"outcome":"submitted"/);
  assert.match(prompt, /"outcome":"not-submitted"/);
});

test('the extraction is parsed strictly by shape', () => {
  assert.deepEqual(parsePullRequestReport(JSON.stringify(report)), report);
  assert.deepEqual(parsePullRequestReport('{"outcome":"not-submitted","reason":" push rejected "}'), { outcome: 'not-submitted', reason: 'push rejected' });
  assert.throws(() => parsePullRequestReport(JSON.stringify({ ...report, extra: true })), /exactly these fields/);
  assert.throws(() => parsePullRequestReport('{"outcome":"not-submitted","reason":""}'), /nonempty reason/);
  assert.throws(() => parsePullRequestReport('{"outcome":"maybe"}'), /one of: submitted, not-submitted/);
  assert.throws(() => parsePullRequestReport('no json'), /did not contain a JSON object/);
});

test('a reported pull request must be open, target main, and carry the exact story link', () => {
  assert.deepEqual(verifyPullRequest(report, story), { ...report, outcome: 'pull-request-submitted' });
  assert.deepEqual(verifyPullRequest({ ...report, state: 'open' }, story).state, 'OPEN');
  assert.throws(() => verifyPullRequest({ ...report, body: 'No story link.' }, story), /story-link line/);
  assert.throws(() => verifyPullRequest({ ...report, body: `${report.body}\n\nCloses owner/repository#123` }, story), /exactly once/);
  assert.throws(() => verifyPullRequest({ ...report, state: 'CLOSED' }, story), /must be open/);
  assert.throws(() => verifyPullRequest({ ...report, baseBranch: 'develop' }, story), /target main/);
  assert.throws(() => verifyPullRequest({ ...report, url: 'https://github.com/owner/repository/pull/9' }, story), /same pull request/);
  assert.throws(() => verifyPullRequest({ outcome: 'not-submitted', reason: 'gh auth failed' }, story), /did not submit the pull request: gh auth failed/);
});
