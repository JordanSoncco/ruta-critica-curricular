import { RotateCcw, SlidersHorizontal, CheckCircle2, Info } from 'lucide-react';
import { DEFAULT_PLANNER_CONFIG, ROMAN_CYCLES } from '../data/episUnap2021';
import type { GraphAnalysisResult, PlannerConfig } from '../types/curriculum';

interface RecommenderViewProps {
  analysis: GraphAnalysisResult;
  config: PlannerConfig;
  onChangeConfig: (next: PlannerConfig) => void;
  onApproveRecommendedCycle: () => void;
  onSelectCourseInMap: (code: string) => void;
}

export function RecommenderView({
  analysis,
  config,
  onChangeConfig,
  onApproveRecommendedCycle,
  onSelectCourseInMap,
}: RecommenderViewProps) {
  const { recommendation, realisticRoadmap, valid, theoreticalSemesters, realisticSemesters } =
    analysis;

  const updateWeight = (key: 'w1' | 'w2' | 'w3', value: number) => {
    onChangeConfig({
      ...config,
      weights: { ...config.weights, [key]: value },
    });
  };

  if (!valid) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm text-red-900">
        El recomendador de matrícula está pausado porque la malla actual contiene un ciclo de
        prerrequisitos. Corrige la dependencia circular en la sección Integridad para recalcular la
        matrícula óptima.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Configuration Column */}
      <section
        aria-label="Parámetros de la función objetivo y tope de créditos"
        className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">Parámetros del modelo</h2>
          </div>
          <button
            type="button"
            onClick={() => onChangeConfig(DEFAULT_PLANNER_CONFIG)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Valores base</span>
          </button>
        </div>

        {/* Formula box */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-1">
          <p className="font-medium text-slate-900">Función objetivo ponderada</p>
          <p className="font-mono text-[12px] text-blue-900">
            P(c) = w₁·L(c) + w₂·1/(h(c)+1) + w₃·D(c)
          </p>
          <p className="text-[11px] text-slate-500">
            Los cursos habilitados se ordenan por densidad P(c)/créditos antes de ejecutar
            Backtracking con poda por cota superior.
          </p>
        </div>

        {/* Credit Cap Slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="slider-max-credits" className="font-medium text-slate-800">
              Tope reglamentario de créditos
            </label>
            <span className="font-mono tabular-nums font-bold text-blue-700">
              {config.maxCredits} créditos
            </span>
          </div>
          <input
            id="slider-max-credits"
            type="range"
            min={12}
            max={30}
            step={1}
            value={config.maxCredits}
            onChange={(e) =>
              onChangeConfig({ ...config, maxCredits: Number(e.target.value) })
            }
            className="w-full accent-blue-700"
          />
          <div className="flex justify-between text-[11px] font-mono text-slate-400">
            <span>12 cr</span>
            <span>24 cr (Plan oficial UNAP)</span>
            <span>30 cr</span>
          </div>
        </div>

        {/* Weight sliders */}
        <div className="space-y-4 pt-3 border-t border-slate-100">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-w1" className="font-medium text-slate-800">
                w₁ · Longitud restante L(c)
              </label>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {config.weights.w1.toFixed(1)}
              </span>
            </div>
            <input
              id="slider-w1"
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={config.weights.w1}
              onChange={(e) => updateWeight('w1', Number(e.target.value))}
              className="w-full accent-blue-700"
            />
            <p className="text-[11px] text-slate-500">
              Prioriza cadenas largas de prerrequisitos hasta el décimo ciclo.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-w2" className="font-medium text-slate-800">
                w₂ · Urgencia por holgura 1/(h+1)
              </label>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {config.weights.w2.toFixed(1)}
              </span>
            </div>
            <input
              id="slider-w2"
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={config.weights.w2}
              onChange={(e) => updateWeight('w2', Number(e.target.value))}
              className="w-full accent-blue-700"
            />
            <p className="text-[11px] text-slate-500">
              Impulso no lineal para proteger cursos críticos (h=0) y casi críticos (h=1).
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-w3" className="font-medium text-slate-800">
                w₃ · Dependientes directos D(c)
              </label>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {config.weights.w3.toFixed(1)}
              </span>
            </div>
            <input
              id="slider-w3"
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={config.weights.w3}
              onChange={(e) => updateWeight('w3', Number(e.target.value))}
              className="w-full accent-blue-700"
            />
            <p className="text-[11px] text-slate-500">
              Desempata favoreciendo cursos que desbloquean más materias simultáneamente.
            </p>
          </div>
        </div>

        {/* V1.0 Model Assumptions */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <Info className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>Supuestos del modelo (Versión 1.0)</span>
          </div>
          <ul className="space-y-1.5 text-[11px] text-slate-600 leading-relaxed list-disc pl-4">
            <li>Oferta semestral continua: todos los cursos se aperturan cada semestre.</li>
            <li>Prerrequisitos estrictos por precedencia directa (sin créditos acumulados ni correquisitos).</li>
            <li>Ausencia de cruces de horario entre los cursos recomendados.</li>
          </ul>
        </div>
      </section>

      {/* Right Results Column */}
      <div className="lg:col-span-8 space-y-6">
        {/* Optimal Next-Semester Table */}
        <section
          aria-label="Matrícula óptima recomendada para el próximo ciclo"
          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Matrícula óptima para el próximo ciclo
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 font-mono tabular-nums">
                {recommendation.selectedCourses.length} cursos seleccionados ·{' '}
                {recommendation.totalCredits} / {config.maxCredits} créditos · Puntuación total{' '}
                {recommendation.totalScore.toFixed(2)}
              </p>
            </div>

            {recommendation.selectedCourses.length > 0 && (
              <button
                type="button"
                onClick={onApproveRecommendedCycle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Simular aprobación de esta matrícula</span>
              </button>
            )}
          </div>

          {recommendation.selectedCourses.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              No hay cursos habilitados pendientes. Has completado la malla curricular.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Curso</th>
                    <th className="py-2.5 px-3 text-right">Créd.</th>
                    <th className="py-2.5 px-3 text-right">Holgura h</th>
                    <th className="py-2.5 px-3 text-right">Cadena L</th>
                    <th className="py-2.5 px-3 text-right">Dep. D</th>
                    <th className="py-2.5 px-3 text-right">P(c)</th>
                    <th className="py-2.5 px-4 text-right">Densidad</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {recommendation.selectedCourses.map(({ course, metrics: m }) => (
                    <tr
                      key={course.code}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectCourseInMap(course.code)}
                          className="text-left group"
                        >
                          <p className="font-medium text-slate-900 group-hover:text-blue-700">
                            <span className="font-mono font-semibold">{course.code}</span> ·{' '}
                            {course.name}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                            Ciclo {ROMAN_CYCLES[course.cycle - 1] ?? course.cycle} ·{' '}
                            {m.slack === 0
                              ? 'Crítico'
                              : m.slack === 1
                                ? 'En riesgo'
                                : 'Con margen'}
                          </p>
                        </button>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                        {course.credits}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums font-semibold ${
                          m.slack === 0
                            ? 'text-red-700'
                            : m.slack === 1
                              ? 'text-amber-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {m.slack}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                        {m.remainingLength}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                        {m.directDependents}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-blue-700">
                        {m.score.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {m.density.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Non-selected enabled candidates summary */}
          {recommendation.enabledCandidates.length > recommendation.selectedCourses.length && (
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
              <span className="font-medium text-slate-800">
                Postergados por tope de {config.maxCredits} créditos (
                {recommendation.enabledCandidates.length - recommendation.selectedCourses.length}):
              </span>{' '}
              <span className="font-mono">
                {recommendation.enabledCandidates
                  .filter(
                    (cand) =>
                      !recommendation.selectedCourses.some(
                        (s) => s.course.code === cand.course.code,
                      ),
                  )
                  .map((cand) => `${cand.course.code} (${cand.course.credits}cr)`)
                  .join(' · ')}
              </span>
            </div>
          )}
        </section>

        {/* Realistic Multi-Semester Graduation Roadmap */}
        <section
          aria-label="Proyección realista semestre a semestre"
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Cronograma realista hasta el egreso
              </h2>
              <p className="text-xs text-slate-600">
                Simulación iterativa aplicando el recomendador con tope de {config.maxCredits}{' '}
                créditos por ciclo.
              </p>
            </div>
            <p className="text-xs font-mono tabular-nums text-slate-700">
              Teórico: <strong>{theoreticalSemesters} sem</strong> · Realista:{' '}
              <strong className="text-blue-700">{realisticSemesters} sem</strong>
            </p>
          </div>

          {realisticRoadmap.length === 0 ? (
            <p className="text-xs text-slate-600">Todos los ciclos han sido completados.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {realisticRoadmap.map((plan) => (
                <div
                  key={plan.semesterIndex}
                  className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/50 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                    <h3 className="text-xs font-bold text-slate-900">
                      Semestre proyectado +{plan.semesterIndex}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      {plan.totalCredits} cr · {plan.courses.length} cursos
                      {plan.criticalCount > 0 ? ` · ${plan.criticalCount} crít.` : ''}
                    </span>
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {plan.courses.map((c) => (
                      <li key={c.code} className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectCourseInMap(c.code)}
                          className="truncate text-left hover:text-blue-700"
                        >
                          <span className="font-mono font-semibold text-slate-900">{c.code}</span>{' '}
                          {c.name}
                        </button>
                        <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                          {c.credits}cr
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
