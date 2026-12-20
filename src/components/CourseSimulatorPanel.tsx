import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { ROMAN_CYCLES } from '../data/episUnap2021';
import type {
  Course,
  CourseStatus,
  GraphAnalysisResult,
  WhatIfSimulation,
} from '../types/curriculum';

interface CourseSimulatorPanelProps {
  courses: Course[];
  statuses: Record<string, CourseStatus>;
  analysis: GraphAnalysisResult;
  selectedCourseCode: string | null;
  whatIf: WhatIfSimulation | null;
  onSelectCourse: (code: string) => void;
  onSetCourseStatus: (code: string, status: CourseStatus) => void;
  onApprovePrerequisites: (code: string) => void;
  onSelectElective: (groupId: string, optionCode: string) => void;
  onGoToRecommender: () => void;
}

export function CourseSimulatorPanel({
  courses,
  statuses,
  analysis,
  selectedCourseCode,
  whatIf,
  onSelectCourse,
  onSetCourseStatus,
  onApprovePrerequisites,
  onSelectElective,
  onGoToRecommender,
}: CourseSimulatorPanelProps) {
  const courseMap = new Map(courses.map((c) => [c.code, c]));
  const selectedCourse = selectedCourseCode ? courseMap.get(selectedCourseCode) ?? null : null;
  const metric = selectedCourse ? analysis.courseMetrics[selectedCourse.code] : undefined;
  const status = selectedCourse ? (statuses[selectedCourse.code] ?? 'pending') : 'pending';

  return (
    <aside
      aria-label="Simulador de impacto y matrícula sugerida"
      className="w-full lg:w-[360px] xl:w-[390px] shrink-0 space-y-4"
    >
      {/* Selected Course Inspector & What-If Failure Simulator */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        {!selectedCourse ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900">
              Selecciona un curso de la malla
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Haz clic en cualquier curso para inspeccionar su holgura CPM y simular al instante
              qué sucede con tu fecha de egreso si lo desapruebas.
            </p>
          </div>
        ) : (
          <>
            {/* Course header */}
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-500">
                <span>
                  {selectedCourse.code} · Ciclo{' '}
                  {ROMAN_CYCLES[selectedCourse.cycle - 1] ?? selectedCourse.cycle} ·{' '}
                  {selectedCourse.credits} créditos
                </span>
                <span>{selectedCourse.area}</span>
              </div>
              <h2 className="mt-1 text-base font-bold text-slate-900 leading-snug">
                {selectedCourse.name}
              </h2>
            </div>

            {/* Direct status switcher */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-600">Estado del curso</p>
              <div
                role="group"
                aria-label={`Estado académico de ${selectedCourse.code}`}
                className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg"
              >
                {(
                  [
                    { id: 'pending', label: 'Pendiente' },
                    { id: 'approved', label: 'Aprobado' },
                    { id: 'failed', label: 'Desaprobado' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={status === opt.id}
                    onClick={() => onSetCourseStatus(selectedCourse.code, opt.id)}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      status === opt.id
                        ? opt.id === 'approved'
                          ? 'bg-emerald-700 text-white shadow-xs'
                          : opt.id === 'failed'
                            ? 'bg-rose-700 text-white shadow-xs'
                            : 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Elective Option Switcher when inspecting an (E) slot */}
            {selectedCourse.electiveGroup && (
              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <label
                  htmlFor={`elective-panel-${selectedCourse.electiveGroup.id}`}
                  className="block text-xs font-medium text-blue-800"
                >
                  {selectedCourse.electiveGroup.label}
                </label>
                <select
                  id={`elective-panel-${selectedCourse.electiveGroup.id}`}
                  value={selectedCourse.code}
                  onChange={(e) =>
                    onSelectElective(selectedCourse.electiveGroup!.id, e.target.value)
                  }
                  className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  {selectedCourse.electiveGroup.options.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.code} · {opt.name}
                      {opt.prerequisites.length > 0
                        ? ` (Prerreq: ${opt.prerequisites.join(', ')})`
                        : ' (Sin prerreq.)'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Prerequisites check */}
            {selectedCourse.prerequisites.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-600">Prerrequisitos</p>
                  {metric && metric.unmetPrerequisites.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onApprovePrerequisites(selectedCourse.code)}
                      className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap"
                    >
                      Aprobar cadena previa
                    </button>
                  )}
                </div>
                <div className="flex flex-col gap-1.5 text-xs font-mono">
                  {selectedCourse.prerequisites.map((preCode) => {
                    const preCourse = courseMap.get(preCode);
                    const preApproved = statuses[preCode] === 'approved';
                    return (
                      <button
                        key={preCode}
                        type="button"
                        onClick={() => onSelectCourse(preCode)}
                        className={`w-full text-left flex items-start gap-1.5 leading-snug hover:underline ${
                          preApproved ? 'text-emerald-700' : 'text-slate-700'
                        }`}
                      >
                        <span className="shrink-0">{preApproved ? '✓' : '○'}</span>
                        <span className="break-words">
                          <span className="font-semibold">{preCode}</span>
                          {preCourse && (
                            <span className="font-sans text-slate-500"> ({preCourse.name})</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CPM Mathematical Metrics */}
            {analysis.valid && metric && status !== 'approved' && (
              <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 font-mono tabular-nums">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2">
                  <p className="text-[11px] font-sans text-slate-500">Holgura h(c)</p>
                  <p
                    className={`text-sm font-bold ${
                      metric.slack === 0
                        ? 'text-red-700'
                        : metric.slack === 1
                          ? 'text-amber-700'
                          : 'text-slate-900'
                    }`}
                  >
                    {metric.slack} sem
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2">
                  <p className="text-[11px] font-sans text-slate-500">Cadena L(c)</p>
                  <p className="text-sm font-bold text-slate-900">{metric.remainingLength} sem</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2">
                  <p className="text-[11px] font-sans text-slate-500">ES / LS</p>
                  <p className="text-sm font-bold text-slate-900">
                    {metric.es} / {metric.ls}
                  </p>
                </div>
              </div>
            )}

            {/* What-If Failure Simulator */}
            {status === 'approved' ? (
              <div className="pt-3 border-t border-slate-100 bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5 text-xs text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Curso ya aprobado</p>
                  <p className="mt-0.5 text-emerald-800">
                    Este curso ya libera a sus dependientes. Cámbialo a Pendiente o Desaprobado si
                    deseas simular su impacto.
                  </p>
                </div>
              </div>
            ) : !analysis.valid ? (
              <div className="pt-3 border-t border-slate-100 bg-red-50 border border-red-200 rounded-lg p-3.5 text-xs text-red-900 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                <p>
                  El simulador requiere una malla acíclica. Corrige el ciclo circular en la pestaña
                  Integridad.
                </p>
              </div>
            ) : (
              whatIf && (
                <div
                  data-testid="what-if-panel"
                  className="pt-3 border-t border-slate-200 space-y-3"
                >
                  <h3 className="text-xs font-bold text-slate-900">
                    Simulador: ¿Qué pasa si desapruebo {selectedCourse.code}?
                  </h3>

                  {/* Verdict Banner */}
                  {whatIf.theoreticalDelay > 0 || whatIf.realisticDelay > 0 ? (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2.5">
                      <AlertTriangle
                        className="w-4 h-4 text-red-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="text-xs text-red-900">
                        <p className="font-semibold">
                          Retrasa tu graduación en +
                          {Math.max(whatIf.theoreticalDelay, whatIf.realisticDelay)}{' '}
                          {Math.max(whatIf.theoreticalDelay, whatIf.realisticDelay) === 1
                            ? 'semestre'
                            : 'semestres'}
                        </p>
                        <p className="mt-0.5 text-red-800">
                          {whatIf.theoreticalDelay > 0
                            ? 'Forma parte de tu ruta crítica (holgura cero): no existe margen de recuperación.'
                            : 'Desborda el tope de créditos en ciclos posteriores.'}
                        </p>
                      </div>
                    </div>
                  ) : metric?.slack === 1 ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5">
                      <AlertTriangle
                        className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="text-xs text-amber-900">
                        <p className="font-semibold">
                          0 semestres perdidos, pero agotas su única holgura
                        </p>
                        <p className="mt-0.5 text-amber-800">
                          Pasaría a holgura cero (ruta crítica): un fallo adicional retrasará tu
                          egreso.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-start gap-2.5">
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="text-xs text-emerald-900">
                        <p className="font-semibold">
                          Sin atraso en fecha de egreso (absorbido por holgura)
                        </p>
                        <p className="mt-0.5 text-emerald-800">
                          Tu holgura actual (h={metric?.slack ?? 0}) amortigua el impacto sin mover
                          el horizonte de graduación.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Scenario A vs Scenario B comparison */}
                  <div className="grid grid-cols-2 gap-2.5 font-mono tabular-nums">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <p className="text-[10px] font-sans text-slate-500">Escenario A</p>
                      <p className="text-xs font-sans font-semibold text-emerald-800 whitespace-nowrap">
                        Si apruebas
                      </p>
                      <p className="mt-1.5 text-xs text-slate-600">
                        Teórico:{' '}
                        <strong className="text-slate-900">{whatIf.ifPassTheoretical} sem</strong>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Realista:{' '}
                        <strong className="text-slate-900">{whatIf.ifPassRealistic} sem</strong>
                      </p>
                    </div>

                    <div
                      className={`border rounded-lg p-3 ${
                        whatIf.theoreticalDelay > 0 || whatIf.realisticDelay > 0
                          ? 'bg-red-50/60 border-red-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <p className="text-[10px] font-sans text-slate-500">Escenario B</p>
                      <p className="text-xs font-sans font-semibold text-red-800 whitespace-nowrap">
                        Si desapruebas
                      </p>
                      <p className="mt-1.5 text-xs text-slate-700">
                        Teórico:{' '}
                        <strong
                          className={
                            whatIf.theoreticalDelay > 0 ? 'text-red-700' : 'text-slate-900'
                          }
                        >
                          {whatIf.ifFailTheoretical} sem
                          {whatIf.theoreticalDelay > 0 ? ` (+${whatIf.theoreticalDelay})` : ''}
                        </strong>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-700">
                        Realista:{' '}
                        <strong
                          className={
                            whatIf.realisticDelay > 0 ? 'text-red-700' : 'text-slate-900'
                          }
                        >
                          {whatIf.ifFailRealistic} sem
                          {whatIf.realisticDelay > 0 ? ` (+${whatIf.realisticDelay})` : ''}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Downstream blocked courses */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-600">
                      Dependientes bloqueados ({whatIf.directBlockedCourses.length} directos ·{' '}
                      {whatIf.cascadeBlockedCount} en cascada)
                    </p>
                    {whatIf.directBlockedCourses.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Ningún curso pendiente depende directamente de {selectedCourse.code}.
                      </p>
                    ) : (
                      <ul className="space-y-1">
                        {whatIf.directBlockedCourses.map((dep) => (
                          <li key={dep.code}>
                            <button
                              type="button"
                              onClick={() => onSelectCourse(dep.code)}
                              className="w-full text-left flex items-start justify-between gap-2 text-xs py-1.5 px-2 rounded hover:bg-slate-100 transition-colors"
                            >
                              <span className="text-slate-800 leading-snug break-words">
                                <span className="font-mono font-semibold text-slate-900">
                                  {dep.code}
                                </span>{' '}
                                {dep.name}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 shrink-0 pt-0.5">
                                C{ROMAN_CYCLES[dep.cycle - 1] ?? dep.cycle}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )
            )}
          </>
        )}
      </div>

      {/* Compact Next-Cycle Recommender Preview */}
      {analysis.valid && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Matrícula sugerida (próximo ciclo)
            </h3>
            <span className="text-xs font-mono tabular-nums text-blue-700 font-semibold">
              {analysis.recommendation.totalCredits} cr
            </span>
          </div>

          {analysis.recommendation.selectedCourses.length === 0 ? (
            <p className="text-xs text-slate-600">
              Has completado todos los cursos de la malla curricular.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {analysis.recommendation.selectedCourses.map(({ course, metrics: m }) => (
                <li key={course.code}>
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course.code)}
                    className="w-full py-2 flex items-start justify-between gap-2 text-left hover:bg-slate-50 rounded px-1 -mx-1 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-900 leading-snug break-words">
                        <span className="font-mono font-semibold">{course.code}</span> ·{' '}
                        {course.name}
                      </p>
                      <p className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
                        {course.credits} cr · h={m.slack} · P={m.score.toFixed(1)}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-medium shrink-0 pt-0.5 ${
                        m.slack === 0
                          ? 'text-red-700'
                          : m.slack === 1
                            ? 'text-amber-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {m.slack === 0 ? 'Crítico' : m.slack === 1 ? 'Riesgo' : 'Margen'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={onGoToRecommender}
            className="w-full py-2 px-3 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>Ajustar pesos y ver cronograma realista</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </aside>
  );
}
