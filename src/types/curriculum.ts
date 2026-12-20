export type CourseArea = 'General' | 'Específico' | 'Especialidad';

export type CourseStatus = 'pending' | 'approved' | 'failed';

export interface ElectiveOption {
  code: string;
  name: string;
  prerequisites: string[];
}

export interface Course {
  code: string;
  name: string;
  cycle: number;
  credits: number;
  area: CourseArea;
  prerequisites: string[];
  electiveGroup?: {
    id: string;
    label: string;
    options: ElectiveOption[];
  };
}

export interface CurriculumDataset {
  id: string;
  name: string;
  institution: string;
  planPeriod: string;
  planVersion?: string;
  isOfficial?: boolean;
  courses: Course[];
}

export interface WeightConfig {
  w1: number; // Weight for remaining path length L(c)
  w2: number; // Weight for non-linear slack urgency 1 / (h(c) + 1)
  w3: number; // Weight for direct dependents D(c)
}

export interface PlannerConfig {
  maxCredits: number;
  weights: WeightConfig;
}

export interface EdgeMutation {
  id: string;
  from: string; // prerequisite code
  to: string;   // dependent course code
  label: string;
}

export type SlackTier = 'critical' | 'warning' | 'safe' | 'approved';

export interface CourseMetrics {
  code: string;
  es: number;               // Earliest Start (0-indexed semester)
  ls: number;               // Latest Start (0-indexed semester)
  slack: number;            // h(c) = LS(c) - ES(c)
  remainingLength: number;  // L(c): longest path starting at c (in semesters, including c)
  directDependents: number; // D(c): count of remaining direct dependents
  isCritical: boolean;      // slack === 0 (for pending/failed courses)
  isEnabled: boolean;       // all prerequisites are approved
  unmetPrerequisites: string[];
  tier: SlackTier;
  score: number;            // Weighted objective score P(c)
  scoreBreakdown: {
    lengthTerm: number;
    slackTerm: number;
    dependentsTerm: number;
  };
  density: number;          // P(c) / credits
}

export interface CycleDetectionResult {
  hasCycle: boolean;
  cyclePath: string[];      // e.g., ['SIS206', 'SIS210', 'SIS214', 'SIS206']
  detectedByBellmanFord: boolean;
  detectedByTopoDfs: boolean;
}

export interface BellmanFordTelemetry {
  timeMs: number;
  relaxations: number;
  passes: number;
  theoreticalSemesters: number;
  vertices: number;
  edges: number;
}

export interface TopoDpTelemetry {
  timeMs: number;
  operations: number;
  visitedNodes: number;
  theoreticalSemesters: number;
  exactMatchWithBellmanFord: boolean;
}

export interface BacktrackingTelemetry {
  timeMs: number;
  enabledCoursesCount: number;
  visitedNodes: number;
  prunedByCredits: number;
  prunedByBound: number;
  totalPruned: number;
  bruteForceEvaluated: boolean;
  bruteForceTimeMs: number | null;
  bruteForceNodes: number; // exact visited if evaluated, else 2^(n+1)-1 theoretical tree size
  reductionPercent: number;
  exactMatchWithBruteForce: boolean | null;
}

export interface AlgorithmTelemetry {
  bellmanFord: BellmanFordTelemetry;
  topoDp: TopoDpTelemetry;
  backtracking: BacktrackingTelemetry;
}

export interface RecommendedCourseItem {
  course: Course;
  metrics: CourseMetrics;
}

export interface RecommendationResult {
  selectedCourses: RecommendedCourseItem[];
  totalCredits: number;
  totalScore: number;
  remainingCreditsCapacity: number;
  enabledCandidates: RecommendedCourseItem[];
  telemetry: BacktrackingTelemetry;
}

export interface RealisticSemesterPlan {
  semesterIndex: number; // 1, 2, 3...
  courses: Course[];
  totalCredits: number;
  criticalCount: number;
}

export interface WhatIfSimulation {
  targetCourse: Course;
  baselineTheoretical: number;
  baselineRealistic: number;
  ifPassTheoretical: number;
  ifPassRealistic: number;
  ifFailTheoretical: number;
  ifFailRealistic: number;
  theoreticalDelay: number;
  realisticDelay: number;
  directBlockedCourses: Course[];
  cascadeBlockedCount: number;
  passCriticalPath: string[];
  failCriticalPath: string[];
}

export interface GraphAnalysisResult {
  valid: boolean;
  cycleDetection: CycleDetectionResult;
  courseMetrics: Record<string, CourseMetrics>;
  criticalPath: string[];
  theoreticalSemesters: number;
  realisticSemesters: number;
  realisticRoadmap: RealisticSemesterPlan[];
  recommendation: RecommendationResult;
  telemetry: AlgorithmTelemetry;
  summary: {
    totalCourses: number;
    approvedCourses: number;
    failedCourses: number;
    pendingCourses: number;
    totalCredits: number;
    approvedCredits: number;
    remainingCredits: number;
    criticalCount: number;
    warningCount: number;
    safeCount: number;
    enabledCount: number;
  };
}
