import { GraduationCap, Trash2, Upload } from 'lucide-react';
import type { CurriculumDataset } from '../types/curriculum';

interface ProgramSelectorBarProps {
  careers: CurriculumDataset[];
  activeCareer: CurriculumDataset;
  totalCredits: number;
  totalCycles: number;
  onSelectCareer: (careerId: string) => void;
  onOpenImportCareer: () => void;
  onDeleteCustomCareer: (careerId: string) => void;
}

export function ProgramSelectorBar({
  careers,
  activeCareer,
  totalCredits,
  totalCycles,
  onSelectCareer,
  onOpenImportCareer,
  onDeleteCustomCareer,
}: ProgramSelectorBarProps) {
  const versionText =
    activeCareer.planVersion ?? `${activeCareer.planPeriod} · ${totalCredits} cr`;

  return (
    <section
      aria-label="Selector de escuela profesional y versión del plan"
      className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 shrink-0">
          <GraduationCap className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <label htmlFor="career-program-select" className="whitespace-nowrap">
            Escuela Profesional / Plan de Estudios:
          </label>
        </div>

        <select
          id="career-program-select"
          value={activeCareer.id}
          onChange={(e) => {
            if (e.target.value === '__import_json__') {
              onOpenImportCareer();
              return;
            }
            onSelectCareer(e.target.value);
          }}
          className="h-9 max-w-full sm:max-w-md px-3 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          {careers.map((career) => (
            <option key={career.id} value={career.id}>
              {career.name}
            </option>
          ))}
          <option value="__import_json__">+ Cargar otra carrera desde JSON…</option>
        </select>

        {!activeCareer.isOfficial && (
          <button
            type="button"
            onClick={() => onDeleteCustomCareer(activeCareer.id)}
            aria-label={`Eliminar plan personalizado ${activeCareer.name}`}
            className="h-9 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Quitar</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <div
          data-testid="plan-version-label"
          className="text-slate-600 font-mono tabular-nums whitespace-nowrap"
        >
          <span className="font-sans font-medium text-slate-500">Versión del plan:</span>{' '}
          <strong className="font-semibold text-slate-900">{versionText}</strong>{' '}
          <span aria-hidden="true">·</span> {totalCycles} ciclos
        </div>

        <button
          type="button"
          onClick={onOpenImportCareer}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Cargar carrera (JSON)</span>
        </button>
      </div>
    </section>
  );
}
