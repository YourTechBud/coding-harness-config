// node_modules/.pnpm/@yourtechbudstudio+isagi-workflow-sdk@0.1.3/node_modules/@yourtechbudstudio/isagi-workflow-sdk/dist/index.js
function i(e) {
  return {
    isagiContract: 5,
    isagiKind: e
  };
}
function h(e) {
  return {
    ...i("workflow"),
    ...e
  };
}

// ../../workflow-libraries/common-graphs/node_modules/.pnpm/@yourtechbudstudio+isagi-workflow-sdk@0.1.3/node_modules/@yourtechbudstudio/isagi-workflow-sdk/dist/index.js
function i2(e) {
  return {
    isagiContract: 5,
    isagiKind: e
  };
}
function s(e) {
  return {
    ...i2("state-field"),
    reduce: e.reduce
  };
}
var c = {
  replace() {
    return s({ reduce: (e, t) => t });
  },
  add() {
    return s({ reduce: (e, t) => e + t });
  },
  append() {
    return s({ reduce: (e, t) => [...e, ...Array.isArray(t) ? t : [t]] });
  },
  union() {
    return s({ reduce: (e, t) => {
      let n = Array.isArray(t) ? t : [t], r = new Set(e), i3 = [...e];
      for (let e2 of n) r.has(e2) || (r.add(e2), i3.push(e2));
      return i3;
    } });
  },
  collection(e) {
    return s({ reduce: (t, n) => {
      switch (n.op) {
        case "clear":
          return [];
        case "remove": {
          let r = new Set(n.ids);
          return t.filter((t2) => !r.has(e(t2)));
        }
        case "add": {
          let r = [...t];
          for (let t2 of n.values) {
            let n2 = e(t2), i3 = r.findIndex((t3) => e(t3) === n2);
            i3 === -1 ? r.push(t2) : r[i3] = t2;
          }
          return r;
        }
      }
    } });
  },
  optional() {
    return s({ reduce: (e, t) => "clear" in t ? null : t.set });
  },
  custom(e) {
    return s({ reduce: e });
  }
};
function l(e, t) {
  return {
    ...i2("operation-node"),
    title: t?.title,
    description: t?.description,
    label: t?.label,
    run: e
  };
}
function u(e) {
  return {
    ...i2("subgraph-node"),
    title: e.title,
    description: e.description,
    label: e.label,
    graph: e.graph,
    parameters: e.parameters,
    onResult: e.onResult
  };
}
function f(e) {
  return {
    ...i2("edge"),
    from: e.from,
    to: e.to,
    choose: e.choose,
    title: e.title
  };
}
function p(e) {
  return {
    ...i2("outcome"),
    kind: e.kind,
    reason: e.reason,
    title: e.title,
    output: e.output
  };
}
function m(e) {
  return {
    ...i2("graph"),
    ...e
  };
}
function g(e) {
  return e && "update" in e ? {
    ...i2("operation-result"),
    type: "complete",
    update: e.update
  } : {
    ...i2("operation-result"),
    type: "complete"
  };
}
function _(e) {
  return "update" in e ? {
    ...i2("operation-result"),
    type: "suspend",
    update: e.update,
    wait: e.wait
  } : {
    ...i2("operation-result"),
    type: "suspend",
    wait: e.wait
  };
}
var y = {
  agentTurn(e) {
    return {
      kind: "agent_turn",
      target: e
    };
  },
  userContinue(e) {
    return e === void 0 ? { kind: "user_continue" } : {
      kind: "user_continue",
      label: e
    };
  },
  userInput(e) {
    return {
      kind: "user_input",
      questions: e
    };
  },
  headlessAgent(e) {
    let t = Array.isArray(e) ? e : [e];
    if (t.length === 0) throw Error("Headless agent wait requires at least one operation.");
    return {
      kind: "headless_agent",
      operations: t
    };
  }
};
var b = {
  isAgentTurn(e) {
    return e.kind === "agent_turn";
  },
  isHeadless(e) {
    return e.kind === "headless_agent";
  },
  requireHeadless(e, t) {
    if (e.kind !== "headless_agent") throw Error(`Expected a headless agent event; received "${e.kind}".`);
    let n = e.results.find((e2) => e2.operationId === t);
    if (!n) throw Error(`The headless agent event carries no result for operation "${t}".`);
    return n;
  },
  isSubgraph(e) {
    return e.kind === "subgraph";
  }
};

// ../../workflow-libraries/common-graphs/src/agent-turn.ts
function ownedPane(agent) {
  if (agent.paneId === null) throw new Error(`Agent session ${agent.agentSessionId} has no pane owned by this workflow.`);
  return agent.paneId;
}
var AgentTurnGraph = m({
  key: "AgentTurn",
  title: "Agent turn",
  label: (parameters) => parameters.label,
  init: (_destination, request) => ({ request, agent: null, turn: null, resubmits: 0, stalled: null, interruption: null }),
  state: {
    request: c.replace(),
    agent: c.replace(),
    turn: c.replace(),
    resubmits: c.replace(),
    stalled: c.replace(),
    interruption: c.replace()
  },
  entry: "send",
  nodes: {
    send: l(async (ctx, { request }) => {
      if (request.feedback) await ctx.setUiFeedback(request.feedback);
      if (request.session.kind === "spawn") {
        const { kind: _kind, ...profile } = request.session;
        const spawned = await ctx.spawnAgentSession({ ...profile, prompt: request.prompt, modifiers: request.modifiers });
        return _({
          update: { agent: { agentSessionId: spawned.agentSessionId, paneId: spawned.paneId }, turn: { agentSessionId: spawned.agentSessionId, sentAt: spawned.sentAt } },
          wait: y.agentTurn(spawned)
        });
      }
      const { agentSessionId, paneId } = request.session;
      const sent = await ctx.sendAgentPrompt({ agentSessionId, prompt: request.prompt, modifiers: request.modifiers });
      return _({ update: { agent: { agentSessionId, paneId }, turn: sent }, wait: y.agentTurn(sent) });
    }, { title: "Send the prompt", label: (state) => state.request.label }),
    resubmit: l(async (ctx, state) => {
      const { label, prompt, modifiers } = state.request;
      const agent = must(state.agent, "agent");
      const role = label.toLowerCase();
      await ctx.setUiFeedback({ kind: "warning", phase: `Retrying ${role}`, message: `The ${role} harness turn failed. Resubmitting its previous message.` });
      const sent = await ctx.sendAgentPrompt({ agentSessionId: agent.agentSessionId, prompt, modifiers });
      await ctx.log("warning", `Resubmitted the previous message after harness_error ${state.resubmits + 1}/${state.request.resubmitOnHarnessError ?? 0} to ${role} session ${agent.agentSessionId}.`);
      return _({ update: { turn: sent, resubmits: state.resubmits + 1 }, wait: y.agentTurn(sent) });
    }, { title: "Resubmit after a harness error" }),
    askUser: l(async (ctx, state) => {
      const { label } = state.request;
      const { paneId } = must(state.agent, "agent");
      const where = paneId === null ? "its pane" : `pane ${paneId}`;
      await ctx.setUiFeedback({ kind: "warning", phase: `${label} stopped`, message: `Continue the agent in ${where} by hand until it finishes, then select Continue.` });
      await ctx.log("warning", must(state.stalled, "stalled turn"));
      return _({ wait: y.userContinue(`${label} stopped. Continue the agent by hand, then Continue.`) });
    }, { title: "Ask the user to finish the agent" }),
    recheck: l(async (_ctx, state) => _({ wait: y.agentTurn(must(state.turn, "turn")) }), { title: "Check the latest turn" })
  },
  edges: {
    afterSend: f({ from: "send", to: ["ended", "resubmit", "askUser", "interrupted"], choose: routeTurn }),
    afterResubmit: f({ from: "resubmit", to: ["ended", "resubmit", "askUser", "interrupted"], choose: routeTurn }),
    afterAskUser: f({ from: "askUser", to: ["recheck"], choose: () => ({ to: "recheck" }) }),
    afterRecheck: f({ from: "recheck", to: ["ended", "resubmit", "askUser", "interrupted"], choose: routeTurn })
  },
  outcomes: {
    ended: p({ kind: "success", title: "Turn ended", output: (state) => ({ outcome: "ended", agent: must(state.agent, "agent") }) }),
    interrupted: p({ kind: "failure", title: "Agent session ended", output: (state) => ({ outcome: "interrupted", agent: must(state.agent, "agent"), reason: must(state.interruption, "interruption") }) })
  }
});
function routeTurn(state, event) {
  const { label } = state.request;
  if (event.kind !== "agent_turn") throw new Error(`${label} resumed with an unexpected ${event.kind} event.`);
  const { agentSessionId, paneId } = must(state.agent, "agent");
  const where = paneId === null ? `session ${agentSessionId}` : `pane ${paneId}`;
  if (event.outcome === "ended") return { to: "ended", update: { stalled: null } };
  if (event.outcome === "failed" && event.reason === "harness_error" && state.resubmits < (state.request.resubmitOnHarnessError ?? 0)) return { to: "resubmit" };
  if (event.outcome === "failed") return { to: "askUser", update: { stalled: `${label} failed in ${where}: ${event.reason}` } };
  return { to: "interrupted", update: { interruption: `${label} was interrupted in ${where}: ${event.reason}` } };
}
function agentTurn(spec) {
  return u({
    graph: AgentTurnGraph,
    title: spec.title,
    ...spec.label ? { label: spec.label } : {},
    parameters: spec.parameters,
    onResult: (state, result) => spec.onResult(state, result.output)
  });
}
function must(value, label) {
  if (value === null) throw new Error(`Agent turn state is missing its ${label}.`);
  return value;
}

// ../../workflow-libraries/common-graphs/src/judgment.ts
var MAX_ATTEMPTS = 3;
function createJudgmentGraph(spec) {
  return m({
    key: spec.key,
    title: spec.title,
    label: (parameters) => `Route the ${parameters.label}`,
    init: (_destination, request) => ({ request, operationId: null, attempts: 0, error: null, route: null }),
    state: {
      request: c.replace(),
      operationId: c.replace(),
      attempts: c.replace(),
      error: c.replace(),
      route: c.replace()
    },
    entry: "judge",
    nodes: {
      judge: l(async (ctx, state) => {
        const { label, profile, prompt, feedback } = state.request;
        if (feedback) await ctx.setUiFeedback(feedback);
        const handle = await ctx.runHeadlessAgent({ ...profile, prompt });
        await ctx.log("info", `Started ${label} routing judgment ${handle.operationId} (attempt ${state.attempts + 1}/${MAX_ATTEMPTS}).`);
        return _({ update: { operationId: handle.operationId, attempts: state.attempts + 1 }, wait: y.headlessAgent(handle) });
      }, { title: "Run the judgment" }),
      askUser: l(async (ctx, state) => {
        const { label } = state.request;
        await ctx.setUiFeedback({ kind: "warning", phase: `The ${label} response could not be routed`, message: `The ${label} judgment failed ${MAX_ATTEMPTS} times. Check the logs, then select Continue to read the latest response and judge it again.` });
        await ctx.log("warning", `${label} routing failed: ${state.error ?? "unknown error"}`);
        return _({ wait: y.userContinue(`The ${label} response could not be routed. Continue to judge it again.`) });
      }, { title: "Ask the user before judging again" })
    },
    edges: {
      afterJudge: f({
        from: "judge",
        to: ["judged", "judge", "askUser"],
        choose: (state, event) => routeJudgment(state, event, spec.parse)
      }),
      afterAskUser: f({ from: "askUser", to: ["rejudge"], choose: () => ({ to: "rejudge" }) })
    },
    outcomes: {
      judged: p({
        kind: "success",
        title: "Judged",
        output: (state) => {
          if (state.route === null) throw new Error("Judgment state is missing its route.");
          return { outcome: "judged", route: state.route };
        }
      }),
      rejudge: p({ kind: "success", title: "Judge again", output: () => ({ outcome: "rejudge" }) })
    }
  });
}
function routeJudgment(state, event, parse) {
  if (state.operationId === null) throw new Error("Judgment state is missing its operation.");
  const result = b.requireHeadless(event, state.operationId);
  let error;
  if (result.status === "completed") {
    try {
      return { to: "judged", update: { route: parse(result.output ?? ""), error: null } };
    } catch (parseError) {
      error = parseError instanceof Error ? parseError.message : String(parseError);
    }
  } else {
    error = `Judgment did not complete${result.error ? `: ${result.error}` : ""}.`;
  }
  return { to: state.attempts < MAX_ATTEMPTS ? "judge" : "askUser", update: { error } };
}

// ../../workflow-libraries/common-graphs/src/reviewed-artifact.ts
import { stat } from "node:fs/promises";
import { resolve } from "node:path";

// ../../workflow-libraries/common-graphs/src/fail-step.ts
async function failStep(ctx, feedback, diagnostic) {
  await ctx.setUiFeedback({ kind: "error", ...feedback });
  await ctx.log("error", diagnostic);
  throw new Error(diagnostic);
}

// ../../workflow-libraries/common-graphs/src/reviewed-artifact.ts
var MAX_WRITER_RECOVERIES = 1;
function createReviewedArtifactGraph(config) {
  const writer2 = createWriterGraph(config);
  const review = createReviewGraph(config);
  return m({
    key: config.key,
    title: config.title,
    init: (_destination, context) => ({ context, writer: null, reviewer: null, writerResponse: null, review: null, reviewRound: 0, verdict: null, reviewReason: null, failure: null }),
    state: {
      context: c.replace(),
      writer: c.replace(),
      reviewer: c.replace(),
      writerResponse: c.replace(),
      review: c.replace(),
      reviewRound: c.replace(),
      verdict: c.replace(),
      reviewReason: c.replace(),
      failure: c.replace()
    },
    entry: "write",
    nodes: {
      write: u({
        graph: writer2,
        title: "Write the artifact",
        parameters: (state) => ({ context: state.context, writer: null, review: null }),
        onResult: (_state, { output }) => output.outcome === "failed" ? { failure: output.failure } : { writer: output.writer, writerResponse: output.response }
      }),
      review: u({
        graph: review,
        title: "Review the artifact",
        label: (state) => `Review round ${state.reviewer ? state.reviewRound + 1 : 1}`,
        parameters: (state) => ({ context: state.context, reviewer: state.reviewer, writerResponse: state.writerResponse, round: state.reviewer ? state.reviewRound + 1 : 1 }),
        onResult: (_state, { output }) => output.outcome === "failed" ? { failure: output.failure } : { reviewer: output.reviewer, review: output.review, verdict: output.verdict, reviewReason: output.reason, reviewRound: output.round }
      }),
      revise: u({
        graph: writer2,
        title: "Revise the artifact",
        parameters: (state) => ({ context: state.context, writer: must2(state.writer, "writer"), review: must2(state.review, "review") }),
        onResult: (_state, { output }) => output.outcome === "failed" ? { failure: output.failure } : { writerResponse: output.response }
      }),
      askHuman: l(async (ctx, state) => {
        const reason = must2(state.reviewReason, "review decision");
        const message = `${reason} Resolve it with ${config.roles.reviewer.toLowerCase()}, then select Continue.`;
        await ctx.setUiFeedback({ kind: "warning", phase: "Waiting for your decision", message });
        await ctx.log("warning", `${config.roundLabel} ${state.reviewRound} needs a human decision: ${reason}
${must2(state.review, "review")}`);
        return _({ wait: y.userContinue(message) });
      }, { title: "Wait for your decision" }),
      restate: u({
        graph: review,
        title: "Restate the review with your decision",
        label: (state) => `Restate review round ${state.reviewRound}`,
        parameters: (state) => ({ context: state.context, reviewer: must2(state.reviewer, "reviewer"), writerResponse: null, round: state.reviewRound, restate: true }),
        onResult: (_state, { output }) => output.outcome === "failed" ? { failure: output.failure } : { reviewer: output.reviewer, review: output.review, verdict: output.verdict, reviewReason: output.reason, reviewRound: output.round }
      }),
      finish: l(async (ctx, state) => {
        await ctx.setUiFeedback({ phase: config.phases.complete });
        await ctx.closePane(ownedPane(must2(state.writer, "writer")));
        await ctx.closePane(ownedPane(must2(state.reviewer, "reviewer")));
        await ctx.log("info", `${config.phases.complete} after ${state.reviewRound} review rounds.`);
        return g();
      }, { title: "Close the writer and reviewer" }),
      reportFailure: l(async (ctx, state) => {
        const failure = must2(state.failure, "failure");
        await ctx.setUiFeedback({ kind: "error", phase: config.phases.failed, message: failure.message });
        await ctx.log("error", failure.diagnostic);
        return g();
      }, { title: "Report the failure" })
    },
    edges: {
      afterWrite: f({ from: "write", to: ["review", "reportFailure"], choose: (state) => ({ to: state.failure ? "reportFailure" : "review" }) }),
      afterReview: f({
        from: "review",
        to: ["finish", "revise", "askHuman", "reportFailure"],
        choose: (state) => {
          if (state.failure) return { to: "reportFailure" };
          if (state.verdict === "human-decision") return { to: "askHuman" };
          return { to: state.verdict === "complete" ? "finish" : "revise" };
        }
      }),
      afterRevise: f({ from: "revise", to: ["review", "reportFailure"], choose: (state) => ({ to: state.failure ? "reportFailure" : "review" }) }),
      afterAskHuman: f({ from: "askHuman", to: ["restate"], choose: (_state, event) => {
        if (event.kind !== "user_continue") throw new Error(`The human decision resumed with an unexpected ${event.kind} event.`);
        return { to: "restate" };
      } }),
      afterRestate: f({
        from: "restate",
        to: ["revise", "askHuman", "reportFailure"],
        choose: (state) => {
          if (state.failure) return { to: "reportFailure" };
          return { to: state.verdict === "human-decision" ? "askHuman" : "revise" };
        }
      }),
      afterFinish: f({ from: "finish", to: ["reviewed"], choose: () => ({ to: "reviewed" }) }),
      afterReportFailure: f({ from: "reportFailure", to: ["failed"], choose: () => ({ to: "failed" }) })
    },
    outcomes: {
      reviewed: p({ kind: "success", title: "Artifact reviewed", output: (state) => ({ outcome: "artifact-reviewed", artifactPath: state.context.artifactPath, reviewCount: state.reviewRound }) }),
      failed: p({ kind: "failure", title: "Artifact not reviewed", output: (state) => ({ outcome: "failed", reason: must2(state.failure, "failure").diagnostic }) })
    }
  });
}
function createWriterGraph(config) {
  const judgment = createJudgmentGraph({ key: `${config.key}WriterJudgment`, title: "Route the writer", parse: config.parse.writerRoute });
  const role = config.roles.writer;
  const resubmit = config.resubmitOnHarnessError ? { resubmitOnHarnessError: config.resubmitOnHarnessError } : {};
  return m({
    key: `${config.key}Writer`,
    title: "Writer turn",
    label: (parameters) => parameters.writer ? "Revise the artifact" : "Write the artifact",
    init: (destination, parameters) => ({
      repositoryPath: destination.worktreePath,
      ...parameters,
      turn: null,
      response: null,
      artifactExists: false,
      recoveryAttempts: 0,
      route: null,
      routingReason: null,
      failure: null
    }),
    state: {
      repositoryPath: c.replace(),
      context: c.replace(),
      writer: c.replace(),
      review: c.replace(),
      turn: c.replace(),
      response: c.replace(),
      artifactExists: c.replace(),
      recoveryAttempts: c.replace(),
      route: c.replace(),
      routingReason: c.replace(),
      failure: c.replace()
    },
    entry: "prompt",
    nodes: {
      prompt: agentTurn({
        title: "Prompt the writer",
        parameters: (state) => state.writer === null ? {
          label: role,
          session: { kind: "spawn", ...config.profiles.writer },
          modifiers: [{ kind: "skill", name: config.skill }],
          prompt: config.prompts.initialWriter({ ...state.context, repositoryPath: state.repositoryPath }),
          feedback: { phase: config.phases.writing },
          ...resubmit
        } : {
          label: role,
          session: { kind: "existing", ...state.writer },
          prompt: config.prompts.reviewToWriter(must2(state.review, "review")),
          feedback: { phase: config.phases.revising },
          ...resubmit
        },
        onResult: (_state, turn) => ({ turn, writer: turn.agent })
      }),
      readResponse: l(async (ctx, state) => {
        const writer2 = must2(state.writer, "writer");
        const response = config.latestAssistantTurnText(await ctx.getConversationHistory(writer2.agentSessionId));
        if (response) {
          const artifactExists = await artifactFileExists(resolve(state.repositoryPath, state.context.artifactPath));
          return g({ update: { response, artifactExists } });
        }
        return failStep(ctx, { phase: config.phases.failed, message: "No writer response was found" }, `writer session ${writer2.agentSessionId} has no complete assistant turn to inspect.`);
      }, { title: "Read the writer's reply" }),
      judge: u({
        graph: judgment,
        title: "Route the writer",
        parameters: (state) => ({
          label: "writer",
          profile: config.profiles.writerJudgment,
          prompt: config.prompts.writerRouting({ writerResponse: must2(state.response, "writer response"), artifactPath: state.context.artifactPath, artifactExists: state.artifactExists }),
          feedback: { phase: config.phases.checkingWriter }
        }),
        onResult: (_state, { output }) => output.outcome === "judged" ? { route: output.route.outcome, routingReason: output.route.reason } : { route: null, routingReason: null }
      }),
      askUser: l(async (ctx, state) => {
        const writer2 = must2(state.writer, "writer");
        const phase = "The writer needs help finishing the artifact";
        const reason = state.artifactExists ? must2(state.routingReason, "writer routing reason") : `The artifact file is missing or empty at ${state.context.artifactPath}.`;
        const message = `${reason} Resolve it with ${role.toLowerCase()}, then select Continue.`;
        await ctx.setUiFeedback({ kind: "warning", phase, message });
        await ctx.log("warning", `Writer session ${writer2.agentSessionId}: ${phase}. ${reason}
Latest response:
${must2(state.response, "writer response")}`);
        return _({ wait: y.userContinue(message) });
      }, { title: "Ask the user to resolve the writer" }),
      nudge: agentTurn({
        title: "Ask the writer to resume",
        parameters: (state) => ({
          label: role,
          session: { kind: "existing", ...must2(state.writer, "writer") },
          prompt: config.prompts.retryWriter(),
          feedback: { phase: config.phases.recoveringWriter },
          ...resubmit
        }),
        onResult: (state, turn) => ({ turn, recoveryAttempts: state.recoveryAttempts + 1 })
      })
    },
    edges: {
      afterPrompt: afterWriterTurn("prompt", role),
      afterReadResponse: f({ from: "readResponse", to: ["judge"], choose: () => ({ to: "judge" }) }),
      afterJudge: f({
        from: "judge",
        to: ["ready", "nudge", "askUser", "readResponse"],
        choose: (state) => {
          if (state.route === null) return { to: "readResponse" };
          if (state.route === "ready" && state.artifactExists) return { to: "ready" };
          return { to: state.recoveryAttempts < MAX_WRITER_RECOVERIES ? "nudge" : "askUser" };
        }
      }),
      afterAskUser: f({
        from: "askUser",
        to: ["nudge"],
        choose: (_state, event) => {
          if (event.kind !== "user_continue") throw new Error(`The writer recovery resumed with an unexpected ${event.kind} event.`);
          return { to: "nudge" };
        }
      }),
      afterNudge: afterWriterTurn("nudge", role, "readResponse")
    },
    outcomes: {
      ready: p({ kind: "success", title: "Writer ready", output: (state) => ({ outcome: "ready", writer: must2(state.writer, "writer"), response: must2(state.response, "writer response") }) }),
      failed: p({ kind: "failure", title: "Writer failed", output: (state) => ({ outcome: "failed", failure: must2(state.failure, "failure") }) })
    }
  });
  function afterWriterTurn(from, label, next = "readResponse") {
    return f({ from, to: [next, "failed"], choose: (state) => afterTurn(state, label, next) });
  }
}
function createReviewGraph(config) {
  const judgment = createJudgmentGraph({ key: `${config.key}ReviewJudgment`, title: "Route the review", parse: config.parse.reviewerRoute });
  const role = config.roles.reviewer;
  const resubmit = config.resubmitOnHarnessError ? { resubmitOnHarnessError: config.resubmitOnHarnessError } : {};
  return m({
    key: `${config.key}Review`,
    title: "Review round",
    label: (parameters) => `${parameters.restate ? "Restate review" : "Review"} round ${parameters.round}`,
    init: (destination, parameters) => ({ repositoryPath: destination.worktreePath, ...parameters, restate: parameters.restate ?? false, turn: null, review: null, verdict: null, routingReason: null, failure: null }),
    state: {
      repositoryPath: c.replace(),
      context: c.replace(),
      reviewer: c.replace(),
      writerResponse: c.replace(),
      round: c.replace(),
      restate: c.replace(),
      turn: c.replace(),
      review: c.replace(),
      verdict: c.replace(),
      routingReason: c.replace(),
      failure: c.replace()
    },
    entry: "prompt",
    nodes: {
      prompt: agentTurn({
        title: "Prompt the reviewer",
        parameters: (state) => state.reviewer === null ? {
          label: role,
          session: { kind: "spawn", ...config.profiles.reviewer },
          modifiers: [{ kind: "skill", name: config.skill }],
          prompt: config.prompts.initialReviewer({ ...state.context, repositoryPath: state.repositoryPath }),
          feedback: { phase: config.phases.reviewing },
          ...resubmit
        } : state.restate ? {
          label: role,
          session: { kind: "existing", ...state.reviewer },
          prompt: config.prompts.restateReview(),
          feedback: { phase: config.phases.restating },
          ...resubmit
        } : {
          label: role,
          session: { kind: "existing", ...state.reviewer },
          prompt: config.prompts.writerToReviewer(must2(state.writerResponse, "writer response")),
          feedback: { phase: config.phases.rereviewing },
          ...resubmit
        },
        onResult: (_state, turn) => ({ turn, reviewer: turn.agent })
      }),
      readReview: l(async (ctx, state) => {
        const reviewer2 = must2(state.reviewer, "reviewer");
        const review = config.latestAssistantTurnText(await ctx.getConversationHistory(reviewer2.agentSessionId));
        if (review) return g({ update: { review } });
        return failStep(ctx, { phase: config.phases.failed, message: "No reviewer response was found" }, `reviewer session ${reviewer2.agentSessionId} has no complete assistant turn to inspect.`);
      }, { title: "Read the reviewer's reply" }),
      judge: u({
        graph: judgment,
        title: "Route the review",
        parameters: (state) => ({
          label: "reviewer",
          profile: config.profiles.reviewerJudgment,
          prompt: config.prompts.reviewerRouting({ review: must2(state.review, "review") }),
          feedback: { phase: config.phases.routingReview }
        }),
        onResult: (_state, { output }) => output.outcome === "judged" ? { verdict: output.route.outcome, routingReason: output.route.reason } : { verdict: null, routingReason: null }
      })
    },
    edges: {
      afterPrompt: f({ from: "prompt", to: ["readReview", "failed"], choose: (state) => afterTurn(state, role, "readReview") }),
      afterReadReview: f({ from: "readReview", to: ["judge"], choose: () => ({ to: "judge" }) }),
      afterJudge: f({
        from: "judge",
        to: ["reviewed", "readReview"],
        choose: (state) => {
          if (state.verdict === null) return { to: "readReview" };
          return { to: "reviewed" };
        }
      })
    },
    outcomes: {
      reviewed: p({
        kind: "success",
        title: "Reviewed",
        output: (state) => {
          const verdict = must2(state.verdict, "verdict");
          return { outcome: "reviewed", verdict, reason: must2(state.routingReason, "review routing reason"), reviewer: must2(state.reviewer, "reviewer"), review: must2(state.review, "review"), round: state.round };
        }
      }),
      failed: p({ kind: "failure", title: "Review failed", output: (state) => ({ outcome: "failed", failure: must2(state.failure, "failure") }) })
    }
  });
}
async function artifactFileExists(path) {
  try {
    const info = await stat(path);
    return info.isFile() && info.size > 0;
  } catch (error) {
    if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR")) return false;
    throw error;
  }
}
function afterTurn(state, label, next) {
  const turn = must2(state.turn, "agent turn");
  if (turn.outcome === "interrupted") return { to: "failed", update: { failure: { message: `${label} failed because its agent session ended.`, diagnostic: turn.reason } } };
  return { to: next };
}
function must2(value, label) {
  if (value === null) throw new Error(`Reviewed artifact state is missing its ${label}.`);
  return value;
}

// ../../workflow-libraries/common-graphs/src/artifact-routing.ts
var WRITER_ROUTING_INSTRUCTIONS = `Return exactly one JSON object with exactly these fields:
{"outcome":"ready","reason":"The writing or revision is complete and ready for review."}

Apply this precedence:
1. Return "ready" when the artifact file exists and the writer reports completed writing or revisions for review, including an evidence-backed response that applies some findings and pushes back on others. Ready for review is separate from reviewer acceptance. Findings the reviewer can adjudicate, recorded uncertainty, and decisions the writer says need the user do not make a completed turn incomplete; the reviewer decides what to escalate to the user.
2. Return "incomplete" when the artifact file is missing or the writer reports unfinished writing, only intended future work, or no completed artifact turn. Explain what remains in reason.

Every outcome is valid on every invocation. Return a concise, nonempty reason and no confidence, commentary, markdown, or extra JSON fields.`;
var REVIEWER_ROUTING_INSTRUCTIONS = `Return exactly one JSON object with exactly these fields:
{"outcome":"revise","reason":"The artifact needs corrections."}

Apply this precedence:
1. Return "human-decision" when the reviewer identifies a specific unresolved decision or input that requires the user before writing or acceptance can proceed, or explicitly escalates a fundamental impasse. Name the decision in reason. A required user decision takes precedence over closure language or a contradictory "No escalation." section. An ordinary disagreement or held finding that the agents can resolve is not a human decision.
2. Return "complete" when the reviewer explicitly closes the loop with "No re-review needed." and does not simultaneously report an open Blocker, Concern, or human decision. Optional findings may coexist with completion.
3. Return "revise" for every other response, including any Blocker or Concern the writer can address, incomplete corrections, held findings, new findings, ambiguous closure language, and requests for another review round.

Every outcome is valid on every invocation. Return a concise, nonempty reason and no confidence, commentary, markdown, or extra JSON fields.`;
var REVIEWER_ESCALATION_AND_CLOSURE = `Always include a Human Escalation section. When a specific unresolved user decision or input blocks further writing or acceptance, explicitly state "Escalation required:", explain the decision, the recommendation, alternatives, and consequences. Escalate this decision even when you and the writer agree. Also escalate a fundamental impasse when repeated substantive disagreement is unlikely to be resolved by another exchange, explaining both positions. Otherwise state "No escalation." An ordinary disagreement or held finding the agents can resolve is not an escalation.

When no Blocker, Concern, or blocking human decision remains, end with the exact line: No re-review needed.`;
var WRITER_INPUT_POLICY = `When a specific user decision or input blocks further writing or acceptance, preserve the completed work and clearly state the decision needed, your recommendation, alternatives, and consequences. Distinguish this blocking decision from nonblocking uncertainty and findings the reviewer can adjudicate. Keep scope decisions with the user.`;
var REVIEWER_RESTATEMENT_INSTRUCTIONS = `The user has responded to your escalation in this conversation. Restate your complete review for the writer with every decision and piece of feedback from that discussion incorporated. The writer has not seen this conversation, so the restated review must stand on its own: record each decision the user settled as binding, update or drop the findings those decisions resolve, and keep every other finding in full. The artifact does not yet reflect these decisions, so keep a finding open wherever the writer still has to apply one. Escalate again only a decision the user left unresolved.`;
function parseWriterRoute(output) {
  return parseJudgment(output, ["ready", "incomplete"], "writer");
}
function parseReviewerRoute(output) {
  return parseJudgment(output, ["complete", "revise", "human-decision"], "reviewer");
}
function parseJudgment(output, allowed, label) {
  const first = output.indexOf("{");
  const last = output.lastIndexOf("}");
  if (first < 0 || last < first) throw new Error("Judgment output did not contain a JSON object.");
  const value = JSON.parse(output.slice(first, last + 1));
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} judgment must be a JSON object.`);
  const record = value;
  const keys = Object.keys(record);
  if (keys.length !== 2 || !keys.includes("outcome") || !keys.includes("reason")) throw new Error(`${label} judgment must contain exactly two fields: outcome and reason.`);
  if (typeof record.outcome !== "string" || !allowed.includes(record.outcome)) throw new Error(`${label} judgment outcome must be one of: ${allowed.join(", ")}.`);
  if (typeof record.reason !== "string" || record.reason.trim().length === 0) throw new Error(`${label} judgment reason must be nonempty text.`);
  return { outcome: record.outcome, reason: record.reason.trim() };
}

// src/constants.ts
var writer = {
  harness: "antigravity",
  model: "gemini-4-neon",
  effort: "high"
};
var reviewer = {
  harness: "claude",
  model: "opus",
  effort: "high"
};
var writerJudgment = {
  harness: "antigravity",
  model: "gemini-4-hydrogen",
  effort: "low"
};
var reviewerJudgment = {
  harness: "antigravity",
  model: "gemini-4-hydrogen",
  effort: "low"
};

// src/prompts.ts
var PROMPT_FOOTER = "Do not run any tasks/shell commands in the background, but you are allowed to run tasks and shell commands in the foreground.";
var WRITER_VERIFICATION_POLICY = `Settle every uncertainty the program design depends on before handing it over, so that no factual question is left to be confirmed during implementation or the walkthrough. Wherever the design rests on behavior you have not verified, such as how a harness, library, framework, platform, or external tool actually behaves, or which of several readings of the evidence holds, dispatch sub-agents to resolve it empirically through targeted prototypes, captures, experiments, or source inspection, and wait for them to finish before you respond. Keep prototypes outside the repository's tracked code. Fold each result into the design and record what it established and how it was checked, so the reviewer can reproduce it. A question that evidence cannot settle, such as a tradeoff or a scope choice, belongs to the user as an explicit decision.`;
var REVIEWER_VERIFICATION_POLICY = `Test the load-bearing claims yourself rather than accepting the writer's evidence at face value. Dispatch sub-agents to run your own prototypes, captures, or experiments wherever a claim the program design depends on is unverified, weakly evidenced, or likely to behave differently in practice, and wait for them to finish before you respond. Base findings on what those checks show.`;
var DESIGN_SCOPE = `The story defines the bounded scope through its acceptance criteria, provided contracts, and explicitly agreed design decisions. Treat initial thinking, plans, and other suggested approaches recorded in the story as strong starting suggestions rather than requirements, except where they record those binding commitments. The supplied architecture artifact is completed predecessor work to build on, not an initial suggestion to redesign. Preserve its system shape and decisions within the story's scope, correcting substantive flaws when necessary. Ground factual constraints in repository evidence. Prefer the simplest program design that fulfills the story's binding scope within that architecture. Keep behavior and edge-case coverage to what that scope requires. Surface any needed scope change as a decision for the user rather than adopting it unattended.`;
var PROGRAM_REVIEW_CONTRACT = `${DESIGN_SCOPE}

Review the artifact through each of these sections:

- **Contradictions:** Decisions or claims that conflict with the story, verified repository behavior or framework constraints, the supplied architecture's system shape and decisions within the story's scope, or another contract, representation, invariant, flow, or decision in the program design. Distinguish repository facts, inherited architecture decisions, and proposed program-design choices.
- **Important Simplifications:** A simpler program design that preserves the binding scope and required behavior with fewer modules, abstractions, cross-module contracts, representations, transformations, state copies, control-flow branches, or special cases. Prefer an existing code seam when it already supports the requirement. Explain what the simplification preserves; removing necessary precision is not a simplification.
- **Missing Program Decisions:** Missing or materially ambiguous decisions that would force implementation planning to invent a consequential contract, representation, behavior, or code structure. Check relevant load-bearing module homes, responsibilities, dependencies, call paths, external and cross-module contracts, schemas, types, signatures, representations, invariants, identity, ownership, lifetime, optionality, validation, mutability, success and failure behavior, state transitions, transformations, ordering, concurrency, cancellation, timeout, retry, idempotency, transaction boundaries, stale data, partial failure, compatibility, migration, test seams, observable outcomes, and story or architecture traceability. Require only what materially shapes this story.
- **Other Significant Issues:** Feasibility problems, weak evidence, circular dependencies, duplicated authority, leaky abstractions, design choices presented as repository facts, inappropriate scope, overspecified incidental implementation details, implementation sequencing leaking into the artifact, material operability or quality concerns, predecessor flaws that prevent coherence, and conflicts with applicable engineering guidance that do not fit the sections above.

For every finding, assign one severity and order findings by severity within each section:

- **Blocker:** Implementation cannot proceed faithfully without replacing or inventing a consequential decision, or the design contradicts a verified constraint, cannot satisfy the binding scope, or is internally incoherent. It must be corrected before acceptance.
- **Concern:** The issue creates material ambiguity, unnecessary complexity, weak rationale, incomplete consequential behavior, reduced testability, or an unmitigated risk. It should be corrected or resolved through an evidence-backed response.
- **Optional:** A worthwhile local improvement that does not affect whether implementation planning can safely proceed.

Report a load-bearing fact that the artifact leaves unverified, or defers to implementation for confirmation, under **Missing Program Decisions** whenever a prototype or experiment could settle it now. State "None." under a section with no findings. Consolidate findings with the same root cause. Give every Blocker and Concern concrete evidence and a clear correction target. If the target is a predecessor artifact, identify it. Optional findings may coexist with closure; Blockers and Concerns may not. Keep findings within the binding scope above. A departure from an initial suggestion recorded in the story alone is not a defect; assess consistency with the completed architecture separately.

Keep the review at the program-design boundary. Exact changed contracts, load-bearing module homes and symbols, representations and invariants, detailed state and failure mechanics, consequential algorithms, compatibility mechanics, and verification seams are valid program-design concerns. Do not demand exhaustive file-change inventories, implementation phases or task ordering, construction strategy, temporary breakage, debt repayment, verification commands or phase assignments, complete function bodies, incidental private helpers, or line-by-line code.

Review the program design from first principles and inspect the current architecture and current-state analysis wherever the design depends on them. Assess the current artifact set rather than attempting to reconstruct changes between review rounds or separately auditing predecessor artifacts beyond what the program design requires.`;
function initialWriterPrompt(input) {
  return withPromptFooter(`Design the program for the supplied story and write the complete artifact at the requested path.

Repository: ${input.repositoryPath}
Story: ${input.story}
Current-state analysis: ${input.currentStatePath}
Architecture: ${input.architecturePath}
Program-design artifact path: ${input.artifactPath}

${DESIGN_SCOPE}

Work unattended. Preserve the story, use the predecessor artifacts and repository as evidence, and converge on one simple, maintainable program design with enough precision to implement the binding scope. Finish with the artifact ready for an independent review, making any unresolved user decision explicit. ${WRITER_INPUT_POLICY} ${WRITER_VERIFICATION_POLICY} If program design exposes a substantive flaw in the current-state analysis or architecture, update the affected predecessor artifact and keep the artifact set coherent.`);
}
function reviewToWriterPrompt(review) {
  return withPromptFooter(`Here is the review of the program design:

${review}

${DESIGN_SCOPE}

Evaluate every finding against the story's binding scope, current-state analysis, and repository evidence, building on the completed architecture. Update the program-design artifact wherever the review improves its correctness, simplicity, coherence, or decision quality within that scope. Correct a predecessor artifact only when resolving a substantive flaw. Push back with concrete evidence and tradeoff reasoning when a finding is incorrect, expands the binding scope, treats a suggestion as a requirement, or would make the design worse. Finish with the current artifact set ready for another independent review. ${WRITER_INPUT_POLICY} ${WRITER_VERIFICATION_POLICY}`);
}
function retryWriterPrompt() {
  return withPromptFooter(
    `Resume the program-design work from the current conversation, worktree, and artifacts. Reassess the original request against their current state, including whether any commands or delegated work from the previous turn are still running or have now completed. Preserve completed work, finish the requested writing or revision, verify the artifact, and provide a completed response for review. ${WRITER_INPUT_POLICY}`
  );
}
function initialReviewerPrompt(input) {
  return withPromptFooter(`Independently review the program design from first principles.

Repository: ${input.repositoryPath}
Story: ${input.story}
Current-state analysis: ${input.currentStatePath}
Architecture: ${input.architecturePath}
Program-design artifact path: ${input.artifactPath}

Inspect the repository and current artifacts directly. Give concrete, actionable findings with retrievable evidence. Focus on whether this is the simplest exact, coherent program design that fulfills the binding scope and gives implementation planning a stable design to organize within the completed architecture. ${REVIEWER_VERIFICATION_POLICY}

${PROGRAM_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`);
}
function writerToReviewerPrompt(writerResponse) {
  return withPromptFooter(`Here is the program-design writer's response to your review:

${writerResponse}

Re-review the current program design from first principles. Reread the current artifacts, verify claimed corrections directly, adjudicate pushback on its merits, inspect the architecture and current-state analysis wherever the program design depends on them, and review the full design for remaining or newly introduced issues. Do not preserve a finding when the writer's evidence resolves it, and do not silently drop an unresolved finding. ${REVIEWER_VERIFICATION_POLICY}

${PROGRAM_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`);
}
function restateReviewPrompt() {
  return withPromptFooter(`${REVIEWER_RESTATEMENT_INSTRUCTIONS}

${PROGRAM_REVIEW_CONTRACT}

${REVIEWER_ESCALATION_AND_CLOSURE}`);
}
function withPromptFooter(body) {
  return `${body}

${PROMPT_FOOTER}`;
}

// src/judgments.ts
function latestAssistantTurnText(history) {
  let finalAssistantIndex = -1;
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const message = history[index];
    if (message?.role === "assistant" && completeMessageText(message)) {
      finalAssistantIndex = index;
      break;
    }
  }
  if (finalAssistantIndex < 0) return null;
  let precedingUserIndex = -1;
  for (let index = finalAssistantIndex - 1; index >= 0; index -= 1) {
    if (history[index]?.role === "user") {
      precedingUserIndex = index;
      break;
    }
  }
  const turn = history.slice(precedingUserIndex + 1, finalAssistantIndex + 1).filter((message) => message.role === "assistant").map(completeMessageText).filter((text) => text.length > 0).join("\n\n").trim();
  return turn.length > 0 ? turn : null;
}
function writerRoutingPrompt(input) {
  return withPromptFooter(`You are an unattended routing judgment for a program-design writer.

Program-design artifact path: ${input.artifactPath}

Nonempty artifact file exists: ${input.artifactExists}

Writer response:
${input.writerResponse}

${WRITER_ROUTING_INSTRUCTIONS}`);
}
function reviewerRoutingPrompt(input) {
  return withPromptFooter(`You are an unattended routing judgment for a program-design reviewer.

Reviewer response:
${input.review}

${REVIEWER_ROUTING_INSTRUCTIONS}`);
}
function completeMessageText(message) {
  return message.parts.filter((part) => part.type === "text" && part.state !== "streaming").map((part) => part.text).join("\n").trim();
}

// src/graph.ts
var DesignProgramGraph = createReviewedArtifactGraph({
  key: "DesignProgram",
  title: "Design program",
  skill: "design-program",
  roles: { writer: "Program-design writer", reviewer: "Program-design reviewer" },
  roundLabel: "program-design review round",
  profiles: { writer, reviewer, writerJudgment, reviewerJudgment },
  // A harness error resends the previous message once before asking the user.
  resubmitOnHarnessError: 1,
  phases: {
    writing: "Designing program",
    checkingWriter: "Checking program-design writer progress",
    reviewing: "Reviewing program design",
    routingReview: "Routing program-design review",
    revising: "Revising program design",
    rereviewing: "Re-reviewing program design",
    restating: "Restating program design review with your decision",
    recoveringWriter: "Recovering program-design writer",
    complete: "Program design complete",
    failed: "Design program failed"
  },
  prompts: {
    initialWriter: initialWriterPrompt,
    reviewToWriter: reviewToWriterPrompt,
    retryWriter: retryWriterPrompt,
    initialReviewer: initialReviewerPrompt,
    writerToReviewer: writerToReviewerPrompt,
    restateReview: restateReviewPrompt,
    writerRouting: writerRoutingPrompt,
    reviewerRouting: reviewerRoutingPrompt
  },
  parse: { writerRoute: parseWriterRoute, reviewerRoute: parseReviewerRoute },
  latestAssistantTurnText
});

// src/index.ts
var index_default = h({
  command: () => ({
    title: "Design Program",
    description: "Create and independently review a story-scoped program design.",
    hidden: true,
    inputs: [
      {
        kind: "text",
        key: "story",
        label: "Story or story URL",
        placeholder: "https://github.com/owner/repository/issues/123"
      },
      {
        kind: "text",
        key: "currentStatePath",
        label: "Current-state analysis path",
        placeholder: "scratch/current-state/issue-123.md"
      },
      {
        kind: "text",
        key: "architecturePath",
        label: "Architecture path",
        placeholder: "scratch/architecture/issue-123.md"
      },
      {
        kind: "text",
        key: "artifactPath",
        label: "Program-design artifact path",
        placeholder: "scratch/program-design/issue-123.md"
      }
    ]
  }),
  parse: (_origin, inputs) => ({
    story: parseText(inputs.story, "story"),
    currentStatePath: parseText(inputs.currentStatePath, "currentStatePath"),
    architecturePath: parseText(inputs.architecturePath, "architecturePath"),
    artifactPath: parseText(inputs.artifactPath, "artifactPath")
  }),
  graph: DesignProgramGraph
});
function parseText(value, key) {
  if (typeof value === "string" && value.trim().length > 0) return value;
  throw new Error(`${key} must be non-empty text.`);
}
export {
  index_default as default
};
