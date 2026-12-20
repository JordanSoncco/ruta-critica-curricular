import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PLANNER_CONFIG,
  DEMO_CYCLE_PRESETS,
  EPIS_UNAP_2021_DATASET,
  resolveElectiveCourses,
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

test('Official EPIS-UNAP dataset sums to exactly 240 credits (24 per cycle) and matches PDF rules', () => {
  const courses = EPIS_UNAP_2021_DATASET.courses;
  assert.equal(courses.length, 70, 'Official plan has 70 active course slots (7 per cycle)');
  assert.equal(DEFAULT_PLANNER_CONFIG.maxCredits, 24, 'Default credit cap must be 24');

  let grandTotal = 0;
  for (let cycle = 1; cycle <= 10; cycle++) {
    const inCycle = courses.filter((c) => c.cycle === cycle);
    const credits = inCycle.reduce((s, c) => s + c.credits, 0);
    assert.equal(credits, 24, `Cycle ${cycle} must sum to exactly 24 credits`);
    assert.ok(
      inCycle.every((c) => c.credits > 0),
      `Cycle ${cycle} must have no zero/null credit courses`,
    );
    grandTotal += credits;
  }
  assert.equal(grandTotal, 240, 'Total official plan credits must equal 240');

  // Verify specific PDF courses & prerequisites
  const soc218 = courses.find((c) => c.code === 'SOC218');
  assert.ok(soc218, 'SOC218 Ideologías contemporáneas must exist in Cycle V');
  assert.equal(soc218.cycle, 5);
  assert.equal(soc218.credits, 3);
  assert.deepEqual(soc218.prerequisites, []);

  const sis225 = courses.find((c) => c.code === 'SIS225');
  assert.ok(sis225, 'SIS225 must exist in Cycle VII');
  assert.equal(sis225.cycle, 7);
  assert.deepEqual(sis225.prerequisites, ['SIS214', 'SIS308']);

  // Verify acyclicity and 10-semester theoretical critical path
  const integrity = verifyCurriculumIntegrity(courses);
  assert.equal(integrity.hasCycle, false);
  assert.equal(integrity.detectedByBellmanFord, false);
  assert.equal(integrity.detectedByTopoDfs, false);

  const cpm = computeCpmGraph(courses, {}, DEFAULT_PLANNER_CONFIG.weights);
  assert.equal(cpm.valid, true);
  assert.equal(cpm.theoreticalSemesters, 10);
  assert.equal(cpm.criticalPath.length, 10);
  assert.equal(cpm.topoDpTelemetry.exactMatchWithBellmanFord, true);
});

test('Elective (E) switcher updates active course and prerequisites while preserving 240 credits', () => {
  const switched = resolveElectiveCourses(EPIS_UNAP_2021_DATASET.courses, {
    ELECTIVO_IX: 'SIS317',
    ELECTIVO_X: 'SIS325',
  });

  const elecIX = switched.find((c) => c.cycle === 9 && c.electiveGroup?.id === 'ELECTIVO_IX');
  const elecX = switched.find((c) => c.cycle === 10 && c.electiveGroup?.id === 'ELECTIVO_X');

  assert.equal(elecIX?.code, 'SIS317');
  assert.equal(elecIX?.credits, 5);
  assert.deepEqual(elecIX?.prerequisites, []);

  assert.equal(elecX?.code, 'SIS325');
  assert.equal(elecX?.credits, 4);
  assert.deepEqual(elecX?.prerequisites, []);

  // Default SIS316 requires SIS313
  const defaultElecIX = EPIS_UNAP_2021_DATASET.courses.find(
    (c) => c.electiveGroup?.id === 'ELECTIVO_IX',
  );
  assert.equal(defaultElecIX?.code, 'SIS316');
  assert.deepEqual(defaultElecIX?.prerequisites, ['SIS313']);

  const totalCredits = switched.reduce((s, c) => s + c.credits, 0);
  assert.equal(totalCredits, 240);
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

test('Backtracking with pruning matches Brute Force exact optimum under 24-credit cap', () => {
  const courses = EPIS_UNAP_2021_DATASET.courses;

  // Case 1: Cycles I–VII approved -> <= 18 enabled courses, live Brute Force validates exact optimality
  const lateStatuses: Record<string, CourseStatus> = {};
  for (const c of courses) {
    if (c.cycle <= 7) lateStatuses[c.code] = 'approved';
  }
  const lateCpm = computeCpmGraph(courses, lateStatuses, DEFAULT_PLANNER_CONFIG.weights);
  const lateRec = recommendEnrollment(courses, lateCpm.courseMetrics, 24, true);

  assert.ok(lateRec.totalCredits <= 24);
  assert.equal(lateRec.telemetry.bruteForceEvaluated, true);
  assert.equal(lateRec.telemetry.exactMatchWithBruteForce, true);
  assert.ok(lateRec.telemetry.visitedNodes < lateRec.telemetry.bruteForceNodes);
  assert.ok(lateRec.telemetry.totalPruned > 0);

  // Case 2: Cycles I–III approved -> 20+ enabled courses (many no-prereq electives/courses in PDF)
  const midStatuses: Record<string, CourseStatus> = {};
  for (const c of courses) {
    if (c.cycle <= 3) midStatuses[c.code] = 'approved';
  }
  const midCpm = computeCpmGraph(courses, midStatuses, DEFAULT_PLANNER_CONFIG.weights);
  const midRec = recommendEnrollment(courses, midCpm.courseMetrics, 24, true);

  assert.ok(midRec.totalCredits <= 24);
  assert.ok(midRec.selectedCourses.length > 0);
  assert.ok(midRec.telemetry.visitedNodes < midRec.telemetry.bruteForceNodes);
  assert.ok(midRec.telemetry.reductionPercent > 90);
});

test('What-If failure simulator detects +1 delay on critical course and 0 theoretical delay on high-slack course', () => {
  const courses = EPIS_UNAP_2021_DATASET.courses;
  const statuses: Record<string, CourseStatus> = {};
  for (const c of courses) {
    if (c.cycle <= 3) statuses[c.code] = 'approved';
  }

  // SIS210 (Cycle IV, 5 cr, critical h=0)
  const criticalSim = simulateWhatIfFailure(courses, statuses, DEFAULT_PLANNER_CONFIG, 'SIS210');
  assert.ok(criticalSim !== null);
  assert.equal(criticalSim.theoreticalDelay, 1);
  assert.ok(criticalSim.directBlockedCourses.some((c) => c.code === 'SIS214'));
  assert.ok(criticalSim.cascadeBlockedCount >= 10);

  // SIS304 (Cycle IV, high slack)
  const safeSim = simulateWhatIfFailure(courses, statuses, DEFAULT_PLANNER_CONFIG, 'SIS304');
  assert.ok(safeSim !== null);
  assert.equal(safeSim.theoreticalDelay, 0);
});

test('Realistic projection exceeds theoretical minimum when credit cap is restrictive', () => {
  const courses = EPIS_UNAP_2021_DATASET.courses;
  const strictConfig = { ...DEFAULT_PLANNER_CONFIG, maxCredits: 18 };
  const analysis = analyzeCurriculum(courses, {}, strictConfig);
  assert.equal(analysis.theoreticalSemesters, 10);
  assert.ok(
    analysis.realisticSemesters > analysis.theoreticalSemesters,
    'At 18 cr/cycle, realistic semesters must exceed 10 theoretical semesters',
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
