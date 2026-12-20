import type {
  BacktrackingTelemetry,
  Course,
  CourseMetrics,
  CourseStatus,
  GraphAnalysisResult,
  PlannerConfig,
  RealisticSemesterPlan,
  RecommendationResult,
  RecommendedCourseItem,
  WhatIfSimulation,
} from '../types/curriculum';
import { computeCpmGraph } from './graphAlgorithms';

const BRUTE_FORCE_LIVE_LIMIT = 18;
const SCORE_EPSILON = 1e-9;

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

/**
 * Computes fractional knapsack upper bound on density-sorted items
 * starting at index `idx` with `remCredits` available.
 */
function fractionalUpperBound(
  items: RecommendedCourseItem[],
  idx: number,
  remCredits: number,
  currentScore: number,
): number {
  let bound = currentScore;
  let cap = remCredits;
  for (let i = idx; i < items.length && cap > 0; i++) {
    const cr = items[i].course.credits;
    const sc = items[i].metrics.score;
    if (cr <= cap) {
      bound += sc;
      cap -= cr;
    } else {
      bound += (sc / cr) * cap;
      cap = 0;
    }
  }
  return bound;
}

/**
 * Recommends optimal next-semester enrollment under `maxCredits` using
 * Branch-and-Bound Backtracking on density-sorted enabled courses, and
 * benchmarks it against Brute Force to measure node pruning empirically.
 */
export function recommendEnrollment(
  courses: Course[],
  courseMetrics: Record<string, CourseMetrics>,
  maxCredits: number,
  measureBruteForce = true,
): RecommendationResult {
  const enabledCandidates: RecommendedCourseItem[] = courses
    .filter((c) => courseMetrics[c.code]?.isEnabled)
    .map((course) => ({ course, metrics: courseMetrics[course.code] }))
    .sort((a, b) => {
      const densDiff = b.metrics.density - a.metrics.density;
      if (Math.abs(densDiff) > SCORE_EPSILON) return densDiff;
      const scoreDiff = b.metrics.score - a.metrics.score;
      if (Math.abs(scoreDiff) > SCORE_EPSILON) return scoreDiff;
      return a.course.code.localeCompare(b.course.code);
    });

  const n = enabledCandidates.length;
  const t0 = nowMs();

  let bestScore = -1;
  let bestCredits = 0;
  let bestMask: boolean[] = new Array(n).fill(false);

  let visitedNodes = 0;
  let prunedByCredits = 0;
  let prunedByBound = 0;

  const currentSelection: boolean[] = new Array(n).fill(false);

  function backtrack(idx: number, usedCredits: number, currentScore: number): void {
    visitedNodes += 1;

    if (
      currentScore > bestScore + SCORE_EPSILON ||
      (Math.abs(currentScore - bestScore) <= SCORE_EPSILON && usedCredits > bestCredits)
    ) {
      bestScore = currentScore;
      bestCredits = usedCredits;
      bestMask = currentSelection.slice();
    }

    if (idx === n) return;

    const remCredits = maxCredits - usedCredits;
    const upperBound = fractionalUpperBound(enabledCandidates, idx, remCredits, currentScore);
    if (upperBound < bestScore - SCORE_EPSILON) {
      prunedByBound += 1;
      return;
    }

    const item = enabledCandidates[idx];

    // Branch 1: Include item if it fits credit cap
    if (usedCredits + item.course.credits <= maxCredits) {
      currentSelection[idx] = true;
      backtrack(idx + 1, usedCredits + item.course.credits, currentScore + item.metrics.score);
      currentSelection[idx] = false;
    } else {
      prunedByCredits += 1;
    }

    // Branch 2: Exclude item (only if remaining bound can still beat/match best)
    const excludeBound = fractionalUpperBound(enabledCandidates, idx + 1, remCredits, currentScore);
    if (excludeBound >= bestScore - SCORE_EPSILON) {
      backtrack(idx + 1, usedCredits, currentScore);
    } else {
      prunedByBound += 1;
    }
  }

  if (n > 0) {
    backtrack(0, 0, 0);
  } else {
    bestScore = 0;
  }

  const btTimeMs = Math.max(0.001, nowMs() - t0);
  const selectedCourses = enabledCandidates.filter((_, i) => bestMask[i]);

  // Empirical Brute Force benchmark (live when n <= 18, exact theoretical tree size 2^(n+1)-1 otherwise)
  let bruteForceEvaluated = false;
  let bruteForceTimeMs: number | null = null;
  let bruteForceNodes = n > 0 ? Math.pow(2, n + 1) - 1 : 1;
  let exactMatchWithBruteForce: boolean | null = null;

  if (measureBruteForce && n > 0 && n <= BRUTE_FORCE_LIVE_LIMIT) {
    bruteForceEvaluated = true;
    const bfT0 = nowMs();
    let bfNodes = 0;
    let bfBestScore = -1;

    function bruteForce(idx: number, usedCredits: number, currentScore: number): void {
      bfNodes += 1;
      if (idx === n) {
        if (usedCredits <= maxCredits && currentScore > bfBestScore + SCORE_EPSILON) {
          bfBestScore = currentScore;
        }
        return;
      }
      const item = enabledCandidates[idx];
      bruteForce(idx + 1, usedCredits + item.course.credits, currentScore + item.metrics.score);
      bruteForce(idx + 1, usedCredits, currentScore);
    }

    bruteForce(0, 0, 0);
    bruteForceTimeMs = Math.max(0.001, nowMs() - bfT0);
    bruteForceNodes = bfNodes;
    exactMatchWithBruteForce = Math.abs(bfBestScore - Math.max(0, bestScore)) < 1e-6;
  } else if (measureBruteForce && n === 0) {
    bruteForceEvaluated = true;
    bruteForceTimeMs = 0.001;
    bruteForceNodes = 1;
    exactMatchWithBruteForce = true;
  }

  const totalPruned = prunedByCredits + prunedByBound;
  const reductionPercent =
    bruteForceNodes > 0
      ? Math.max(0, Math.min(99.99, ((bruteForceNodes - visitedNodes) / bruteForceNodes) * 100))
      : 0;

  const telemetry: BacktrackingTelemetry = {
    timeMs: btTimeMs,
    enabledCoursesCount: n,
    visitedNodes,
    prunedByCredits,
    prunedByBound,
    totalPruned,
    bruteForceEvaluated,
    bruteForceTimeMs,
    bruteForceNodes,
    reductionPercent,
    exactMatchWithBruteForce,
  };

  return {
    selectedCourses,
    totalCredits: bestCredits,
    totalScore: Math.max(0, bestScore),
    remainingCreditsCapacity: Math.max(0, maxCredits - bestCredits),
    enabledCandidates,
    telemetry,
  };
}

/**
 * Simulates semester-by-semester realistic graduation respecting prerequisites
 * and the credit limit (e.g. 22 credits/cycle) until all remaining courses pass.
 */
export function simulateRealisticGraduation(
  courses: Course[],
  initialStatuses: Record<string, CourseStatus>,
  config: PlannerConfig,
  options?: {
    forceFailOnceCode?: string;
    forceIncludeFirstSemesterCode?: string;
  },
): RealisticSemesterPlan[] {
  const simStatuses: Record<string, CourseStatus> = { ...initialStatuses };
  const roadmap: RealisticSemesterPlan[] = [];
  let failedOncePending = options?.forceFailOnceCode ?? null;
  let forceIncludeFirst = options?.forceIncludeFirstSemesterCode ?? null;
  const maxIterations = Math.max(20, courses.length + 2);

  for (let sem = 1; sem <= maxIterations; sem++) {
    const remainingCount = courses.filter((c) => simStatuses[c.code] !== 'approved').length;
    if (remainingCount === 0) break;

    const cpm = computeCpmGraph(courses, simStatuses, config.weights);
    if (!cpm.valid) break;

    let selected: Course[] = [];

    // If testing a specific course in Semester 1 and it's enabled, ensure it's in the load
    if (sem === 1 && forceIncludeFirst && cpm.courseMetrics[forceIncludeFirst]?.isEnabled) {
      const forcedCourse = courses.find((c) => c.code === forceIncludeFirst);
      if (forcedCourse && forcedCourse.credits <= config.maxCredits) {
        const restCourses = courses.filter((c) => c.code !== forceIncludeFirst);
        const restRec = recommendEnrollment(
          restCourses,
          cpm.courseMetrics,
          config.maxCredits - forcedCourse.credits,
          false,
        );
        selected = [forcedCourse, ...restRec.selectedCourses.map((x) => x.course)];
      }
      forceIncludeFirst = null;
    }

    if (selected.length === 0) {
      const rec = recommendEnrollment(courses, cpm.courseMetrics, config.maxCredits, false);
      selected = rec.selectedCourses.map((x) => x.course);
    }

    // Edge case: a single enabled course exceeds maxCredits (user lowered cap below course credits)
    if (selected.length === 0) {
      const fallback = courses
        .filter((c) => cpm.courseMetrics[c.code]?.isEnabled)
        .sort((a, b) => a.credits - b.credits)[0];
      if (!fallback) break;
      selected = [fallback];
    }

    const totalCredits = selected.reduce((sum, c) => sum + c.credits, 0);
    const criticalCount = selected.filter((c) => cpm.courseMetrics[c.code]?.isCritical).length;

    roadmap.push({
      semesterIndex: sem,
      courses: selected,
      totalCredits,
      criticalCount,
    });

    for (const course of selected) {
      if (failedOncePending && course.code === failedOncePending) {
        // Student takes the course this semester but fails it once
        simStatuses[course.code] = 'failed';
        failedOncePending = null;
      } else {
        simStatuses[course.code] = 'approved';
      }
    }
  }

  return roadmap;
}

/**
 * Full end-to-end analysis powering the curriculum map, recommender,
 * realistic roadmap, and live algorithmic inspector.
 */
export function analyzeCurriculum(
  courses: Course[],
  statuses: Record<string, CourseStatus>,
  config: PlannerConfig,
): GraphAnalysisResult {
  const cpm = computeCpmGraph(courses, statuses, config.weights);

  const totalCourses = courses.length;
  const approvedCourses = courses.filter((c) => statuses[c.code] === 'approved').length;
  const failedCourses = courses.filter((c) => statuses[c.code] === 'failed').length;
  const pendingCourses = totalCourses - approvedCourses - failedCourses;
  const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0);
  const approvedCredits = courses
    .filter((c) => statuses[c.code] === 'approved')
    .reduce((sum, c) => sum + c.credits, 0);
  const remainingCredits = totalCredits - approvedCredits;

  if (!cpm.valid) {
    return {
      valid: false,
      cycleDetection: cpm.cycleDetection,
      courseMetrics: {},
      criticalPath: [],
      theoreticalSemesters: 0,
      realisticSemesters: 0,
      realisticRoadmap: [],
      recommendation: {
        selectedCourses: [],
        totalCredits: 0,
        totalScore: 0,
        remainingCreditsCapacity: config.maxCredits,
        enabledCandidates: [],
        telemetry: {
          timeMs: 0,
          enabledCoursesCount: 0,
          visitedNodes: 0,
          prunedByCredits: 0,
          prunedByBound: 0,
          totalPruned: 0,
          bruteForceEvaluated: false,
          bruteForceTimeMs: null,
          bruteForceNodes: 0,
          reductionPercent: 0,
          exactMatchWithBruteForce: null,
        },
      },
      telemetry: {
        bellmanFord: cpm.bellmanFordTelemetry,
        topoDp: cpm.topoDpTelemetry,
        backtracking: {
          timeMs: 0,
          enabledCoursesCount: 0,
          visitedNodes: 0,
          prunedByCredits: 0,
          prunedByBound: 0,
          totalPruned: 0,
          bruteForceEvaluated: false,
          bruteForceTimeMs: null,
          bruteForceNodes: 0,
          reductionPercent: 0,
          exactMatchWithBruteForce: null,
        },
      },
      summary: {
        totalCourses,
        approvedCourses,
        failedCourses,
        pendingCourses,
        totalCredits,
        approvedCredits,
        remainingCredits,
        criticalCount: 0,
        warningCount: 0,
        safeCount: 0,
        enabledCount: 0,
      },
    };
  }

  const recommendation = recommendEnrollment(courses, cpm.courseMetrics, config.maxCredits, true);
  const realisticRoadmap = simulateRealisticGraduation(courses, statuses, config);

  let criticalCount = 0;
  let warningCount = 0;
  let safeCount = 0;
  let enabledCount = 0;

  for (const c of courses) {
    const m = cpm.courseMetrics[c.code];
    if (!m || m.tier === 'approved') continue;
    if (m.tier === 'critical') criticalCount += 1;
    else if (m.tier === 'warning') warningCount += 1;
    else safeCount += 1;
    if (m.isEnabled) enabledCount += 1;
  }

  return {
    valid: true,
    cycleDetection: cpm.cycleDetection,
    courseMetrics: cpm.courseMetrics,
    criticalPath: cpm.criticalPath,
    theoreticalSemesters: cpm.theoreticalSemesters,
    realisticSemesters: realisticRoadmap.length,
    realisticRoadmap,
    recommendation,
    telemetry: {
      bellmanFord: cpm.bellmanFordTelemetry,
      topoDp: cpm.topoDpTelemetry,
      backtracking: recommendation.telemetry,
    },
    summary: {
      totalCourses,
      approvedCourses,
      failedCourses,
      pendingCourses,
      totalCredits,
      approvedCredits,
      remainingCredits,
      criticalCount,
      warningCount,
      safeCount,
      enabledCount,
    },
  };
}

/**
 * Simulates "¿Qué pasa si desapruebo este curso?" comparing:
 *  - Scenario A (Pass): student passes the target course on its scheduled cycle
 *  - Scenario B (Fail): student fails the target course once (+1 cycle for that node)
 */
export function simulateWhatIfFailure(
  courses: Course[],
  statuses: Record<string, CourseStatus>,
  config: PlannerConfig,
  targetCode: string,
): WhatIfSimulation | null {
  const targetCourse = courses.find((c) => c.code === targetCode);
  if (!targetCourse || statuses[targetCode] === 'approved') {
    return null;
  }

  const baseCpm = computeCpmGraph(courses, statuses, config.weights);
  if (!baseCpm.valid) return null;

  const targetMetrics = baseCpm.courseMetrics[targetCode];
  if (!targetMetrics) return null;

  const baselineTheoretical = baseCpm.theoreticalSemesters;
  const passRoadmap = simulateRealisticGraduation(courses, statuses, config, {
    forceIncludeFirstSemesterCode: targetMetrics.isEnabled ? targetCode : undefined,
  });
  const failRoadmap = simulateRealisticGraduation(courses, statuses, config, {
    forceIncludeFirstSemesterCode: targetMetrics.isEnabled ? targetCode : undefined,
    forceFailOnceCode: targetCode,
  });

  // Theoretical calculation:
  // Passing keeps baseline theoretical lower bound T.
  // Failing shifts target's earliest start by +1 semester -> new chain through target has length ES + L + 1 = T - h + 1.
  const ifPassTheoretical = baselineTheoretical;
  const ifFailTheoretical = Math.max(
    baselineTheoretical,
    targetMetrics.es + targetMetrics.remainingLength + 1,
  );
  const theoreticalDelay = ifFailTheoretical - ifPassTheoretical;

  const ifPassRealistic = passRoadmap.length;
  const ifFailRealistic = failRoadmap.length;
  const realisticDelay = Math.max(0, ifFailRealistic - ifPassRealistic);

  // Direct and transitive downstream courses blocked when failing target
  const remainingSet = new Set(
    courses.filter((c) => statuses[c.code] !== 'approved').map((c) => c.code),
  );
  const dependentsMap = new Map<string, Course[]>();
  for (const c of courses) {
    if (!remainingSet.has(c.code)) continue;
    for (const p of c.prerequisites) {
      if (!remainingSet.has(p)) continue;
      if (!dependentsMap.has(p)) dependentsMap.set(p, []);
      dependentsMap.get(p)!.push(c);
    }
  }

  const directBlockedCourses = (dependentsMap.get(targetCode) ?? []).sort(
    (a, b) => a.cycle - b.cycle || a.code.localeCompare(b.code),
  );

  // BFS for total cascade dependents
  const visitedCascade = new Set<string>();
  const q = [...directBlockedCourses.map((c) => c.code)];
  while (q.length > 0) {
    const curr = q.shift()!;
    if (visitedCascade.has(curr)) continue;
    visitedCascade.add(curr);
    for (const next of dependentsMap.get(curr) ?? []) {
      if (!visitedCascade.has(next.code)) q.push(next.code);
    }
  }

  // Reconstruct critical chain starting from target if it becomes the new bottleneck
  const failCriticalPath =
    theoreticalDelay > 0
      ? buildLongestChainThrough(targetCode, courses, statuses, baseCpm.courseMetrics)
      : baseCpm.criticalPath;

  return {
    targetCourse,
    baselineTheoretical,
    baselineRealistic: ifPassRealistic,
    ifPassTheoretical,
    ifPassRealistic,
    ifFailTheoretical,
    ifFailRealistic,
    theoreticalDelay,
    realisticDelay,
    directBlockedCourses,
    cascadeBlockedCount: visitedCascade.size,
    passCriticalPath: baseCpm.criticalPath,
    failCriticalPath,
  };
}

function buildLongestChainThrough(
  targetCode: string,
  courses: Course[],
  statuses: Record<string, CourseStatus>,
  metrics: Record<string, CourseMetrics>,
): string[] {
  const remainingSet = new Set(
    courses.filter((c) => statuses[c.code] !== 'approved').map((c) => c.code),
  );
  const adj = new Map<string, string[]>();
  for (const c of courses) {
    if (!remainingSet.has(c.code)) continue;
    for (const p of c.prerequisites) {
      if (!remainingSet.has(p)) continue;
      if (!adj.has(p)) adj.set(p, []);
      adj.get(p)!.push(c.code);
    }
  }

  // Trace upstream to ES = 0
  const upstream: string[] = [];
  let curr = targetCode;
  const courseByCode = new Map(courses.map((c) => [c.code, c]));
  while (metrics[curr] && metrics[curr].es > 0) {
    const c = courseByCode.get(curr);
    if (!c) break;
    const prev = c.prerequisites
      .filter((p) => remainingSet.has(p) && metrics[p]?.es === metrics[curr].es - 1)
      .sort((a, b) => (metrics[b]?.remainingLength ?? 0) - (metrics[a]?.remainingLength ?? 0))[0];
    if (!prev) break;
    upstream.push(prev);
    curr = prev;
  }
  upstream.reverse();

  // Trace downstream to L = 1
  const downstream: string[] = [targetCode];
  curr = targetCode;
  while (metrics[curr] && metrics[curr].remainingLength > 1) {
    const next = (adj.get(curr) ?? [])
      .filter((n) => metrics[n]?.remainingLength === metrics[curr].remainingLength - 1)
      .sort((a, b) => (metrics[b]?.directDependents ?? 0) - (metrics[a]?.directDependents ?? 0))[0];
    if (!next) break;
    downstream.push(next);
    curr = next;
  }

  return [...upstream, ...downstream];
}
