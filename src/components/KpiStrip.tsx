import type { GraphAnalysisResult } from '../types/curriculum';

interface KpiStripProps {
  analysis: GraphAnalysisResult;
  maxCredits: number;
}

export function KpiStrip({ analysis, maxCredits }: KpiStripProps) {
  const { summary, theoreticalSemesters, realisticSemesters, valid } = analysis;
  const progressPct =
    summary.totalCredits > 0
      ? Math.round((summary.approvedCredits / summary.totalCredits) * 100)
      : 0;
  const creditGap = Math.max(0, realisticSemesters - theoreticalSemesters);

  return (
    <section
      aria-label="Indicadores de proyección de egreso"
      className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
    >
      <div className="p-4 sm:p-5">
        <p className="text-xs font-medium text-slate-500">Egreso teórico (grafo)</p>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {valid ? theoreticalSemesters : '—'}
          </span>
          <span className="text-sm text-slate-600">
            {valid ? (theoreticalSemesters === 1 ? 'semestre' : 'semestres') : 'ciclo detectado'}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Cota inferior por cadena de prerrequisitos
        </p>
      </div>

      <div className="p-4 sm:p-5">
        <p className="text-xs font-medium text-slate-500">
          Egreso realista ({maxCredits} cr/ciclo)
        </p>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-blue-700 font-mono tabular-nums">
            {valid ? realisticSemesters : '—'}
          </span>
          <span className="text-sm text-slate-600">
            {valid ? (realisticSemesters === 1 ? 'semestre' : 'semestres') : 'bloqueado'}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {valid
            ? creditGap > 0
              ? `+${creditGap} ${creditGap === 1 ? 'semestre adicional' : 'semestres adicionales'} por tope de créditos`
              : 'Alineado con la cota teórica actual'
            : 'Corrige la dependencia circular'}
        </p>
      </div>

      <div className="p-4 sm:p-5">
        <p className="text-xs font-medium text-slate-500">Avance curricular</p>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {summary.approvedCredits}
          </span>
          <span className="text-sm text-slate-500 font-mono tabular-nums">
            / {summary.totalCredits} cr ({progressPct}%)
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
          {summary.approvedCourses} de {summary.totalCourses} cursos aprobados
          {summary.failedCourses > 0 ? ` · ${summary.failedCourses} desaprob.` : ''}
        </p>
      </div>

      <div className="p-4 sm:p-5">
        <p className="text-xs font-medium text-slate-500">Mapa de calor por holgura</p>
        <div className="mt-1.5 flex items-baseline gap-3 font-mono tabular-nums">
          <span className="text-lg font-bold text-red-700">
            {valid ? summary.criticalCount : '—'}{' '}
            <span className="text-xs font-sans font-medium text-red-700">críticos</span>
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-lg font-bold text-amber-700">
            {valid ? summary.warningCount : '—'}{' '}
            <span className="text-xs font-sans font-medium text-amber-700">en riesgo</span>
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
          {valid
            ? `${summary.enabledCount} habilitados ahora · ${summary.safeCount} con margen`
            : 'Recálculo pausado por ciclo circular'}
        </p>
      </div>
    </section>
  );
}
