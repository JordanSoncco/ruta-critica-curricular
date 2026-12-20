import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PLANNER_CONFIG,
  DEMO_CYCLE_PRESETS,
  EPIS_UNAP_2021_DATASET,
} from '../data/episUnap2021';
import {
  applyEdgeMutations,
  computeCpmGraph,
  verifyCurriculumIntegrity,
} from './graphAlgorithms';
import {
  analyzeCurriculum,
  recommendEnrollment,
  simulateWhatIfFailure,
} from './recommender';
import { validateCurriculumJson } from './curriculumValidator';
import type { CourseStatus } from '../types/curriculum';

test('EPIS-UNAP 2021-2025 dataset is valid, acyclic, and spans 10 cycles', () => {
  const courses = EPIS_UNAP_2021_DATASET.courses;
  assert.ok(courses.length >= 60, 'Dataset should include full 10-cycle curriculum');

  const integrity = verifyCurriculumIntegrity(courses);
  assert.equal(integrity.hasCycle, false);
  assert.equal(integrity.detectedByBellmanFord, false);
  assert.equal(integrity.detectedByTopoDfs, false);
  assert.equal(integrity.cyclePath.length, 0);

  const cpm = computeCpmGraph(courses, {}, DEFAULT_PLANNER_CONFIG.weights);
  assert.equal(cpm.valid, true);
  assert.equal(cpm.theoreticalSemesters, 10);
  assert.equal(cpm.criticalPath.length, 10);
  assert.equal(cpm.topoDpTelemetry.exactMatchWithBellmanFord, true);
});

test('Bellman-Ford (-1) and Topological Sort + DP match exactly across mid-career progress', () => {
  const courses = EPIS_UNAP_2021_DATASET.courses;
  const statuses: Record<string, CourseStatus> = {};
  for (const c of courses) {
    if (c.cycle <= 4) statuses[c.code] = 'approved';
  }

  const analysis = analyzeCurriculum(courses, statuses, DEFAULT_PLANNER_CONFIG);
  assert.equal(analysis.valid, true);
  assert.equal(analysis.telemetry.topoDp.exactMatchWithBellmanFord, true);
  assert.equal(analysis.theoreticalSemesters, 6);
  assert.ok(analysis.realisticSemesters >= analysis.theoreticalSemesters);
  assert.equal(analysis.courseMetrics['SIS214'].slack, 0);
  assert.equal(analysis.courseMetrics['SIS214'].isEnabled, true);
  assert.equal(analysis.courseMetrics['SIS214'].isCritical, true);
});

test('Cycle detector catches cycles in both main chain and disconnected components', () => {
  for (const preset of DEMO_CYCLE_PRESETS) {
    const mutated = applyEdgeMutations(EPIS_UNAP_2021_DATASET.courses, [preset]);
    const integrity = verifyCurriculumIntegrity(mutated);
    assert.equal(integrity.hasCycle, true, `Preset ${preset.id} must trigger cycle`);
    assert.equal(integrity.detectedByBellmanFord, true);
    assert.equal(integrity.detectedByTopoDfs, true);
    assert.ok(integrity.cyclePath.length >= 3, 'Cycle path should list loop endpoints');
    assert.equal(
      integrity.cyclePath[0],
      integrity.cyclePath[integrity.cyclePath.length - 1],
      'Cycle path must close back to start node',
    );
  }
});

test('Backtracking with pruning matches Brute Force exact optimum while pruning nodes', () => {
  const courses = EPIS_UNAP_2021_DATASET.courses;
  const statuses: Record<string, CourseStatus> = {};
  for (const c of courses) {
    if (c.cycle <= 2) statuses[c.code] = 'approved';
  }
  const cpm = computeCpmGraph(courses, statuses, DEFAULT_PLANNER_CONFIG.weights);
  const rec = recommendEnrollment(courses, cpm.courseMetrics, 16, true);

  assert.ok(rec.totalCredits <= 16);
  assert.equal(rec.telemetry.bruteForceEvaluated, true);
  assert.equal(rec.telemetry.exactMatchWithBruteForce, true);
  assert.ok(rec.telemetry.visitedNodes < rec.telemetry.bruteForceNodes);
  assert.ok(rec.telemetry.totalPruned > 0);
});

test('What-If failure simulator detects +1 delay on critical course and 0 theoretical delay on high-slack course', () => {
  const courses = EPIS_UNAP_2021_DATASET.courses;
  const statuses: Record<string, CourseStatus> = {};
  for (const c of courses) {
    if (c.cycle <= 3) statuses[c.code] = 'approved';
  }

  // SIS210 (Cycle IV, critical h=0)
  const criticalSim = simulateWhatIfFailure(courses, statuses, DEFAULT_PLANNER_CONFIG, 'SIS210');
  assert.ok(criticalSim !== null);
  assert.equal(criticalSim.theoreticalDelay, 1);
  assert.ok(criticalSim.directBlockedCourses.length >= 2);

  // SIS304 (Cycle IV, safe/non-critical slack)
  const safeSim = simulateWhatIfFailure(courses, statuses, DEFAULT_PLANNER_CONFIG, 'SIS304');
  assert.ok(safeSim !== null);
  assert.equal(safeSim.theoreticalDelay, 0);
});

test('Realistic projection exceeds theoretical minimum when credit cap is restrictive', () => {
  const courses = EPIS_UNAP_2021_DATASET.courses;
  const strictConfig = { ...DEFAULT_PLANNER_CONFIG, maxCredits: 15 };
  const analysis = analyzeCurriculum(courses, {}, strictConfig);
  assert.equal(analysis.theoreticalSemesters, 10);
  assert.ok(
    analysis.realisticSemesters > analysis.theoreticalSemesters,
    'At 15 cr/cycle, realistic semesters must exceed 10 theoretical semesters',
  );
});

test('Curriculum JSON validator accepts valid payload and rejects malformed or broken references', () => {
  const validResult = validateCurriculumJson(JSON.stringify(EPIS_UNAP_2021_DATASET));
  assert.equal(validResult.ok, true);
  assert.equal(validResult.dataset?.courses.length, EPIS_UNAP_2021_DATASET.courses.length);

  const badRef = validateCurriculumJson(
    JSON.stringify({
      name: 'Prueba',
      courses: [
        { code: 'A101', name: 'Curso A', cycle: 1, credits: 4, prerequisites: ['NO_EXISTE'] },
      ],
    }),
  );
  assert.equal(badRef.ok, false);
  assert.ok(badRef.errors.some((e) => e.includes('NO_EXISTE')));

  const badJson = validateCurriculumJson('{ invalid json');
  assert.equal(badJson.ok, false);
});
