import { useEffect, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import {
  buildJsonExportPayload,
  buildTextExportReport,
} from '../engine/curriculumValidator';
import type {
  CurriculumDataset,
  GraphAnalysisResult,
  PlannerConfig,
} from '../types/curriculum';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  dataset: CurriculumDataset;
  analysis: GraphAnalysisResult;
  config: PlannerConfig;
}

export function ExportModal({
  isOpen,
  onClose,
  dataset,
  analysis,
  config,
}: ExportModalProps) {
  const [format, setFormat] = useState<'txt' | 'json'>('txt');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const content =
    format === 'txt'
      ? buildTextExportReport(dataset, analysis, config)
      : buildJsonExportPayload(dataset, analysis, config);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const mime =
      format === 'txt' ? 'text/plain;charset=utf-8' : 'application/json;charset=utf-8';
    const ext = format === 'txt' ? 'txt' : 'json';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plan-matricula-${dataset.id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="export-modal-title" className="text-base font-bold text-slate-900">
              Exportar plan de matrícula y métricas
            </h2>
            <p className="text-xs text-slate-500">
              Incluye tu proyección teórica/realista, la matrícula óptima y las métricas del
              inspector algorítmico.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de exportación"
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Formato de exportación"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                aria-pressed={format === 'txt'}
                onClick={() => setFormat('txt')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  format === 'txt'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Resumen legible (.txt)
              </button>
              <button
                type="button"
                aria-pressed={format === 'json'}
                onClick={() => setFormat('json')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  format === 'json'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Datos estructurados (.json)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copied ? 'Copiado' : 'Copiar texto'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Descargar .{format}</span>
              </button>
            </div>
          </div>

          <pre className="max-h-[360px] overflow-auto p-4 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-mono text-slate-800 leading-relaxed whitespace-pre-wrap">
            {content}
          </pre>
        </div>
      </div>
    </div>
  );
}
