import { useState, type ChangeEvent } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Download,
  FileJson,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEMO_CYCLE_PRESETS, EPIS_UNAP_2021_DATASET } from '../data/episUnap2021';
import { validateCurriculumJson } from '../engine/curriculumValidator';
import type {
  Course,
  CurriculumDataset,
  EdgeMutation,
  GraphAnalysisResult,
} from '../types/curriculum';

interface IntegrityViewProps {
  dataset: CurriculumDataset;
  courses: Course[];
  analysis: GraphAnalysisResult;
  edgeMutations: EdgeMutation[];
  onAddEdgeMutation: (mutation: EdgeMutation) => void;
  onRemoveEdgeMutation: (id: string) => void;
  onClearEdgeMutations: () => void;
  onLoadDataset: (dataset: CurriculumDataset) => void;
  onRestoreOfficialDataset: () => void;
}

export function IntegrityView({
  dataset,
  courses,
  analysis,
  edgeMutations,
  onAddEdgeMutation,
  onRemoveEdgeMutation,
  onClearEdgeMutations,
  onLoadDataset,
  onRestoreOfficialDataset,
}: IntegrityViewProps) {
  const [fromCode, setFromCode] = useState(courses[courses.length - 1]?.code ?? '');
  const [toCode, setToCode] = useState(courses[0]?.code ?? '');
  const [jsonInput, setJsonInput] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const { cycleDetection } = analysis;
  const sortedCourses = [...courses].sort(
    (a, b) => a.cycle - b.cycle || a.code.localeCompare(b.code),
  );

  const handleAddCustomEdge = () => {
    if (!fromCode || !toCode) return;
    const mutation: EdgeMutation = {
      id: `custom-${fromCode}-${toCode}-${Date.now()}`,
      from: fromCode,
      to: toCode,
      label: `Dependencia de prueba: ${fromCode} → ${toCode}`,
    };
    onAddEdgeMutation(mutation);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setJsonInput(content);
      setImportErrors([]);
      setImportWarnings([]);
      setImportSuccess(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleValidateAndImport = () => {
    setImportSuccess(null);
    if (!jsonInput.trim()) {
      setImportErrors(['Pega un contenido JSON o selecciona un archivo .json antes de importar.']);
      setImportWarnings([]);
      return;
    }

    const result = validateCurriculumJson(jsonInput);
    setImportErrors(result.errors);
    setImportWarnings(result.warnings);

    if (result.ok && result.dataset) {
      onLoadDataset(result.dataset);
      setImportSuccess(
        `Malla "${result.dataset.name}" cargada con ${result.dataset.courses.length} cursos.`,
      );
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${dataset.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Integrity Status Banner */}
      <section
        aria-label="Estado de integridad del grafo curricular"
        className={`rounded-xl border p-5 ${
          cycleDetection.hasCycle
            ? 'bg-red-50 border-red-300 text-red-950'
            : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {cycleDetection.hasCycle ? (
              <AlertOctagon className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CheckCircle2
                className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <div className="space-y-1">
              <h2 className="text-base font-bold">
                {cycleDetection.hasCycle
                  ? 'Error de integridad curricular: prerrequisitos circulares detectados'
                  : 'Malla curricular íntegra (Grafo Dirigido Acíclico válido)'}
              </h2>
              {cycleDetection.hasCycle ? (
                <>
                  <p className="text-xs text-red-900">
                    Un bucle de prerrequisitos hace matemáticamente imposible cursar y aprobar las
                    asignaturas involucradas. Detectado por:{' '}
                    <strong>
                      {cycleDetection.detectedByBellmanFord ? 'Bellman-Ford (ciclo negativo)' : ''}
                      {cycleDetection.detectedByBellmanFord && cycleDetection.detectedByTopoDfs
                        ? ' y '
                        : ''}
                      {cycleDetection.detectedByTopoDfs ? 'Orden Topológico / DFS' : ''}
                    </strong>
                    .
                  </p>
                  {cycleDetection.cyclePath.length > 0 && (
                    <p
                      data-testid="detected-cycle-path"
                      className="mt-2 inline-block bg-white border border-red-200 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold text-red-800"
                    >
                      Ciclo detectado: {cycleDetection.cyclePath.join(' → ')}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs text-emerald-900">
                  Verificado simultáneamente mediante Bellman-Ford con pesos -1 (sin ciclos
                  negativos) y algoritmo de Kahn / DFS sobre los {courses.length} cursos de{' '}
                  {dataset.name}.
                </p>
              )}
            </div>
          </div>

          {edgeMutations.length > 0 && (
            <button
              type="button"
              onClick={onClearEdgeMutations}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restaurar malla válida</span>
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left: Cycle Testing Laboratory */}
        <section
          aria-label="Laboratorio de pruebas de prerrequisitos circulares"
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-5"
        >
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Modo de prueba de ciclos circulares
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Inyecta dependencias circulares temporales sin alterar la malla base para comprobar
              cómo Bellman-Ford y DFS detectan errores de diseño curricular incluso en ramas
              desconectadas.
            </p>
          </div>

          {/* Preset cycle buttons */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Casos de prueba predefinidos</p>
            <div className="space-y-2">
              {DEMO_CYCLE_PRESETS.map((preset) => {
                const alreadyAdded = edgeMutations.some((m) => m.id === preset.id);
                return (
                  <div
                    key={preset.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900">{preset.label}</p>
                      <p className="text-[11px] font-mono text-slate-500">
                        Arista añadida: {preset.from} como prerrequisito de {preset.to}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => onAddEdgeMutation(preset)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        alreadyAdded
                          ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          : 'bg-red-700 text-white hover:bg-red-800'
                      }`}
                    >
                      {alreadyAdded ? 'Activo' : 'Inyectar ciclo'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Custom Edge Injector */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <p className="text-xs font-semibold text-slate-700">
              Crear dependencia de prueba personalizada
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="edge-from" className="block text-[11px] font-medium text-slate-600">
                  Prerrequisito (origen)
                </label>
                <select
                  id="edge-from"
                  value={fromCode}
                  onChange={(e) => setFromCode(e.target.value)}
                  className="mt-1 w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg font-mono text-slate-900"
                >
                  {sortedCourses.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="edge-to" className="block text-[11px] font-medium text-slate-600">
                  Curso dependiente (destino)
                </label>
                <select
                  id="edge-to"
                  value={toCode}
                  onChange={(e) => setToCode(e.target.value)}
                  className="mt-1 w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg font-mono text-slate-900"
                >
                  {sortedCourses.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAddCustomEdge}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Agregar arista de prueba</span>
            </button>
          </div>

          {/* Active test mutations */}
          {edgeMutations.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Dependencias de prueba activas ({edgeMutations.length})
              </p>
              <ul className="space-y-1.5">
                {edgeMutations.map((mut) => (
                  <li
                    key={mut.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 bg-red-50/70 border border-red-200 rounded-lg text-xs"
                  >
                    <span className="font-mono text-red-900 truncate">{mut.label}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveEdgeMutation(mut.id)}
                      aria-label={`Eliminar arista de prueba ${mut.from} a ${mut.to}`}
                      className="text-red-700 hover:text-red-900 p-1 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Right: JSON Curriculum Importer / Portability */}
        <section
          id="json-importer-section"
          aria-label="Importador y adaptador de mallas JSON"
          className="scroll-mt-24 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <FileJson className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <h3 className="text-base font-bold text-slate-900">
                  Importador de malla curricular (JSON)
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Adapta la aplicación a cualquier otra escuela profesional de la UNAP o universidad
                cargando un archivo JSON estructurado.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Descargar JSON actual</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Seleccionar archivo .json</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>

            {dataset.id !== EPIS_UNAP_2021_DATASET.id && (
              <button
                type="button"
                onClick={onRestoreOfficialDataset}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Volver a EPIS–UNAP (Plan Oficial 240 cr)</span>
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="json-curriculum-input" className="block text-xs font-medium text-slate-700">
              Contenido JSON de la malla
            </label>
            <textarea
              id="json-curriculum-input"
              rows={8}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='{"name": "Escuela Profesional...", "courses": [{"code": "MAT101", "name": "Cálculo I", "cycle": 1, "credits": 4, "area": "General", "prerequisites": []}]}'
              className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleValidateAndImport}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
            >
              Validar y cargar malla
            </button>
            <span className="text-[11px] text-slate-500">
              Malla activa: <strong className="text-slate-800">{dataset.name}</strong> (
              {dataset.courses.length} cursos)
            </span>
          </div>

          {importErrors.length > 0 && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-1 text-xs text-red-900"
            >
              <p className="font-semibold">Errores de validación:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {importErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {importWarnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1 text-xs text-amber-900">
              <p className="font-semibold">Advertencias:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {importWarnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {importSuccess && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-900 font-medium">
              {importSuccess}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
