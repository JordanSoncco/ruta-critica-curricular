import { Download, Upload } from 'lucide-react';

export type AppView = 'malla' | 'recomendador' | 'integridad' | 'inspector';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenImportJson: () => void;
  onOpenExport: () => void;
  hasCycleError: boolean;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'malla', label: 'Malla' },
  { id: 'recomendador', label: 'Recomendador' },
  { id: 'integridad', label: 'Integridad' },
  { id: 'inspector', label: 'Inspector' },
];

export function TopBar({
  activeView,
  onSelectView,
  onOpenImportJson,
  onOpenExport,
  hasCycleError,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('malla')}
          className="font-bold text-base sm:text-lg tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Ruta Crítica EPIS
        </button>

        {/* Zone 2 (Desktop): Clean single-line navigation links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const showCycleAlert = item.id === 'integridad' && hasCycleError;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectView(item.id)}
                className={`relative px-2 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded ${
                  isActive
                    ? 'text-blue-700'
                    : showCycleAlert
                      ? 'text-red-700 hover:text-red-800'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {showCycleAlert && <span className="ml-1 font-mono text-xs">(Error)</span>}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 -bottom-[13px] h-0.5 bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Discrete JSON import shortcut + Primary export action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenImportJson}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Upload className="w-3.5 h-3.5 shrink-0 text-slate-500" aria-hidden="true" />
            <span className="hidden sm:inline">Cargar otra malla (JSON)</span>
            <span className="sm:hidden">JSON</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            <span>Exportar Plan</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip (keeps total sticky height ~96px, <=11.5% of 844px viewport) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden border-t border-slate-100 px-3 flex items-center justify-between gap-1 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          const showCycleAlert = item.id === 'integridad' && hasCycleError;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectView(item.id)}
              className={`relative px-2.5 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'text-blue-700'
                  : showCycleAlert
                    ? 'text-red-700'
                    : 'text-slate-600'
              }`}
            >
              {item.label}
              {showCycleAlert ? ' (!)' : ''}
              {isActive && (
                <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-0.5 bg-blue-700" />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
