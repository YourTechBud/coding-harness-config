import { createReviewedArtifactGraph, type ReviewedArtifactOutput } from 'isagi-workflow-common-graphs';

import {
  walkthroughPlanReviewer,
  walkthroughPlanReviewerJudgment,
  walkthroughPlanWriterJudgment,
  walkthroughPlanner,
} from '../constants.js';
import {
  latestAssistantTurnText,
  parseReviewerRoute,
  parseWriterRoute,
  reviewerRoutingPrompt,
  writerRoutingPrompt,
} from '../judgments.js';
import {
  walkthroughPlanInitialReviewerPrompt,
  walkthroughPlanInitialWriterPrompt,
  walkthroughPlanRestateReviewPrompt,
  walkthroughPlanRetryWriterPrompt,
  walkthroughPlanReviewToWriterPrompt,
  walkthroughPlanWriterToReviewerPrompt,
} from '../prompts.js';
import type { ArtifactPaths, AudienceProfile } from '../types.js';

export type WalkthroughPlanParameters = {
  readonly story: string;
  readonly sources: ArtifactPaths;
  readonly artifactPath: string;
  readonly audienceProfile: AudienceProfile;
};

export type WalkthroughPlanOutput = ReviewedArtifactOutput;

// A planner drafts the interactive walkthrough plan directly from the three design documents and an
// independent reviewer checks it until only Optional findings (or none) remain.
export const WalkthroughPlanGraph = createReviewedArtifactGraph<WalkthroughPlanParameters>({
  key: 'WalkthroughPlan',
  title: 'Plan interactive walkthrough',
  skill: 'show-me',
  roles: { writer: 'Walkthrough planner', reviewer: 'Walkthrough plan reviewer' },
  roundLabel: 'walkthrough plan review round',
  profiles: {
    writer: walkthroughPlanner,
    reviewer: walkthroughPlanReviewer,
    writerJudgment: walkthroughPlanWriterJudgment,
    reviewerJudgment: walkthroughPlanReviewerJudgment,
  },
  phases: {
    writing: 'Planning interactive walkthrough',
    checkingWriter: 'Checking walkthrough planner progress',
    reviewing: 'Reviewing walkthrough plan',
    routingReview: 'Routing walkthrough plan review',
    revising: 'Revising walkthrough plan',
    rereviewing: 'Re-reviewing walkthrough plan',
    restating: 'Restating walkthrough plan review',
    recoveringWriter: 'Recovering walkthrough planner',
    complete: 'Walkthrough plan complete',
    failed: 'Walkthrough plan failed',
  },
  prompts: {
    initialWriter: walkthroughPlanInitialWriterPrompt,
    reviewToWriter: walkthroughPlanReviewToWriterPrompt,
    retryWriter: walkthroughPlanRetryWriterPrompt,
    initialReviewer: walkthroughPlanInitialReviewerPrompt,
    writerToReviewer: walkthroughPlanWriterToReviewerPrompt,
    restateReview: walkthroughPlanRestateReviewPrompt,
    writerRouting: writerRoutingPrompt,
    reviewerRouting: reviewerRoutingPrompt,
  },
  parse: { writerRoute: parseWriterRoute, reviewerRoute: parseReviewerRoute },
  latestAssistantTurnText,
});
