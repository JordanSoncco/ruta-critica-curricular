import type {
  Course,
  CourseArea,
  CurriculumDataset,
  GraphAnalysisResult,
  PlannerConfig,
} from '../types/curriculum';

export interface CurriculumValidationResult {
  ok: boolean;
  dataset?: CurriculumDataset;
  errors: string[];
  warnings: string[];
}

const VALID_AREAS: CourseArea[] = ['General', 'Específico', 'Especialidad'];

export function validateCurriculumJson(rawText: string): CurriculumValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return {
      ok: false,
      errors: [
        `JSON inválido: ${err instanceof Error ? err.message : 'Error de sintaxis al analizar el archivo.'}`,
      ],
      warnings: [],
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      ok: false,
      errors: ['El archivo debe ser un objeto JSON con la propiedad "courses" (arreglo de cursos).'],
      warnings: [],
    };
  }

  const obj = parsed as Record<string, unknown>;
  const rawCourses = Array.isArray(parsed) ? parsed : obj.courses;

  if (!Array.isArray(rawCourses) || rawCourses.length === 0) {
    return {
      ok: false,
      errors: ['No se encontró un arreglo válido de cursos ("courses") con al menos un curso.'],
      warnings: [],
    };
  }

  const courses: Course[] = [];
  const seenCodes = new Set<string>();

  rawCourses.forEach((item, index) => {
    if (!item || typeof item !== 'object') {
      errors.push(`Elemento #${index + 1} no es un objeto de curso válido.`);
      return;
    }
    const c = item as Record<string, unknown>;
    const code = typeof c.code === 'string' ? c.code.trim().toUpperCase() : '';
    const name = typeof c.name === 'string' ? c.name.trim() : '';
    const cycle = typeof c.cycle === 'number' ? Math.round(c.cycle) : NaN;
    const credits = typeof c.credits === 'number' ? Math.round(c.credits) : NaN;
    const rawArea = typeof c.area === 'string' ? c.area.trim() : 'Especialidad';
    const area: CourseArea = VALID_AREAS.includes(rawArea as CourseArea)
      ? (rawArea as CourseArea)
      : 'Especialidad';

    if (!code) errors.push(`Curso #${index + 1}: falta el código ("code").`);
    if (code && seenCodes.has(code)) errors.push(`Código duplicado detectado: "${code}".`);
    if (!name) errors.push(`Curso "${code || `#${index + 1}`}": falta el nombre ("name").`);
    if (!Number.isFinite(cycle) || cycle < 1 || cycle > 14) {
      errors.push(`Curso "${code || `#${index + 1}`}": el ciclo debe estar entre 1 y 14.`);
    }
    if (!Number.isFinite(credits) || credits < 1 || credits > 12) {
      errors.push(`Curso "${code || `#${index + 1}`}": los créditos deben estar entre 1 y 12.`);
    }

    const prerequisites = Array.isArray(c.prerequisites)
      ? c.prerequisites
          .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
          .map((p) => p.trim().toUpperCase())
      : [];

    if (code) {
      seenCodes.add(code);
      courses.push({ code, name, cycle, credits, area, prerequisites });
    }
  });

  // Check prerequisite references
  for (const course of courses) {
    for (const prereq of course.prerequisites) {
      if (!seenCodes.has(prereq)) {
        errors.push(
          `Curso "${course.code}" referencia un prerrequisito inexistente: "${prereq}".`,
        );
      }
      if (prereq === course.code) {
        warnings.push(
          `Curso "${course.code}" se referencia a sí mismo; será detectado como ciclo por el Verificador de Integridad.`,
        );
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0);
  const planPeriod =
    typeof obj.planPeriod === 'string' && obj.planPeriod.trim()
      ? obj.planPeriod.trim()
      : 'Plan JSON';
  const planVersion =
    typeof obj.planVersion === 'string' && obj.planVersion.trim()
      ? obj.planVersion.trim()
      : `${planPeriod} · ${totalCredits} cr`;

  const dataset: CurriculumDataset = {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `custom-${Date.now()}`,
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'Malla Personalizada',
    institution:
      typeof obj.institution === 'string' && obj.institution.trim()
        ? obj.institution.trim()
        : 'Universidad Importada',
    planPeriod,
    planVersion,
    isOfficial: false,
    courses,
  };

  return { ok: true, dataset, errors: [], warnings };
}

export function buildTextExportReport(
  dataset: CurriculumDataset,
  analysis: GraphAnalysisResult,
  config: PlannerConfig,
): string {
  const lines: string[] = [];
  lines.push('====================================================================');
  lines.push(`DETECTOR DE RUTA CRÍTICA DE EGRESO UNIVERSITARIO`);
  lines.push(`${dataset.institution} | ${dataset.name} (${dataset.planPeriod})`);
  lines.push('====================================================================');
  lines.push('');
  lines.push('1. RESUMEN DE AVANCE Y PROYECCIÓN DE EGRESO');
  lines.push(`   - Cursos aprobados: ${analysis.summary.approvedCourses} / ${analysis.summary.totalCourses}`);
  lines.push(`   - Créditos aprobados: ${analysis.summary.approvedCredits} / ${analysis.summary.totalCredits}`);
  lines.push(`   - Mínimo teórico (grafo): ${analysis.theoreticalSemesters} semestres`);
  lines.push(
    `   - Proyección realista (tope ${config.maxCredits} cr/ciclo): ${analysis.realisticSemesters} semestres`,
  );
  lines.push(
    `   - Cursos críticos (h=0): ${analysis.summary.criticalCount} | En riesgo (h=1): ${analysis.summary.warningCount}`,
  );
  lines.push(
    `   - Ruta crítica principal: ${analysis.criticalPath.length > 0 ? analysis.criticalPath.join(' → ') : 'Carrera completada'}`,
  );
  lines.push('');

  lines.push(`2. MATRÍCULA ÓPTIMA RECOMENDADA (PRÓXIMO CICLO · TOPE ${config.maxCredits} CRÉDITOS)`);
  lines.push(
    `   Pesos: w1=${config.weights.w1.toFixed(1)} (L) | w2=${config.weights.w2.toFixed(1)} (1/(h+1)) | w3=${config.weights.w3.toFixed(1)} (D)`,
  );
  if (analysis.recommendation.selectedCourses.length === 0) {
    lines.push('   No quedan cursos habilitados pendientes.');
  } else {
    for (const item of analysis.recommendation.selectedCourses) {
      lines.push(
        `   - ${item.course.code} | ${item.course.name} (${item.course.credits} cr) | h=${item.metrics.slack} | L=${item.metrics.remainingLength} | D=${item.metrics.directDependents} | P(c)=${item.metrics.score.toFixed(2)}`,
      );
    }
    lines.push(
      `   Total recomendado: ${analysis.recommendation.totalCredits} créditos | Puntuación acumulada: ${analysis.recommendation.totalScore.toFixed(2)}`,
    );
  }
  lines.push('');

  lines.push('3. MÉTRICAS DEL INSPECTOR ALGORÍTMICO');
  lines.push(
    `   - Bellman-Ford (-1): ${analysis.telemetry.bellmanFord.timeMs.toFixed(3)} ms | ${analysis.telemetry.bellmanFord.relaxations} relajaciones | V=${analysis.telemetry.bellmanFord.vertices}, E=${analysis.telemetry.bellmanFord.edges}`,
  );
  lines.push(
    `   - Orden Topológico + DP: ${analysis.telemetry.topoDp.timeMs.toFixed(3)} ms | ${analysis.telemetry.topoDp.operations} operaciones | Coincidencia exacta: ${analysis.telemetry.topoDp.exactMatchWithBellmanFord ? 'SÍ' : 'NO'}`,
  );
  lines.push(
    `   - Backtracking con poda: ${analysis.telemetry.backtracking.timeMs.toFixed(3)} ms | ${analysis.telemetry.backtracking.visitedNodes} nodos visitados | ${analysis.telemetry.backtracking.totalPruned} ramas podadas | Reducción frente a fuerza bruta: ${analysis.telemetry.backtracking.reductionPercent.toFixed(2)}%`,
  );

  return lines.join('\n');
}

export function buildJsonExportPayload(
  dataset: CurriculumDataset,
  analysis: GraphAnalysisResult,
  config: PlannerConfig,
): string {
  const payload = {
    generatedAt: new Date().toISOString(),
    curriculum: {
      id: dataset.id,
      name: dataset.name,
      institution: dataset.institution,
      planPeriod: dataset.planPeriod,
    },
    config,
    projection: {
      theoreticalSemesters: analysis.theoreticalSemesters,
      realisticSemesters: analysis.realisticSemesters,
      criticalPath: analysis.criticalPath,
      summary: analysis.summary,
    },
    nextCycleRecommendation: {
      totalCredits: analysis.recommendation.totalCredits,
      totalScore: Number(analysis.recommendation.totalScore.toFixed(4)),
      courses: analysis.recommendation.selectedCourses.map((item) => ({
        code: item.course.code,
        name: item.course.name,
        cycle: item.course.cycle,
        credits: item.course.credits,
        slack: item.metrics.slack,
        remainingLength: item.metrics.remainingLength,
        directDependents: item.metrics.directDependents,
        score: Number(item.metrics.score.toFixed(4)),
      })),
    },
    realisticRoadmap: analysis.realisticRoadmap.map((sem) => ({
      semester: sem.semesterIndex,
      totalCredits: sem.totalCredits,
      courses: sem.courses.map((c) => c.code),
    })),
    algorithmInspector: analysis.telemetry,
  };

  return JSON.stringify(payload, null, 2);
}
