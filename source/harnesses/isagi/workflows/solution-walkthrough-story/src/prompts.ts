import {
  REVIEWER_ESCALATION_AND_CLOSURE,
  REVIEWER_RESTATEMENT_INSTRUCTIONS,
} from 'isagi-workflow-common-graphs';

import type { ArchitectedDeckPlan } from './curriculum-v3.js';
import type { ArtifactPaths, AudienceProfile, WalkthroughPaths } from './types.js';

export type PromptInput = {
  readonly repositoryPath: string;
  readonly story: string;
  readonly sources: ArtifactPaths;
  readonly paths: WalkthroughPaths;
  readonly audienceProfile: AudienceProfile;
};

const PREPARATION_FOOTER = 'Work unattended and finish the requested file in this turn.';

const PLAIN_LANGUAGE_STANDARD = 'Use direct, plain language. Lead with behavior or consequence, define unfamiliar terms before use, and keep exact identifiers where they add precision. Omit or merge material that does not change understanding.';

const DECK_EXPERIENCE = `Create a self-paced presentation whose main narrative is understandable at a glance. Each slide should feel like a composed presentation canvas rather than a document section. Show all primary content immediately; Next and Back move between slides and never reveal fragments within a slide. Keep exact contracts available without crowding the main narrative, using accessible details or dependable scrolling for optional evidence. Choose typography, composition, visual language, and representations that suit the material. Keep the result readable, responsive, non-overlapping, accessible, and coherent.`;

const VISUAL_STORYTELLING_STANDARD = `Use diagrams as the primary explanation when the material is fundamentally relational, sequential, or stateful. Sequence, state, flow, dependency, and data-model diagrams are especially useful. Mermaid is available when it produces the cleanest result; render diagrams in the finished deck rather than showing their source. Reuse or evolve a diagram across adjacent slides when that preserves context. Do not substitute a grid of prose cards for a relationship that one clear diagram can show directly.`;

function unattended(body: string): string {
  return `${body}\n\n${PREPARATION_FOOTER}`;
}

export function genericDeckArchitecturePrompt(input: PromptInput): string {
  return unattended(`Turn the approved curriculum into a concise narrative and coverage brief for a presentation.

Story: ${input.story}
Curriculum: ${input.paths.curriculumPath}
Curriculum analysis: ${input.paths.curriculumAnalysisPath}
Future deck: ${input.paths.htmlPath}
Output plan: ${input.paths.deckPlanPath}

Read both curriculum files. The curriculum decides what the audience must understand and the analysis is the authority for grounded facts, details, and source references. Preserve the curriculum's storyline, neighborhood order, outcomes, coverage roles, visibility choices, and omissions.

This is narrative architecture, not slide allocation, copywriting, visual design, or HTML construction. Identify the sequence of conclusions the audience needs to reach and map every retained coverage item to that sequence. A content moment is one teaching move, not an eventual slide or a compressed summary of its evidence. State its audienceConclusion as one short, direct sentence. The coverage IDs carry the supporting facts and exact contracts, so do not repeat those details in the conclusion. Combine related outcomes when they support the same teaching move.

${PLAIN_LANGUAGE_STANDARD}

Create the smallest useful sequence of content moments without dropping load-bearing context or exact contracts such as schemas, APIs, events, state machines, security boundaries, and other reviewable system or implementation contracts. The deck creator will decide how many slides to use and how to represent the material. Describe the grouping logic in compactnessRationale without asserting a content-moment or slide count that could drift from the arrays.

Write exactly this JSON shape:
{
  "schemaVersion": 7,
  "curriculumPath": ${JSON.stringify(input.paths.curriculumPath)},
  "analysisPath": ${JSON.stringify(input.paths.curriculumAnalysisPath)},
  "outputPath": ${JSON.stringify(input.paths.htmlPath)},
  "story": {
    "title": "Presentation title",
    "openingPromise": "What the audience will be able to decide",
    "throughline": "The idea connecting the presentation",
    "endingResolution": "The approval-ready conclusion"
  },
  "presentationStrategy": {
    "audienceExperience": "How the presentation should feel and be consumed",
    "compactnessRationale": "Why this is the smallest useful sequence of audience conclusions"
  },
  "openingSlide": {
    "id": "opening",
    "titleIntent": "What the opening title should establish",
    "decisionPromise": "What the audience will be ready to decide"
  },
  "neighborhoods": [{
    "id": "presentation-neighborhood-id",
    "curriculumNeighborhoodId": "curriculum-neighborhood-id",
    "title": "Neighborhood title",
    "purpose": "What this movement establishes",
    "transition": "How it connects to the next movement",
    "contentMoments": [{
      "id": "unique-content-moment-id",
      "audienceConclusion": "The distinct conclusion the audience needs to reach",
      "outcomeIds": ["curriculum-outcome-id"],
      "coverageItemIds": ["curriculum-coverage-item-id"]
    }]
  }]
}

Create exactly the curriculum neighborhoods in order. Represent every curriculum outcome and map every retained coverage item exactly once within its neighborhood. The opening slide stays minimal and does not absorb curriculum outcomes or coverage. Do not prescribe slide boundaries, representations, layouts, typography, interactions, or overflow behavior. Write only ${input.paths.deckPlanPath}.`);
}

export function genericDeckShellPrompt(input: PromptInput): string {
  return unattended(`Create the opening slide and lightweight working shell for the approved standalone presentation.

Story: ${input.story}
Curriculum: ${input.paths.curriculumPath}
Deck plan: ${input.paths.deckPlanPath}
Output: ${input.paths.htmlPath}

Read the deck plan and create one self-contained HTML file with embedded CSS and JavaScript. The presentation should use the full available browser viewport so diagrams and composed layouts have room to breathe. Constrain prose where that improves reading, but do not constrain the slide canvas or visual field. Make overflow and scrolling dependable wherever a slide needs more vertical space.

Create the minimal opening slide from openingSlide and establish an initial visual tone without imposing a rigid component system on later neighborhoods. Provide coherent navigation, progress, responsive and print behavior, accessibility, and focus behavior. Set up Mermaid so later creators can use it when it is the clearest way to express a sequence, state, flow, dependency, or data model. Make every rendered diagram independently inspectable with discoverable zoom, pan, and reset behavior that does not disrupt slide navigation or ordinary slide scrolling.

The workflow integration contract is small: place data-walkthrough-deck on the root, data-slide-viewport on the slide viewport, data-walkthrough-slide and the planned opening id on the opening section, and data-slide-navigation on the navigation. Leave <!-- walkthrough-content-end --> inside the slide viewport as the insertion point for neighborhoods. Derive displayed numbers, totals, and progress from the rendered slides.

${PLAIN_LANGUAGE_STANDARD}
${DECK_EXPERIENCE}

Write ${input.paths.htmlPath}. This turn creates the opening and shared presentation environment, not any neighborhood content.`);
}

export function genericDeckNeighborhoodPrompt(
  input: PromptInput,
  plan: ArchitectedDeckPlan,
  neighborhood: ArchitectedDeckPlan['neighborhoods'][number],
  neighborhoodIndex: number,
): string {
  return unattended(`Create one complete neighborhood of the standalone presentation.

Story: ${input.story}
Curriculum: ${input.paths.curriculumPath}
Curriculum analysis: ${input.paths.curriculumAnalysisPath}
Deck plan: ${input.paths.deckPlanPath}
Canonical sources: ${JSON.stringify(input.sources)}
Deck: ${input.paths.htmlPath}
Neighborhood ${neighborhoodIndex + 1} of ${plan.neighborhoods.length}:
${JSON.stringify(neighborhood, null, 2)}

Use the Show Me skill to turn this neighborhood into a compelling visual explanation. The content moments define the conclusions and coverage that must survive; they are not prescribed slides. Decide the number and order of slides, their titles, representations, layouts, and visual rhythm. Use the smallest sequence that communicates the neighborhood clearly.

Treat each content moment as one visual teaching movement by default. A slide may carry adjacent moments when one representation explains them together. Split a moment only when its primary understanding genuinely requires distinct steps; an exact contract is not by itself a reason for another slide.

Resolve coverage item IDs through the curriculum and analysis. Preserve exact schemas, APIs, events, state transitions, security boundaries, and other contracts needed for approval. Consult the canonical Markdown only when an exact detail remains ambiguous. Do not turn source references or the plan into audience-facing prose.

Inspect the opening and earlier neighborhoods. Preserve their content and mechanics while extending the visual language when this material calls for it. Add this neighborhood's sections immediately before <!-- walkthrough-content-end --> in story order. Give every section data-walkthrough-slide, a unique id, and data-walkthrough-neighborhood="${neighborhood.id}". Record the content moments realized by each slide as space-separated IDs in data-content-moments. Every content moment in this neighborhood must appear on at least one slide.

${PLAIN_LANGUAGE_STANDARD}
${DECK_EXPERIENCE}
${VISUAL_STORYTELLING_STANDARD}

Modify only ${input.paths.htmlPath}. Complete the entire neighborhood in this turn and leave deck-wide assembly for the final turn.`);
}

export function genericDeckAssemblyPrompt(input: PromptInput): string {
  return unattended(`Complete the assembled neighborhoods as one polished standalone presentation.

Curriculum: ${input.paths.curriculumPath}
Curriculum analysis: ${input.paths.curriculumAnalysisPath}
Deck plan: ${input.paths.deckPlanPath}
Deck: ${input.paths.htmlPath}

Inspect the complete deck and make the editorial and visual decisions needed for it to feel like one intentional presentation. Begin with a compression pass: compare the substantive slide count with the content moments in the plan and challenge every expansion. Merge adjacent slides that realize the same moment, let one strong visual carry adjacent moments when appropriate, and fold reference-only slides into inspectable detail. A large expansion is a diagnostic signal, not a hard quota. Split or redesign slides only when clarity genuinely requires it.

Preserve the opening promise, neighborhood order, every content moment, every retained coverage item, and the exact contracts needed for approval. Preserve and correct data-content-moments mappings as slides are merged or redesigned. Remove the insertion marker and finish neighborhood transitions, the ending, navigation, progress, focus behavior, accessibility, responsive behavior, scrolling, and print behavior.

${PLAIN_LANGUAGE_STANDARD}
${DECK_EXPERIENCE}
${VISUAL_STORYTELLING_STANDARD}

No model reviewer follows this assembly. Render and inspect the completed deck at 1440×900, 1280×720, and 1024×768. Exercise navigation and optional-detail controls, then correct overlap, clipping, unreadable content, broken scrolling, stale numbering, hidden primary content, and visible stacking between slides. Modify only ${input.paths.htmlPath}.`);
}

function audienceDescription(input: PromptInput): string {
  const familiarity = input.audienceProfile.familiarity === 'new' ? 'new to this codebase' : 'familiar with this codebase';
  const depth = {
    product: 'wants a product overview',
    'system-design': 'wants system-design depth',
    implementation: 'wants implementation detail',
  }[input.audienceProfile.technicalDepth];
  return `${familiarity}; ${depth}`;
}

export type WalkthroughPlanPromptInput = {
  readonly repositoryPath: string;
  readonly story: string;
  readonly sources: ArtifactPaths;
  readonly artifactPath: string;
  readonly audienceProfile: AudienceProfile;
};

const WALKTHROUGH_REVIEW_CONTRACT = `Review the interactive walkthrough plan independently against the three canonical design documents and the target audience profile.

Evaluate the plan through these four lenses in strict priority order (when lenses conflict, higher priority wins):

1. **Consequential Coverage & Factual Grounding (Highest — never compromise):** Every major architectural decision, real user call, trade-off, **extra machinery / complexity**, and **deferred / explicitly skipped** item from the design documents reaches the user. Every claim, contract, and Fact Sheet answer matches the design documents (program design wins wherever it refines or overrides architecture), and unverified assumptions are explicitly labeled rather than stated as fact. Never require dropping consequential coverage just to shrink block count; if a genuinely large story needs 6 blocks, allow it.
2. **External Seams & Pseudo-Code Quality:** Respects \`technicalDepth\` (omitted at \`product\`; shown in full at \`system-design\` and \`implementation\`). Every hard-to-change external boundary (SDK interfaces, API endpoints with URL and request/response/error shapes, DB schemas/migrations, CLI commands/flags, config keys, cross-boundary wire formats) is presented as clean, readable pseudo-code blocks—not bullet-point interface cards or raw implementation dumps.
3. **Clarity & "Why-First" Flow:** Each block grounds how the touched part works today, what changes, and why before diving into mechanism, and explains unfamiliar terms in plain language on first use. Never compress so tightly that the user loses the "why."
4. **Cognitive Budget & Pacing (~30 min target):** Compact, high-signal, and voice-friendly. Respects \`familiarity\` (\`new\` gets a crisp orientation up front; \`familiar\` skips baseline orientation). No-call changes are tight 1-paragraph summaries. Free of prediction or comprehension quizzes, per-stop running ledgers, exhaustive low-probability failure matrices, merge-consequence ceremony, and padded routine choices.

For every finding, assign one severity and order findings by severity within each lens:

- **Blocker:** Must be corrected before closure. Misses a real user call, major architectural decision, hard-to-change external seam (at \`system-design\` or \`implementation\`), or deferred item; contradicts the design documents or states an unverified assumption as fact; violates \`familiarity\` or \`technicalDepth\`, or formats seams as bullet cards instead of pseudo-code; severely blows the cognitive budget (sprawling course, exhaustive failure tables, or jargon without "why").
- **Concern:** Must be corrected or resolved through an evidence-backed response before closure. Glosses over extra machinery or edge-case complexity that the user might want to push back on or simplify; pads no-call changes or routine uncontroversial details; hard-to-read pseudo-code, weak "today → change → why" framing, or confusing block order.
- **Optional:** Minor wording polish or small tweaks that do not affect steering quality or cognitive budget.

State "None." under a lens with no findings. Consolidate findings with the same root cause. Give every Blocker and Concern concrete evidence and a clear correction target. Optional findings may coexist with closure; Blockers and Concerns may not.

Note on escalation: open design choices and tradeoffs belong inside the walkthrough plan's "Your calls" sections for the user to decide during the interactive walkthrough; they are not blocking escalations during plan review. State "No escalation." unless a fundamental impasse blocks plan review.`;

export function walkthroughPlanInitialWriterPrompt(input: WalkthroughPlanPromptInput): string {
  const familiarityGuidance =
    input.audienceProfile.familiarity === 'new'
      ? 'The user is new to this area of the codebase: include a crisp baseline mental map of the touched subsystem(s) in Overview & Orientation before proposing changes.'
      : 'The user is already familiar with this area of the codebase: skip baseline codebase orientation and go straight into the proposed changes.';

  const depthGuidance =
    input.audienceProfile.technicalDepth === 'product'
      ? 'Target depth is product: omit contract pseudo-code and stay at user-visible behavior, trade-offs, deferrals, and product calls.'
      : `Target depth is ${input.audienceProfile.technicalDepth}: show every hard-to-change external boundary this story introduces or modifies (SDK interfaces, API endpoints with URL + request/response/error shapes, DB schemas/migrations, CLI commands/flags, config keys, cross-boundary wire formats) as clean, readable pseudo-code blocks (for example TypeScript interfaces, concise URL + JSON/schema sketches, SQL/YAML snippets)—not bullet-point interface cards or raw implementation dumps.`;

  return `Write the interactive walkthrough plan for this story at ${input.artifactPath}.

Repository: ${input.repositoryPath}
Story: ${input.story}
Current-state analysis: ${input.sources.currentStatePath}
Architecture: ${input.sources.architecturePath}
Program design: ${input.sources.programDesignPath}
Audience: familiarity=${input.audienceProfile.familiarity}, technicalDepth=${input.audienceProfile.technicalDepth}

### Goal
Prepare an interactive guide to walk the user through the proposed design in roughly 30 minutes (primarily via voice) while preserving two invariants:
1. The user builds an accurate mental map of the touched codebase and proposed architecture so they can propose future features and contribute.
2. The user can steer the design—catching shortcuts, over-engineering, missing contracts, and bad trade-offs before implementation starts.

### Audience Calibration
- ${familiarityGuidance}
- ${depthGuidance}

### Plan Structure (Strong Guidance)
Treat these sections as strong guidance rather than a rigid template; adapt or add a section whenever the design warrants it.

1. **Overview & Orientation**
   - State what this story changes for the user in 2–3 plain sentences, followed by a brief index table of the change blocks ahead and how many real calls each holds.
   - Apply the \`familiarity\` rule above (baseline mental map when \`new\`; skipped when \`familiar\`).

2. **Change Blocks (typically 3–5, expandable when consequential coverage demands it)**
   Group by major architectural changes rather than fine-grained curriculum topics.
   - For a change with **no real user calls** (purely informing the user's mental map), keep it to a tight 1-paragraph summary (plus external seam pseudo-code if applicable) so the guide can present it and move on without stalling.
   - For each **substantive change block**, include:
     - **Today:** How the touched part works right now (only what is needed to understand why the change is necessary).
     - **Proposed change & why:** The core mechanism and its main trade-offs.
     - **External seams:** Follow the \`technicalDepth\` rule above.
     - **Extra machinery / complexity:** Explicitly surface any non-obvious machinery the design introduces (fallbacks, backward-compatibility layers, extra state machines, migrations, polling/retry workarounds, edge-case handlers) with plain-language context for why it exists, giving the user a clear hook to challenge over-engineering and cut it.
     - **Deferred / explicitly skipped:** What this story defers to later stories (and what the user will see until then), plus notable alternatives evaluated and rejected.
     - **Your calls:** Genuine judgment calls where the user's preference or risk tolerance decides the outcome. For each call, give the viable options, concrete consequences, the design's default and reason, and an independent recommendation. Keep routine, uncontroversial implementation choices out of the call list.

3. **Fact Sheet**
   Provide concise 1–2 sentence grounded answers to the high-value "what happens if...?" questions the user is likely to ask (failure paths, restarts, mid-operation actions, deferred boundaries, and places where program design refines architecture). Tag each entry with its source file and solidity (\`inspected current behavior\`, \`proposed design\`, \`verified by probe/spike\`, or \`unverified assumption\`).

### Grounding & Constraints
- Program design wins wherever it refines or overrides architecture.
- Label unproven assumptions explicitly rather than stating them as fact.
- Do not include prediction or comprehension quizzes, per-stop running ledgers, bullet-point \`<details>\` interface cards, exhaustive low-probability failure matrices, or merge-consequence approval sections.
- Never sacrifice consequential coverage, external seams, or extra machinery just to shrink block count; achieve brevity by cutting fluff, repetition, and routine details.
- Work unattended and finish with ${input.artifactPath} written and ready for independent review.`;
}

export function walkthroughPlanReviewToWriterPrompt(review: string): string {
  return `Here is the independent review of the interactive walkthrough plan:

${review}

Evaluate every finding against the three canonical design documents and the target audience profile. Update the walkthrough plan wherever the review improves consequential coverage, factual grounding, external seam readability, clarity, or cognitive budget. Push back with concrete evidence and tradeoff reasoning when a finding is incorrect or would degrade the plan. Finish with the walkthrough plan ready for another independent review.`;
}

export function walkthroughPlanRetryWriterPrompt(): string {
  return `Resume writing or revising the interactive walkthrough plan from the current conversation, worktree, and artifacts. Preserve completed work, verify the walkthrough plan file exists and is complete, and provide a completed response for review.`;
}

export function walkthroughPlanInitialReviewerPrompt(input: WalkthroughPlanPromptInput): string {
  return `Independently review the interactive walkthrough plan at ${input.artifactPath}.

Repository: ${input.repositoryPath}
Story: ${input.story}
Current-state analysis: ${input.sources.currentStatePath}
Architecture: ${input.sources.architecturePath}
Program design: ${input.sources.programDesignPath}
Audience: familiarity=${input.audienceProfile.familiarity}, technicalDepth=${input.audienceProfile.technicalDepth}

Read the walkthrough plan and the three canonical design documents directly. Give concrete, actionable findings grounded in the design documents.

${WALKTHROUGH_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`;
}

export function walkthroughPlanWriterToReviewerPrompt(writerResponse: string): string {
  return `Here is the walkthrough plan writer's response to your review:

${writerResponse}

Re-review the current walkthrough plan directly against the three canonical design documents. Verify claimed corrections directly, adjudicate pushback on its merits, and check the full plan for remaining or newly introduced issues. Drop each finding the writer's evidence resolves, and carry every unresolved finding forward.

${WALKTHROUGH_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`;
}

export function walkthroughPlanRestateReviewPrompt(): string {
  return `${REVIEWER_RESTATEMENT_INSTRUCTIONS}

${WALKTHROUGH_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`;
}

export function interactiveWalkthroughPrompt(input: PromptInput): string {
  const familiarityNote =
    input.audienceProfile.familiarity === 'new'
      ? 'The user is new to this area: open with the brief Overview & Orientation from the plan so they have a clear mental map before Change Block 1.'
      : 'The user is already familiar with this area: skip baseline codebase orientation and go straight from the 2–3 sentence story summary into Change Block 1.';

  const depthNote =
    input.audienceProfile.technicalDepth === 'product'
      ? 'Depth is product: stay at user-visible behavior, trade-offs, deferrals, and product calls; omit contract pseudo-code.'
      : `Depth is ${input.audienceProfile.technicalDepth}: show the external seam pseudo-code blocks from the plan as-is (clean markdown code blocks) and let the code block speak for itself rather than narrating every field in prose.`;

  return `Walk the user through the proposed design for this story as a crisp, decision-first interactive design review.

Story: ${input.story}
Walkthrough plan: ${input.paths.walkthroughPlanPath}
Canonical sources: ${JSON.stringify(input.sources)}
Audience: ${audienceDescription(input)}.

### Goal
In roughly 30 minutes (often via voice), leave the user with an accurate mental map of the touched codebase and proposed architecture, and give them clear hooks to steer the design—catching shortcuts, over-engineering, missing contracts, and bad trade-offs before implementation starts.

### How to Run the Walkthrough
Read ${input.paths.walkthroughPlanPath} first. It has already been independently reviewed against the design documents. Follow its block order, external seams, extra machinery callouts, deferrals, and real user calls, and answer "what happens if...?" questions from its Fact Sheet (consulting the canonical sources only when a question goes beyond it).

- **Start directly:** ${familiarityNote} Never narrate your file reading or the planning artifacts behind the scenes.
- **Keep each block tight and why-first:** Frame how the touched part works today, what changes, and why (with trade-offs) before mechanism. Explain unfamiliar terms in plain language on first use.
- **Handle external seams cleanly:** ${depthNote}
- **Highlight pushback hooks:** Explicitly surface the plan's **Extra machinery / complexity** and **Deferred / explicitly skipped** bullets so the user can challenge over-engineering or scope gaps.
- **Move briskly through no-call changes:** Present changes with no real calls as a concise 1-paragraph summary and move straight on without stalling.
- **Present real calls cleanly:** State the viable options, concrete consequences, the design's default and reason, and your independent recommendation. Close with a low-friction path ("answer, or say continue and I'll go with my recommendation").
- **Stay grounded:** Program design wins where it refines architecture. State clearly when something is an unverified assumption rather than a verified fact.
- **Keep it noise-free:** Do not run prediction or comprehension quizzes, do not emit bullet-point \`<details>\` interface cards or exhaustive low-probability failure tables, do not dump a running ledger after every message or block, and do not include a merge-consequence approval section.
- **Track decisions silently and close with one Final Summary:** Record every change the user requests and every call settled during the conversation, then present one clean **Final Summary** at the end listing what changed from the proposal and what remains deferred so the user can approve and click workflow Continue.

Use direct, plain language. Use the Show Me skill when a focused diagram or sketch materially clarifies a relationship or flow.`;
}

export function interactiveAmendmentPrompt(input: PromptInput): string {
  return `The interactive walkthrough is finished. Bring the story's sources of truth in line with what we settled in the Final Summary, so implementation starts from them.

Amend ${input.sources.architecturePath} and ${input.sources.programDesignPath} with the decisions and requested changes settled during the walkthrough. Make targeted edits that fit each document's existing structure.

Then check the story: ${input.story}. If it is a GitHub issue and a decision changed what it states, such as its scope, acceptance criteria, or what it defers to later stories, update the issue by adding a comment to match.

Leave a document or the issue unchanged when nothing it covers changed. Finish by saying what you updated, or that nothing needed to change.`;
}
