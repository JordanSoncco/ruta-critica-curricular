import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';
import {
  DEFAULT_PLANNER_CONFIG,
  EPIS_UNAP_2021_DATASET,
  ROMAN_CYCLES,
  resolveElectiveCourses,
} from './data/episUnap2021';
import { applyEdgeMutations } from './engine/graphAlgorithms';
import { analyzeCurriculum, simulateWhatIfFailure } from './engine/recommender';
import { TopBar, type AppView } from './components/TopBar';
import { ProgramSelectorBar } from './components/ProgramSelectorBar';
import { KpiStrip } from './components/KpiStrip';
import { CurriculumMap } from './components/CurriculumMap';
import { CourseSimulatorPanel } from './components/CourseSimulatorPanel';
import { RecommenderView } from './components/RecommenderView';
import { IntegrityView } from './components/IntegrityView';
import { AlgorithmInspector } from './components/AlgorithmInspector';
import { ExportModal } from './components/ExportModal';
import type {
  CourseStatus,
  CurriculumDataset,
  EdgeMutation,
  PlannerConfig,
} from './types/curriculum';

const STORAGE_STATUSES_KEY = 'epis_unap_statuses_by_career_v2';
const STORAGE_CONFIG_KEY = 'epis_unap_config_v2';
const STORAGE_CUSTOM_CAREERS_KEY = 'epis_unap_custom_careers_v2';
const STORAGE_ACTIVE_CAREER_KEY = 'epis_unap_active_career_v2';
const STORAGE_ELECTIVES_KEY = 'epis_unap_electives_by_career_v2';

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('malla');
  const [customCareers, setCustomCareers] = useState<CurriculumDataset[]>(() =>
    readStoredJson<CurriculumDataset[]>(STORAGE_CUSTOM_CAREERS_KEY, []),
  );
  const [activeCareerId, setActiveCareerId] = useState<string>(() =>
    readStoredJson<string>(STORAGE_ACTIVE_CAREER_KEY, EPIS_UNAP_2021_DATASET.id),
  );
  const [statusesByCareer, setStatusesByCareer] = useState<
    Record<string, Record<string, CourseStatus>>
  >(() => readStoredJson<Record<string, Record<string, CourseStatus>>>(STORAGE_STATUSES_KEY, {}));
  const [electivesByCareer, setElectivesByCareer] = useState<
    Record<string, Record<string, string>>
  >(() => readStoredJson<Record<string, Record<string, string>>>(STORAGE_ELECTIVES_KEY, {}));
  const [config, setConfig] = useState<PlannerConfig>(() =>
    readStoredJson<PlannerConfig>(STORAGE_CONFIG_KEY, DEFAULT_PLANNER_CONFIG),
  );
  const [edgeMutations, setEdgeMutations] = useState<EdgeMutation[]>([]);
  const [selectedCourseCode, setSelectedCourseCode] = useState<string | null>('SIS201');
  const [inspectorDrawerOpen, setInspectorDrawerOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const careers = useMemo(
    () => [EPIS_UNAP_2021_DATASET, ...customCareers],
    [customCareers],
  );

  const dataset = useMemo(
    () => careers.find((c) => c.id === activeCareerId) ?? EPIS_UNAP_2021_DATASET,
    [careers, activeCareerId],
  );

  const statuses = useMemo(
    () => statusesByCareer[dataset.id] ?? {},
    [statusesByCareer, dataset.id],
  );

  const selectedElectives = useMemo(
    () => electivesByCareer[dataset.id] ?? {},
    [electivesByCareer, dataset.id],
  );

  const setStatuses = useCallback(
    (
      updater:
        | Record<string, CourseStatus>
        | ((prev: Record<string, CourseStatus>) => Record<string, CourseStatus>),
    ) => {
      setStatusesByCareer((all) => {
        const current = all[dataset.id] ?? {};
        const next = typeof updater === 'function' ? updater(current) : updater;
        return { ...all, [dataset.id]: next };
      });
    },
    [dataset.id],
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_STATUSES_KEY, JSON.stringify(statusesByCareer));
    } catch {
      // Ignore storage quota issues in private browsing
    }
  }, [statusesByCareer]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ELECTIVES_KEY, JSON.stringify(electivesByCareer));
    } catch {
      // Ignore
    }
  }, [electivesByCareer]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore
    }
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CUSTOM_CAREERS_KEY, JSON.stringify(customCareers));
    } catch {
      // Ignore
    }
  }, [customCareers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ACTIVE_CAREER_KEY, JSON.stringify(activeCareerId));
    } catch {
      // Ignore
    }
  }, [activeCareerId]);

  const resolvedCourses = useMemo(
    () => resolveElectiveCourses(dataset.courses, selectedElectives),
    [dataset.courses, selectedElectives],
  );

  const effectiveCourses = useMemo(
    () => applyEdgeMutations(resolvedCourses, edgeMutations),
    [resolvedCourses, edgeMutations],
  );

  const totalCycles = useMemo(
    () => Math.max(1, ...effectiveCourses.map((c) => c.cycle)),
    [effectiveCourses],
  );

  const analysis = useMemo(
    () => analyzeCurriculum(effectiveCourses, statuses, config),
    [effectiveCourses, statuses, config],
  );

  // Ensure a meaningful course stays selected when switching datasets
  const activeSelectedCode = useMemo(() => {
    if (selectedCourseCode && effectiveCourses.some((c) => c.code === selectedCourseCode)) {
      return selectedCourseCode;
    }
    return analysis.criticalPath[0] ?? effectiveCourses[0]?.code ?? null;
  }, [selectedCourseCode, effectiveCourses, analysis.criticalPath]);

  const whatIf = useMemo(() => {
    if (!activeSelectedCode || !analysis.valid) return null;
    return simulateWhatIfFailure(effectiveCourses, statuses, config, activeSelectedCode);
  }, [effectiveCourses, statuses, config, activeSelectedCode, analysis.valid]);

  const handleCycleStatus = useCallback(
    (code: string) => {
      setStatuses((prev) => {
        const curr = prev[code] ?? 'pending';
        const next: CourseStatus =
          curr === 'pending' ? 'approved' : curr === 'approved' ? 'failed' : 'pending';
        return { ...prev, [code]: next };
      });
    },
    [setStatuses],
  );

  const handleSetCourseStatus = useCallback(
    (code: string, nextStatus: CourseStatus) => {
      setStatuses((prev) => ({ ...prev, [code]: nextStatus }));
    },
    [setStatuses],
  );

  const handleSelectElective = useCallback(
    (groupId: string, newCode: string) => {
      const slotCourse = dataset.courses.find((c) => c.electiveGroup?.id === groupId);
      const oldCodes = slotCourse?.electiveGroup?.options.map((o) => o.code) ?? [];

      setElectivesByCareer((all) => ({
        ...all,
        [dataset.id]: { ...(all[dataset.id] ?? {}), [groupId]: newCode },
      }));

      // Preserve existing status when switching among the 3 elective options
      setStatuses((prev) => {
        const existingCode = oldCodes.find((code) => prev[code] && prev[code] !== 'pending');
        if (!existingCode || existingCode === newCode) return prev;
        const next = { ...prev };
        next[newCode] = prev[existingCode];
        delete next[existingCode];
        return next;
      });

      if (selectedCourseCode && oldCodes.includes(selectedCourseCode)) {
        setSelectedCourseCode(newCode);
      }

      const opt = slotCourse?.electiveGroup?.options.find((o) => o.code === newCode);
      if (opt) {
        showToast(`Electivo actualizado a ${opt.code}: ${opt.name}`);
      }
    },
    [dataset.courses, dataset.id, selectedCourseCode, setStatuses, showToast],
  );

  const handleToggleCycleApproved = useCallback(
    (cycleNum: number) => {
      const cycleCourses = effectiveCourses.filter((c) => c.cycle === cycleNum);
      const allApproved = cycleCourses.every((c) => statuses[c.code] === 'approved');
      setStatuses((prev) => {
        const next = { ...prev };
        for (const c of cycleCourses) {
          next[c.code] = allApproved ? 'pending' : 'approved';
        }
        return next;
      });
      const roman = ROMAN_CYCLES[cycleNum - 1] ?? String(cycleNum);
      showToast(
        allApproved
          ? `Ciclo ${roman} marcado como pendiente.`
          : `Ciclo ${roman} marcado como aprobado (${cycleCourses.length} cursos).`,
      );
    },
    [effectiveCourses, statuses, showToast],
  );

  const handleApproveUpToCycle = useCallback(
    (targetCycle: number) => {
      setStatuses((prev) => {
        const next = { ...prev };
        for (const c of effectiveCourses) {
          if (c.cycle <= targetCycle) {
            next[c.code] = 'approved';
          }
        }
        return next;
      });
      // Automatically focus the next critical enabled course
      const nextCritical = effectiveCourses.find(
        (c) => c.cycle === targetCycle + 1 && c.prerequisites.every((p) => {
          const pre = effectiveCourses.find((x) => x.code === p);
          return !pre || pre.cycle <= targetCycle;
        }),
      );
      if (nextCritical) setSelectedCourseCode(nextCritical.code);
      const roman = ROMAN_CYCLES[targetCycle - 1] ?? String(targetCycle);
      showToast(`Cursos aprobados hasta el Ciclo ${roman}.`);
    },
    [effectiveCourses, showToast],
  );

  const handleApprovePrerequisites = useCallback(
    (code: string) => {
      const courseMap = new Map(effectiveCourses.map((c) => [c.code, c]));
      const toApprove = new Set<string>();
      const queue = [...(courseMap.get(code)?.prerequisites ?? [])];
      while (queue.length > 0) {
        const curr = queue.shift()!;
        if (toApprove.has(curr)) continue;
        toApprove.add(curr);
        const c = courseMap.get(curr);
        if (c) {
          for (const p of c.prerequisites) {
            if (!toApprove.has(p)) queue.push(p);
          }
        }
      }
      setStatuses((prev) => {
        const next = { ...prev };
        toApprove.forEach((p) => {
          next[p] = 'approved';
        });
        return next;
      });
      showToast(`Cadena previa de ${code} aprobada (${toApprove.size} cursos).`);
    },
    [effectiveCourses, showToast],
  );

  const handleResetAll = useCallback(() => {
    setStatuses({});
    setSelectedCourseCode(effectiveCourses[0]?.code ?? null);
    showToast('Historial académico reiniciado.');
  }, [effectiveCourses, showToast]);

  const handleApproveRecommendedCycle = useCallback(() => {
    const recCourses = analysis.recommendation.selectedCourses;
    if (recCourses.length === 0) return;
    setStatuses((prev) => {
      const next = { ...prev };
      for (const item of recCourses) {
        next[item.course.code] = 'approved';
      }
      return next;
    });
    showToast(`Se aprobaron ${recCourses.length} cursos de la matrícula recomendada.`);
  }, [analysis.recommendation.selectedCourses, showToast]);

  const handleLoadDataset = useCallback(
    (nextDataset: CurriculumDataset) => {
      setCustomCareers((prev) => {
        const filtered = prev.filter((c) => c.id !== nextDataset.id);
        return [...filtered, nextDataset];
      });
      setActiveCareerId(nextDataset.id);
      setEdgeMutations([]);
      setSelectedCourseCode(nextDataset.courses[0]?.code ?? null);
      showToast(`Carrera "${nextDataset.name}" agregada y seleccionada.`);
    },
    [showToast],
  );

  const handleSelectCareer = useCallback(
    (careerId: string) => {
      const target = careers.find((c) => c.id === careerId);
      if (!target) return;
      setActiveCareerId(target.id);
      setEdgeMutations([]);
      setSelectedCourseCode(target.courses[0]?.code ?? null);
      showToast(`Plan activo: ${target.name}`);
    },
    [careers, showToast],
  );

  const handleDeleteCustomCareer = useCallback(
    (careerId: string) => {
      setCustomCareers((prev) => prev.filter((c) => c.id !== careerId));
      if (activeCareerId === careerId) {
        setActiveCareerId(EPIS_UNAP_2021_DATASET.id);
        setEdgeMutations([]);
        setSelectedCourseCode('SIS201');
      }
      showToast('Plan personalizado eliminado.');
    },
    [activeCareerId, showToast],
  );

  const handleRestoreOfficialDataset = useCallback(() => {
    setActiveCareerId(EPIS_UNAP_2021_DATASET.id);
    setEdgeMutations([]);
    setSelectedCourseCode('SIS201');
    showToast('Plan oficial EPIS–UNAP (240 créditos) activado.');
  }, [showToast]);

  const handleSelectView = useCallback((nextView: AppView) => {
    setActiveView(nextView);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenJsonImporter = useCallback(() => {
    setActiveView('integridad');
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const section = document.getElementById('json-importer-section');
        if (section) {
          section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        const input = document.getElementById('json-curriculum-input');
        if (input instanceof HTMLTextAreaElement) {
          input.focus({ preventScroll: true });
        }
      }, 60);
    });
  }, []);

  const handleSelectCourseFromSubView = useCallback((code: string) => {
    setSelectedCourseCode(code);
    setActiveView('malla');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onSelectView={handleSelectView}
        onOpenImportJson={handleOpenJsonImporter}
        onOpenExport={() => setExportModalOpen(true)}
        hasCycleError={!analysis.valid}
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Multi-Career Switcher & Plan Version Bar */}
        <ProgramSelectorBar
          careers={careers}
          activeCareer={dataset}
          totalCredits={analysis.summary.totalCredits}
          totalCycles={totalCycles}
          onSelectCareer={handleSelectCareer}
          onOpenImportCareer={handleOpenJsonImporter}
          onDeleteCustomCareer={handleDeleteCustomCareer}
        />

        {/* Institutional Context Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {dataset.institution} · {dataset.name} · {dataset.planPeriod}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Detector de Ruta Crítica de Egreso Universitario
            </h1>
          </div>

          {analysis.valid && analysis.criticalPath.length > 0 && (
            <div className="text-xs text-slate-600 max-w-xl">
              <span className="font-semibold text-red-700">Ruta crítica activa:</span>{' '}
              <span className="font-mono text-slate-800">
                {analysis.criticalPath.join(' → ')}
              </span>
            </div>
          )}
        </div>

        {/* Global Cycle Error Banner when viewing other tabs */}
        {!analysis.valid && activeView !== 'integridad' && (
          <div
            role="alert"
            className="bg-red-50 border border-red-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-xs text-red-950">
              <AlertOctagon className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold">
                  Ciclo circular detectado: {analysis.cycleDetection.cyclePath.join(' → ')}
                </p>
                <p className="text-red-800">
                  El cálculo de holgura y la matrícula recomendada permanecen bloqueados hasta
                  resolver el bucle de prerrequisitos.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {edgeMutations.length > 0 && (
                <button
                  type="button"
                  onClick={() => setEdgeMutations([])}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Restaurar malla válida</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSelectView('integridad')}
                className="px-3 py-1.5 text-xs font-medium text-red-800 bg-white border border-red-200 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap"
              >
                Ver en Integridad
              </button>
            </div>
          </div>
        )}

        {/* Dual-Reading KPI Summary Strip */}
        <KpiStrip analysis={analysis} maxCredits={config.maxCredits} />

        {/* Active View Content */}
        {activeView === 'malla' && (
          <div className="space-y-6">
            <div className="flex flex-col lg:flex-row gap-6 items-start">
              <CurriculumMap
                courses={effectiveCourses}
                statuses={statuses}
                analysis={analysis}
                selectedCourseCode={activeSelectedCode}
                onSelectCourse={setSelectedCourseCode}
                onCycleStatus={handleCycleStatus}
                onToggleCycleApproved={handleToggleCycleApproved}
                onApproveUpToCycle={handleApproveUpToCycle}
                onSelectElective={handleSelectElective}
                onResetAll={handleResetAll}
              />
              <CourseSimulatorPanel
                courses={effectiveCourses}
                statuses={statuses}
                analysis={analysis}
                selectedCourseCode={activeSelectedCode}
                whatIf={whatIf}
                onSelectCourse={setSelectedCourseCode}
                onSetCourseStatus={handleSetCourseStatus}
                onApprovePrerequisites={handleApprovePrerequisites}
                onSelectElective={handleSelectElective}
                onGoToRecommender={() => handleSelectView('recomendador')}
              />
            </div>

            <AlgorithmInspector
              analysis={analysis}
              mode="drawer"
              isOpen={inspectorDrawerOpen}
              onToggleOpen={() => setInspectorDrawerOpen((v) => !v)}
            />
          </div>
        )}

        {activeView === 'recomendador' && (
          <RecommenderView
            analysis={analysis}
            config={config}
            onChangeConfig={setConfig}
            onApproveRecommendedCycle={handleApproveRecommendedCycle}
            onSelectCourseInMap={handleSelectCourseFromSubView}
          />
        )}

        {activeView === 'integridad' && (
          <IntegrityView
            dataset={dataset}
            courses={effectiveCourses}
            analysis={analysis}
            edgeMutations={edgeMutations}
            onAddEdgeMutation={(m) => {
              setEdgeMutations((prev) => [...prev, m]);
              showToast(`Dependencia de prueba añadida: ${m.from} → ${m.to}`);
            }}
            onRemoveEdgeMutation={(id) =>
              setEdgeMutations((prev) => prev.filter((m) => m.id !== id))
            }
            onClearEdgeMutations={() => {
              setEdgeMutations([]);
              showToast('Malla curricular restaurada sin errores circulares.');
            }}
            onLoadDataset={handleLoadDataset}
            onRestoreOfficialDataset={handleRestoreOfficialDataset}
          />
        )}

        {activeView === 'inspector' && (
          <AlgorithmInspector analysis={analysis} mode="full" />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Escuela Profesional de Ingeniería de Sistemas · UNAP–Puno · Ejecución 100 % local en el
            navegador
          </span>
          <span>Análisis y Diseño de Algoritmos (Unidad II)</span>
        </div>
      </footer>

      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        dataset={dataset}
        analysis={analysis}
        config={config}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
