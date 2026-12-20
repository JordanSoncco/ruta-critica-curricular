import { CheckCircle2, ChevronDown, ChevronUp, Cpu, AlertTriangle } from 'lucide-react';
import type { AlgorithmTelemetry, GraphAnalysisResult } from '../types/curriculum';

interface AlgorithmInspectorProps {
  analysis: GraphAnalysisResult;
  mode: 'drawer' | 'full';
  isOpen?: boolean;
  onToggleOpen?: () => void;
}

function InspectorMetricsBody({
  telemetry,
  valid,
}: {
  telemetry: AlgorithmTelemetry;
  valid: boolean;
}) {
  const { bellmanFord, topoDp, backtracking } = telemetry;

  const bfVsTopoRatio =
    topoDp.operations > 0 ? (bellmanFord.relaxations / topoDp.operations).toFixed(1) : '—';
  const visitedBarWidth =
    backtracking.bruteForceNodes > 0
      ? Math.max(2, Math.min(100, (backtracking.visitedNodes / backtracking.bruteForceNodes) * 100))
      : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Pillar 1: Bellman-Ford (-1) vs Topological Sort + DP */}
      <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-slate-900">
              Camino más largo y holgura CPM: Bellman-Ford (-1) vs. Orden Topológico + DP
            </h3>
            <p className="text-[11px] font-mono tabular-nums text-slate-500">
              Subgrafo activo: V={bellmanFord.vertices} cursos · E={bellmanFord.edges} aristas
            </p>
          </div>
          {topoDp.exactMatchWithBellmanFord ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Coincidencia exacta
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 shrink-0">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              Discrepancia
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                <th className="py-2 px-4 font-medium">Algoritmo</th>
                <th className="py-2 px-3 font-medium">Complejidad</th>
                <th className="py-2 px-3 text-right font-medium">Operaciones</th>
                <th className="py-2 px-3 text-right font-medium">Tiempo</th>
                <th className="py-2 px-4 text-right font-medium">Resultado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              <tr>
                <td className="py-2.5 px-4 font-sans font-medium text-slate-900">
                  Bellman-Ford (2 pasadas, peso -1)
                </td>
                <td className="py-2.5 px-3 text-slate-600">O(V · E)</td>
                <td className="py-2.5 px-3 text-right text-slate-900">
                  {bellmanFord.relaxations.toLocaleString()} relaj.
                </td>
                <td className="py-2.5 px-3 text-right text-slate-700">
                  {bellmanFord.timeMs.toFixed(3)} ms
                </td>
                <td className="py-2.5 px-4 text-right font-semibold text-slate-900">
                  {valid ? `${bellmanFord.theoreticalSemesters} sem` : 'Ciclo'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-sans font-medium text-slate-900">
                  Orden Topológico (Kahn) + DP
                </td>
                <td className="py-2.5 px-3 text-slate-600">O(V + E)</td>
                <td className="py-2.5 px-3 text-right text-emerald-700 font-semibold">
                  {topoDp.operations.toLocaleString()} iter.
                </td>
                <td className="py-2.5 px-3 text-right text-slate-700">
                  {topoDp.timeMs.toFixed(3)} ms
                </td>
                <td className="py-2.5 px-4 text-right font-semibold text-slate-900">
                  {valid ? `${topoDp.theoreticalSemesters} sem` : 'Ciclo'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-600">
          Bellman-Ford ejecutó <strong className="font-mono text-slate-900">{bfVsTopoRatio}x</strong>{' '}
          más comprobaciones de aristas que Orden Topológico + DP, produciendo exactamente las
          mismas holguras h(c) y la misma cota teórica de egreso.
        </div>
      </div>

      {/* Pillar 2: Backtracking with Intelligent Pruning vs Brute Force */}
      <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-slate-900">
              Recomendador de matrícula: Backtracking con poda vs. Fuerza Bruta
            </h3>
            <p className="text-[11px] font-mono tabular-nums text-slate-500">
              Cursos habilitados n={backtracking.enabledCoursesCount} ·{' '}
              {Math.pow(2, backtracking.enabledCoursesCount).toLocaleString()} combinaciones (hojas, 2^n)
            </p>
          </div>
          {backtracking.exactMatchWithBruteForce === true && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Óptimo verificado
            </span>
          )}
        </div>

        <div className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono tabular-nums">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <p className="text-[11px] font-sans text-slate-500">Nodos visitados (Backtracking)</p>
              <p className="text-sm font-bold text-blue-700">
                {backtracking.visitedNodes.toLocaleString()} nodos
              </p>
              <p className="text-[10px] text-slate-500">
                {backtracking.timeMs.toFixed(3)} ms
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <p className="text-[11px] font-sans text-slate-500">Ramas podadas</p>
              <p className="text-sm font-bold text-slate-900">
                {backtracking.totalPruned.toLocaleString()} podas
              </p>
              <p className="text-[10px] text-slate-500">
                {backtracking.prunedByCredits} créd · {backtracking.prunedByBound} cota
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <p className="text-[11px] font-sans text-slate-500">
                Fuerza bruta {!backtracking.bruteForceEvaluated ? '(teór.)' : '(árbol completo)'}
              </p>
              <p
                data-testid="brute-force-nodes-label"
                className="text-sm font-bold text-slate-900 leading-snug"
              >
                {backtracking.bruteForceNodes.toLocaleString()}{' '}
                <span className="font-sans text-[11px] font-semibold text-slate-700">
                  nodos del árbol (2^(n+1) - 1)
                </span>
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {backtracking.bruteForceTimeMs !== null
                  ? `${backtracking.bruteForceTimeMs.toFixed(3)} ms · frente a ${Math.pow(2, backtracking.enabledCoursesCount).toLocaleString()} hojas (2^n)`
                  : `n > 18 · frente a ${Math.pow(2, backtracking.enabledCoursesCount).toLocaleString()} hojas (2^n)`}
              </p>
            </div>
          </div>

          {/* Visual pruning bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-600">Reducción del árbol explorado (nodos internos + hojas)</span>
              <span className="font-mono tabular-nums font-bold text-emerald-700">
                {backtracking.reductionPercent.toFixed(2)}% podado
              </span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-700 rounded-full transition-all duration-150"
                style={{ width: `${visitedBarWidth}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Referencia: un árbol binario de decisión de profundidad n={backtracking.enabledCoursesCount} tiene{' '}
              <strong className="font-mono text-slate-700">
                {Math.pow(2, backtracking.enabledCoursesCount).toLocaleString()} combinaciones (hojas, 2^n)
              </strong>{' '}
              y{' '}
              <strong className="font-mono text-slate-700">
                {backtracking.bruteForceNodes.toLocaleString()} nodos del árbol (2^(n+1) - 1)
              </strong>{' '}
              en total al contar las llamadas recursivas internas.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AlgorithmInspector({
  analysis,
  mode,
  isOpen = false,
  onToggleOpen,
}: AlgorithmInspectorProps) {
  const { telemetry, valid } = analysis;

  if (mode === 'full') {
    return (
      <section aria-label="Inspector algorítmico en tiempo real" className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-bold text-slate-900">
            Inspector Algorítmico en Tiempo Real (Unidad II)
          </h2>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed max-w-3xl">
            Cada interacción en la malla o en los pesos del recomendador ejecuta de manera real los
            algoritmos sobre el grafo actual y contrasta sus operaciones y resultados exactos sin
            valores simulados.
          </p>
        </div>

        <InspectorMetricsBody telemetry={telemetry} valid={valid} />
      </section>
    );
  }

  // Collapsible live inspector panel at the bottom of the Malla workspace
  return (
    <section
      aria-label="Panel desplegable del inspector algorítmico"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggleOpen}
        className="w-full px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <Cpu className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
          <span className="text-sm font-bold text-slate-900">
            Inspector Algorítmico en Tiempo Real
          </span>
          <span className="hidden md:inline text-xs font-mono tabular-nums text-slate-500">
            · BF {telemetry.bellmanFord.relaxations} relaj. ({telemetry.bellmanFord.timeMs.toFixed(3)} ms)
            · Topo {telemetry.topoDp.operations} iter.
            · Backtracking {telemetry.backtracking.visitedNodes} nodos ({telemetry.backtracking.reductionPercent.toFixed(1)}% poda)
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 whitespace-nowrap shrink-0">
          <span>{isOpen ? 'Ocultar métricas' : 'Ver métricas en vivo'}</span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {isOpen && (
        <div className="p-5 pt-4 border-t border-slate-200 bg-slate-50/50">
          <InspectorMetricsBody telemetry={telemetry} valid={valid} />
        </div>
      )}
    </section>
  );
}
