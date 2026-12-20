import type {
  BellmanFordTelemetry,
  Course,
  CourseMetrics,
  CourseStatus,
  CycleDetectionResult,
  EdgeMutation,
  SlackTier,
  TopoDpTelemetry,
  WeightConfig,
} from '../types/curriculum';

export interface DirectedEdge {
  from: string; // prerequisite
  to: string;   // dependent
}

export function applyEdgeMutations(courses: Course[], mutations: EdgeMutation[]): Course[] {
  if (mutations.length === 0) return courses;
  const codeSet = new Set(courses.map((c) => c.code));
  return courses.map((course) => {
    const added = mutations
      .filter((m) => m.to === course.code && codeSet.has(m.from))
      .map((m) => m.from);
    if (added.length === 0) return course;
    const uniquePrereqs = Array.from(new Set([...course.prerequisites, ...added]));
    return { ...course, prerequisites: uniquePrereqs };
  });
}

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

/**
 * Reconstructs a concrete directed cycle using 3-color DFS so the user sees
 * the exact circular dependency chain (e.g. SIS206 -> SIS210 -> SIS214 -> SIS206).
 */
export function findDirectedCycleDfs(
  vertices: string[],
  adj: Map<string, string[]>,
): string[] {
  const color = new Map<string, 0 | 1 | 2>(); // 0 = white, 1 = gray, 2 = black
  const parent = new Map<string, string | null>();
  for (const v of vertices) {
    color.set(v, 0);
    parent.set(v, null);
  }

  for (const start of vertices) {
    if (color.get(start) !== 0) continue;

    // Iterative DFS with explicit state to avoid call-stack limits
    const stack: Array<{ node: string; idx: number }> = [{ node: start, idx: 0 }];
    color.set(start, 1);

    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const neighbors = adj.get(top.node) ?? [];

      if (top.idx < neighbors.length) {
        const next = neighbors[top.idx];
        top.idx += 1;

        if (color.get(next) === 1) {
          // Back-edge found: reconstruct cycle next -> ... -> top.node -> next
          const chain: string[] = [next];
          let curr: string | null = top.node;
          while (curr !== null && curr !== next) {
            chain.push(curr);
            curr = parent.get(curr) ?? null;
          }
          chain.push(next);
          chain.reverse();
          return chain;
        }

        if (color.get(next) === 0) {
          color.set(next, 1);
          parent.set(next, top.node);
          stack.push({ node: next, idx: 0 });
        }
      } else {
        color.set(top.node, 2);
        stack.pop();
      }
    }
  }

  return [];
}

/**
 * Runs Bellman-Ford with edge weight -1 and a virtual super-node connected
 * to every vertex with weight 0 (equivalently initializing all distances to 0).
 * Detects negative cycles even in disconnected components.
 */
export function runBellmanFordNegativeOne(
  vertices: string[],
  edges: DirectedEdge[],
): {
  hasNegativeCycle: boolean;
  distances: Map<string, number>;
  relaxations: number;
  passes: number;
  timeMs: number;
} {
  const t0 = nowMs();
  const dist = new Map<string, number>();
  for (const v of vertices) {
    dist.set(v, 0);
  }

  const n = vertices.length;
  let relaxations = 0;
  let passes = 0;
  let updatedInLastPass = false;

  // Standard Bellman-Ford: up to (V - 1) relaxation passes
  for (let i = 0; i < Math.max(0, n - 1); i++) {
    passes += 1;
    let changed = false;
    for (let e = 0; e < edges.length; e++) {
      const { from, to } = edges[e];
      relaxations += 1;
      const cand = (dist.get(from) ?? 0) - 1;
      if (cand < (dist.get(to) ?? 0)) {
        dist.set(to, cand);
        changed = true;
      }
    }
    if (!changed) {
      break;
    }
    if (i === n - 2) {
      updatedInLastPass = changed;
    }
  }

  // V-th pass: check for negative-weight cycle (also catches self-loops when n >= 1)
  let hasNegativeCycle = false;
  if (n > 0 && edges.length > 0 && (updatedInLastPass || n === 1 || edges.some((e) => e.from === e.to))) {
    passes += 1;
    for (let e = 0; e < edges.length; e++) {
      const { from, to } = edges[e];
      relaxations += 1;
      const cand = (dist.get(from) ?? 0) - 1;
      if (cand < (dist.get(to) ?? 0)) {
        hasNegativeCycle = true;
        break;
      }
    }
  }

  const timeMs = Math.max(0.001, nowMs() - t0);
  return {
    hasNegativeCycle,
    distances: dist,
    relaxations,
    passes,
    timeMs,
  };
}

/**
 * Runs Kahn's Topological Sort + Dynamic Programming in O(V + E)
 * to independently validate Bellman-Ford's earliest starts, remaining lengths,
 * slacks, and cycle detection.
 */
export function runTopologicalSortDp(
  vertices: string[],
  edges: DirectedEdge[],
): {
  hasCycle: boolean;
  topoOrder: string[];
  es: Map<string, number>;
  remainingLength: Map<string, number>;
  theoreticalSemesters: number;
  operations: number;
  visitedNodes: number;
  timeMs: number;
} {
  const t0 = nowMs();
  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const v of vertices) {
    adj.set(v, []);
    inDegree.set(v, 0);
  }

  let operations = vertices.length;
  for (const { from, to } of edges) {
    adj.get(from)?.push(to);
    inDegree.set(to, (inDegree.get(to) ?? 0) + 1);
    operations += 1;
  }

  const queue: string[] = [];
  for (const v of vertices) {
    operations += 1;
    if ((inDegree.get(v) ?? 0) === 0) {
      queue.push(v);
    }
  }

  const topoOrder: string[] = [];
  const es = new Map<string, number>();
  for (const v of vertices) es.set(v, 0);

  let qHead = 0;
  while (qHead < queue.length) {
    const u = queue[qHead++];
    topoOrder.push(u);
    const uEs = es.get(u) ?? 0;
    const neighbors = adj.get(u) ?? [];

    for (let i = 0; i < neighbors.length; i++) {
      const v = neighbors[i];
      operations += 1;
      if (uEs + 1 > (es.get(v) ?? 0)) {
        es.set(v, uEs + 1);
      }
      const nextDeg = (inDegree.get(v) ?? 1) - 1;
      inDegree.set(v, nextDeg);
      if (nextDeg === 0) {
        queue.push(v);
      }
    }
  }

  if (topoOrder.length < vertices.length) {
    const timeMs = Math.max(0.001, nowMs() - t0);
    return {
      hasCycle: true,
      topoOrder,
      es,
      remainingLength: new Map(),
      theoreticalSemesters: 0,
      operations,
      visitedNodes: topoOrder.length,
      timeMs,
    };
  }

  // Backward DP pass for L(c) = longest chain starting at c (inclusive)
  const remainingLength = new Map<string, number>();
  for (let i = topoOrder.length - 1; i >= 0; i--) {
    const u = topoOrder[i];
    let best = 1;
    const neighbors = adj.get(u) ?? [];
    for (let j = 0; j < neighbors.length; j++) {
      operations += 1;
      const v = neighbors[j];
      const cand = 1 + (remainingLength.get(v) ?? 1);
      if (cand > best) best = cand;
    }
    remainingLength.set(u, best);
  }

  let theoreticalSemesters = 0;
  for (const v of vertices) {
    const end = (es.get(v) ?? 0) + 1;
    if (end > theoreticalSemesters) theoreticalSemesters = end;
  }

  const timeMs = Math.max(0.001, nowMs() - t0);
  return {
    hasCycle: false,
    topoOrder,
    es,
    remainingLength,
    theoreticalSemesters,
    operations,
    visitedNodes: topoOrder.length,
    timeMs,
  };
}

/**
 * Checks full curriculum integrity (all courses, regardless of approved status)
 * using both Bellman-Ford (-1) and Kahn/DFS so any circular prerequisite error
 * is caught immediately.
 */
export function verifyCurriculumIntegrity(courses: Course[]): CycleDetectionResult {
  const vertices = courses.map((c) => c.code);
  const codeSet = new Set(vertices);
  const edges: DirectedEdge[] = [];
  const adj = new Map<string, string[]>();
  for (const v of vertices) adj.set(v, []);

  for (const course of courses) {
    for (const prereq of course.prerequisites) {
      if (codeSet.has(prereq)) {
        edges.push({ from: prereq, to: course.code });
        adj.get(prereq)?.push(course.code);
      }
    }
  }

  const bf = runBellmanFordNegativeOne(vertices, edges);
  const topo = runTopologicalSortDp(vertices, edges);
  const hasCycle = bf.hasNegativeCycle || topo.hasCycle;
  const cyclePath = hasCycle ? findDirectedCycleDfs(vertices, adj) : [];

  return {
    hasCycle,
    cyclePath,
    detectedByBellmanFord: bf.hasNegativeCycle,
    detectedByTopoDfs: topo.hasCycle,
  };
}

export interface CpmComputationOutput {
  valid: boolean;
  cycleDetection: CycleDetectionResult;
  courseMetrics: Record<string, CourseMetrics>;
  criticalPath: string[];
  theoreticalSemesters: number;
  bellmanFordTelemetry: BellmanFordTelemetry;
  topoDpTelemetry: TopoDpTelemetry;
}

/**
 * Computes full CPM metrics (ES, LS, slack h(c), remainingLength L(c),
 * directDependents D(c), weighted score P(c)) via two-pass Bellman-Ford (-1)
 * and cross-validates against Kahn Topological Sort + DP.
 */
export function computeCpmGraph(
  courses: Course[],
  statuses: Record<string, CourseStatus>,
  weights: WeightConfig,
): CpmComputationOutput {
  const integrity = verifyCurriculumIntegrity(courses);
  const courseMap = new Map<string, Course>(courses.map((c) => [c.code, c]));

  const remainingCourses = courses.filter((c) => statuses[c.code] !== 'approved');
  const remVertices = remainingCourses.map((c) => c.code);
  const remSet = new Set(remVertices);

  const forwardEdges: DirectedEdge[] = [];
  const reversedEdges: DirectedEdge[] = [];
  const remAdj = new Map<string, string[]>();
  for (const v of remVertices) remAdj.set(v, []);

  for (const course of remainingCourses) {
    for (const prereq of course.prerequisites) {
      if (remSet.has(prereq)) {
        forwardEdges.push({ from: prereq, to: course.code });
        reversedEdges.push({ from: course.code, to: prereq });
        remAdj.get(prereq)?.push(course.code);
      }
    }
  }

  if (integrity.hasCycle) {
    const bfFull = runBellmanFordNegativeOne(
      courses.map((c) => c.code),
      courses.flatMap((c) =>
        c.prerequisites
          .filter((p) => courseMap.has(p))
          .map((p) => ({ from: p, to: c.code })),
      ),
    );
    const topoFull = runTopologicalSortDp(
      courses.map((c) => c.code),
      courses.flatMap((c) =>
        c.prerequisites
          .filter((p) => courseMap.has(p))
          .map((p) => ({ from: p, to: c.code })),
      ),
    );

    return {
      valid: false,
      cycleDetection: integrity,
      courseMetrics: {},
      criticalPath: [],
      theoreticalSemesters: 0,
      bellmanFordTelemetry: {
        timeMs: bfFull.timeMs,
        relaxations: bfFull.relaxations,
        passes: bfFull.passes,
        theoreticalSemesters: 0,
        vertices: courses.length,
        edges: courses.reduce((sum, c) => sum + c.prerequisites.length, 0),
      },
      topoDpTelemetry: {
        timeMs: topoFull.timeMs,
        operations: topoFull.operations,
        visitedNodes: topoFull.visitedNodes,
        theoreticalSemesters: 0,
        exactMatchWithBellmanFord: integrity.detectedByBellmanFord === integrity.detectedByTopoDfs,
      },
    };
  }

  // Pass 1: Forward Bellman-Ford (-1) for ES
  const bfForward = runBellmanFordNegativeOne(remVertices, forwardEdges);
  // Pass 2: Reversed Bellman-Ford (-1) for L(c) and LS(c)
  const bfBackward = runBellmanFordNegativeOne(remVertices, reversedEdges);

  let theoreticalSemesters = 0;
  const esMap = new Map<string, number>();
  const lMap = new Map<string, number>();

  for (const v of remVertices) {
    const es = -(bfForward.distances.get(v) ?? 0);
    const l = -(bfBackward.distances.get(v) ?? 0) + 1;
    esMap.set(v, es);
    lMap.set(v, l);
    if (es + 1 > theoreticalSemesters) {
      theoreticalSemesters = es + 1;
    }
  }

  // Independent validation via Topological Sort + DP in O(V + E)
  const topoResult = runTopologicalSortDp(remVertices, forwardEdges);

  let exactMatch = topoResult.theoreticalSemesters === theoreticalSemesters;
  if (exactMatch) {
    for (const v of remVertices) {
      const bfEs = esMap.get(v) ?? 0;
      const bfL = lMap.get(v) ?? 1;
      const topoEs = topoResult.es.get(v) ?? 0;
      const topoL = topoResult.remainingLength.get(v) ?? 1;
      if (bfEs !== topoEs || bfL !== topoL) {
        exactMatch = false;
        break;
      }
    }
  }

  // Build full per-course metrics
  const courseMetrics: Record<string, CourseMetrics> = {};
  for (const course of courses) {
    const status = statuses[course.code] ?? 'pending';
    const unmetPrerequisites = course.prerequisites.filter(
      (p) => courseMap.has(p) && statuses[p] !== 'approved',
    );
    const isEnabled = status !== 'approved' && unmetPrerequisites.length === 0;

    if (status === 'approved') {
      courseMetrics[course.code] = {
        code: course.code,
        es: 0,
        ls: 0,
        slack: 0,
        remainingLength: 0,
        directDependents: 0,
        isCritical: false,
        isEnabled: false,
        unmetPrerequisites: [],
        tier: 'approved',
        score: 0,
        scoreBreakdown: { lengthTerm: 0, slackTerm: 0, dependentsTerm: 0 },
        density: 0,
      };
      continue;
    }

    const es = esMap.get(course.code) ?? 0;
    const remainingLength = lMap.get(course.code) ?? 1;
    const ls = Math.max(0, theoreticalSemesters - remainingLength);
    const slack = Math.max(0, ls - es);
    const directDependents = (remAdj.get(course.code) ?? []).length;
    const isCritical = slack === 0;
    const tier: SlackTier = slack === 0 ? 'critical' : slack === 1 ? 'warning' : 'safe';

    const lengthTerm = weights.w1 * remainingLength;
    const slackTerm = weights.w2 * (1 / (slack + 1));
    const dependentsTerm = weights.w3 * directDependents;
    const score = lengthTerm + slackTerm + dependentsTerm;
    const density = course.credits > 0 ? score / course.credits : score;

    courseMetrics[course.code] = {
      code: course.code,
      es,
      ls,
      slack,
      remainingLength,
      directDependents,
      isCritical,
      isEnabled,
      unmetPrerequisites,
      tier,
      score,
      scoreBreakdown: { lengthTerm, slackTerm, dependentsTerm },
      density,
    };
  }

  // Reconstruct canonical critical path (slack === 0, ES = 0 .. theoreticalSemesters - 1)
  const criticalPath: string[] = [];
  if (theoreticalSemesters > 0) {
    const startCandidates = remVertices
      .filter((v) => (courseMetrics[v]?.slack ?? 1) === 0 && (courseMetrics[v]?.es ?? 1) === 0)
      .sort((a, b) => {
        const lenDiff = (courseMetrics[b]?.remainingLength ?? 0) - (courseMetrics[a]?.remainingLength ?? 0);
        if (lenDiff !== 0) return lenDiff;
        const depDiff = (courseMetrics[b]?.directDependents ?? 0) - (courseMetrics[a]?.directDependents ?? 0);
        if (depDiff !== 0) return depDiff;
        return a.localeCompare(b);
      });

    if (startCandidates.length > 0) {
      let current = startCandidates[0];
      criticalPath.push(current);
      while (criticalPath.length < theoreticalSemesters) {
        const currMetric = courseMetrics[current];
        const nextCandidates = (remAdj.get(current) ?? [])
          .filter(
            (n) =>
              courseMetrics[n]?.slack === 0 &&
              courseMetrics[n]?.es === currMetric.es + 1 &&
              courseMetrics[n]?.remainingLength === currMetric.remainingLength - 1,
          )
          .sort((a, b) => {
            const depDiff = (courseMetrics[b]?.directDependents ?? 0) - (courseMetrics[a]?.directDependents ?? 0);
            if (depDiff !== 0) return depDiff;
            return a.localeCompare(b);
          });
        if (nextCandidates.length === 0) break;
        current = nextCandidates[0];
        criticalPath.push(current);
      }
    }
  }

  return {
    valid: true,
    cycleDetection: integrity,
    courseMetrics,
    criticalPath,
    theoreticalSemesters,
    bellmanFordTelemetry: {
      timeMs: bfForward.timeMs + bfBackward.timeMs,
      relaxations: bfForward.relaxations + bfBackward.relaxations,
      passes: bfForward.passes + bfBackward.passes,
      theoreticalSemesters,
      vertices: remVertices.length,
      edges: forwardEdges.length,
    },
    topoDpTelemetry: {
      timeMs: topoResult.timeMs,
      operations: topoResult.operations,
      visitedNodes: topoResult.visitedNodes,
      theoreticalSemesters: topoResult.theoreticalSemesters,
      exactMatchWithBellmanFord: exactMatch,
    },
  };
}
