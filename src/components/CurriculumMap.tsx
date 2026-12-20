import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  GitBranch,
  RotateCcw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { ROMAN_CYCLES } from '../data/episUnap2021';
import type {
  Course,
  CourseStatus,
  GraphAnalysisResult,
} from '../types/curriculum';

type MapFilter = 'all' | 'critical' | 'warning' | 'enabled' | 'approved';

interface ArrowLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'critical' | 'prereq' | 'dependent';
}

interface CurriculumMapProps {
  courses: Course[];
  statuses: Record<string, CourseStatus>;
  analysis: GraphAnalysisResult;
  selectedCourseCode: string | null;
  onSelectCourse: (code: string) => void;
  onCycleStatus: (code: string) => void;
  onToggleCycleApproved: (cycle: number) => void;
  onApproveUpToCycle: (cycle: number) => void;
  onSelectElective: (groupId: string, optionCode: string) => void;
  onResetAll: () => void;
}

const FILTER_OPTIONS: Array<{ id: MapFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'critical', label: 'Críticos (h=0)' },
  { id: 'warning', label: 'En riesgo (h=1)' },
  { id: 'enabled', label: 'Habilitados' },
  { id: 'approved', label: 'Aprobados' },
];

export function CurriculumMap({
  courses,
  statuses,
  analysis,
  selectedCourseCode,
  onSelectCourse,
  onCycleStatus,
  onToggleCycleApproved,
  onApproveUpToCycle,
  onSelectElective,
  onResetAll,
}: CurriculumMapProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<MapFilter>('all');
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [showCriticalArrows, setShowCriticalArrows] = useState(true);
  const [quickCycleTarget, setQuickCycleTarget] = useState<number>(3);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [arrows, setArrows] = useState<ArrowLine[]>([]);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  const maxCycle = useMemo(
    () => Math.max(10, ...courses.map((c) => c.cycle)),
    [courses],
  );

  const cycles = useMemo(
    () => Array.from({ length: maxCycle }, (_, i) => i + 1),
    [maxCycle],
  );

  const coursesByCycle = useMemo(() => {
    const grouped = new Map<number, Course[]>();
    for (const cyc of cycles) grouped.set(cyc, []);
    for (const c of courses) {
      if (!grouped.has(c.cycle)) grouped.set(c.cycle, []);
      grouped.get(c.cycle)!.push(c);
    }
    return grouped;
  }, [courses, cycles]);

  const dependentsMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const c of courses) {
      for (const p of c.prerequisites) {
        if (!map.has(p)) map.set(p, []);
        map.get(p)!.push(c.code);
      }
    }
    return map;
  }, [courses]);

  const cycleSet = useMemo(
    () => new Set(analysis.cycleDetection.cyclePath),
    [analysis.cycleDetection.cyclePath],
  );

  const focusCode = hoveredCode ?? selectedCourseCode;
  const focusCourse = useMemo(
    () => courses.find((c) => c.code === focusCode) ?? null,
    [courses, focusCode],
  );

  const focusPrereqSet = useMemo(
    () => new Set(focusCourse?.prerequisites ?? []),
    [focusCourse],
  );
  const focusDependentSet = useMemo(
    () => new Set(focusCode ? (dependentsMap.get(focusCode) ?? []) : []),
    [focusCode, dependentsMap],
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesFilter = useCallback(
    (course: Course): boolean => {
      if (normalizedQuery) {
        const hit =
          course.code.toLowerCase().includes(normalizedQuery) ||
          course.name.toLowerCase().includes(normalizedQuery);
        if (!hit) return false;
      }

      const st = statuses[course.code] ?? 'pending';
      const metric = analysis.courseMetrics[course.code];

      if (activeFilter === 'approved') return st === 'approved';
      if (activeFilter === 'critical') return st !== 'approved' && metric?.tier === 'critical';
      if (activeFilter === 'warning') return st !== 'approved' && metric?.tier === 'warning';
      if (activeFilter === 'enabled') return Boolean(metric?.isEnabled);
      return true;
    },
    [normalizedQuery, statuses, analysis.courseMetrics, activeFilter],
  );

  // Measure card positions for smooth SVG Bezier dependency arrows
  const recomputeArrows = useCallback(() => {
    const container = canvasRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const nextWidth = container.scrollWidth;
    const nextHeight = container.scrollHeight;
    setCanvasSize({ width: nextWidth, height: nextHeight });

    const rects = new Map<string, { left: number; right: number; cy: number }>();
    const nodes = container.querySelectorAll<HTMLElement>('[data-course-code]');
    nodes.forEach((el) => {
      const code = el.dataset.courseCode;
      if (!code) return;
      const r = el.getBoundingClientRect();
      rects.set(code, {
        left: r.left - containerRect.left + container.scrollLeft,
        right: r.right - containerRect.left + container.scrollLeft,
        cy: r.top - containerRect.top + container.scrollTop + r.height / 2,
      });
    });

    const nextArrows: ArrowLine[] = [];
    const seenPairs = new Set<string>();

    // 1. Canonical critical path edges
    if (showCriticalArrows && analysis.valid && analysis.criticalPath.length > 1) {
      for (let i = 0; i < analysis.criticalPath.length - 1; i++) {
        const from = analysis.criticalPath[i];
        const to = analysis.criticalPath[i + 1];
        const a = rects.get(from);
        const b = rects.get(to);
        if (a && b) {
          const key = `${from}->${to}`;
          seenPairs.add(key);
            nextArrows.push({
            id: `crit-${key}`,
            x1: a.right + 1,
            y1: a.cy,
            x2: b.left - 2,
            y2: b.cy,
            kind: 'critical',
          });
        }
      }
    }

    // 2. Focused course incoming prerequisites & outgoing dependents
    if (focusCourse) {
      const targetRect = rects.get(focusCourse.code);
      if (targetRect) {
        for (const prereq of focusCourse.prerequisites) {
          const pRect = rects.get(prereq);
          if (pRect) {
            const key = `${prereq}->${focusCourse.code}`;
            if (!seenPairs.has(key)) {
              seenPairs.add(key);
              nextArrows.push({
                id: `pre-${key}`,
                x1: pRect.right + 1,
                y1: pRect.cy,
                x2: targetRect.left - 2,
                y2: targetRect.cy,
                kind: 'prereq',
              });
            }
          }
        }

        for (const dep of dependentsMap.get(focusCourse.code) ?? []) {
          const dRect = rects.get(dep);
          if (dRect) {
            const key = `${focusCourse.code}->${dep}`;
            if (!seenPairs.has(key)) {
              seenPairs.add(key);
              nextArrows.push({
                id: `dep-${key}`,
                x1: targetRect.right + 1,
                y1: targetRect.cy,
                x2: dRect.left - 2,
                y2: dRect.cy,
                kind: 'dependent',
              });
            }
          }
        }
      }
    }

    setArrows(nextArrows);
  }, [analysis.valid, analysis.criticalPath, focusCourse, dependentsMap, showCriticalArrows]);

  useLayoutEffect(() => {
    recomputeArrows();
    const container = canvasRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(() => recomputeArrows());
    obs.observe(container);
    return () => obs.disconnect();
  }, [recomputeArrows, courses, statuses, activeFilter, searchQuery]);

  return (
    <section aria-label="Mapa curricular interactivo" className="min-w-0 flex-1 space-y-4">
      {/* Workspace control bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Quick approve up to cycle N */}
          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <label htmlFor="quick-cycle-select" className="text-xs font-medium text-slate-600">
              Marcado rápido:
            </label>
            <select
              id="quick-cycle-select"
              value={quickCycleTarget}
              onChange={(e) => setQuickCycleTarget(Number(e.target.value))}
              className="h-9 px-2.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              {cycles.map((c) => (
                <option key={c} value={c}>
                  Ciclo {ROMAN_CYCLES[c - 1] ?? c}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onApproveUpToCycle(quickCycleTarget)}
              className="h-9 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Aprobar hasta Ciclo {ROMAN_CYCLES[quickCycleTarget - 1] ?? quickCycleTarget}
            </button>
            <button
              type="button"
              onClick={onResetAll}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reiniciar</span>
            </button>
          </div>

          {/* Search & Arrows toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <label htmlFor="course-search" className="sr-only">
                Buscar curso por nombre o código
              </label>
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="course-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar código o curso..."
                className="h-9 w-52 pl-8 pr-7 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus-visible:outline-2 focus-visible:outline-blue-600"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              aria-pressed={showCriticalArrows}
              onClick={() => setShowCriticalArrows((v) => !v)}
              className={`h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                showCriticalArrows
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ruta crítica</span>
            </button>
          </div>
        </div>

        {/* Segmented filter tabs + explicit slack legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div
            role="group"
            aria-label="Filtrar cursos por estado o holgura"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={activeFilter === opt.id}
                onClick={() => setActiveFilter(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Unboxed clean typographic legend with dual-coded symbols */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 font-medium text-red-700">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              Crítico (h=0)
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-amber-700">
              <Circle className="w-3 h-3 fill-amber-500 text-amber-600" aria-hidden="true" />
              En riesgo (h=1)
            </span>
            <span className="inline-flex items-center gap-1 text-slate-600">
              <Circle className="w-3 h-3 text-slate-400" aria-hidden="true" />
              Margen (h≥2)
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Aprobado
            </span>
          </div>
        </div>
      </div>

      {/* Scrollable 10-Cycle DAG Canvas */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>Haz clic en un curso para simular su impacto o usa el botón de estado para aprobar/desaprobar.</span>
          <span className="font-mono whitespace-nowrap shrink-0">Ciclos I – {ROMAN_CYCLES[maxCycle - 1] ?? maxCycle} →</span>
        </div>
        <div
          ref={canvasRef}
          onScroll={recomputeArrows}
          className="relative overflow-x-auto curriculum-scroll p-4"
        >
          {/* SVG Dependency Arrows Layer — strictly beneath cards (z-0) */}
          {arrows.length > 0 && (
            <svg
              aria-hidden="true"
              data-testid="dependency-arrows-svg"
              width={canvasSize.width}
              height={canvasSize.height}
              className="pointer-events-none absolute top-0 left-0 z-0 overflow-visible"
            >
              <defs>
                <marker
                  id="arrow-critical"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#DC2626" />
                </marker>
                <marker
                  id="arrow-prereq"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1D4ED8" />
                </marker>
                <marker
                  id="arrow-dependent"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#D97706" />
                </marker>
              </defs>
              {arrows.map((line) => {
                const spanX = line.x2 - line.x1;
                const dx =
                  spanX >= 0
                    ? Math.max(18, Math.min(90, spanX * 0.42))
                    : Math.max(36, Math.abs(spanX) * 0.35);
                const d =
                  spanX >= 0
                    ? `M ${line.x1} ${line.y1} C ${line.x1 + dx} ${line.y1}, ${line.x2 - dx} ${line.y2}, ${line.x2} ${line.y2}`
                    : `M ${line.x1} ${line.y1} C ${line.x1 + 28} ${line.y1 - 36}, ${line.x2 - 28} ${line.y2 - 36}, ${line.x2} ${line.y2}`;
                const stroke =
                  line.kind === 'critical'
                    ? '#DC2626'
                    : line.kind === 'prereq'
                      ? '#1D4ED8'
                      : '#D97706';
                const marker =
                  line.kind === 'critical'
                    ? 'url(#arrow-critical)'
                    : line.kind === 'prereq'
                      ? 'url(#arrow-prereq)'
                      : 'url(#arrow-dependent)';
                return (
                  <path
                    key={line.id}
                    d={d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={line.kind === 'critical' ? 2 : 1.75}
                    strokeOpacity={line.kind === 'critical' ? 0.7 : 0.85}
                    strokeDasharray={line.kind === 'prereq' ? '4 3' : undefined}
                    markerEnd={marker}
                  />
                );
              })}
            </svg>
          )}

          {/* 10-Cycle Columns — strictly above SVG connectors (z-10) */}
          <div className="relative z-10 flex gap-5 min-w-max pb-2">
            {cycles.map((cycleNum) => {
              const cycleCourses = coursesByCycle.get(cycleNum) ?? [];
              if (cycleCourses.length === 0) return null;

              const approvedInCycle = cycleCourses.filter(
                (c) => statuses[c.code] === 'approved',
              ).length;
              const allApproved = approvedInCycle === cycleCourses.length;
              const cycleCredits = cycleCourses.reduce((s, c) => s + c.credits, 0);
              const roman = ROMAN_CYCLES[cycleNum - 1] ?? String(cycleNum);

              return (
                <div
                  key={cycleNum}
                  data-testid={`cycle-column-${cycleNum}`}
                  className="w-[186px] shrink-0 flex flex-col gap-2.5"
                >
                  {/* Column Header */}
                  <div className="bg-slate-100 border border-slate-200 rounded-lg px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xs font-bold text-slate-900">Ciclo {roman}</h2>
                      <span className="text-[11px] font-mono tabular-nums text-slate-600">
                        {approvedInCycle}/{cycleCourses.length} · {cycleCredits}cr
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleCycleApproved(cycleNum)}
                      aria-label={
                        allApproved
                          ? `Desmarcar todo el Ciclo ${roman}`
                          : `Aprobar todo el Ciclo ${roman}`
                      }
                      className={`mt-2 w-full py-1 px-2 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                        allApproved
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {allApproved ? 'Ciclo aprobado ✓' : 'Aprobar ciclo'}
                    </button>
                  </div>

                  {/* Course Cards */}
                  <div className="flex flex-col gap-2">
                    {cycleCourses.map((course) => {
                      const status = statuses[course.code] ?? 'pending';
                      const metric = analysis.courseMetrics[course.code];
                      const visible = matchesFilter(course);
                      const isSelected = selectedCourseCode === course.code;
                      const isInErrorCycle = cycleSet.has(course.code);
                      const isRelatedToFocus =
                        focusCode === course.code ||
                        focusPrereqSet.has(course.code) ||
                        focusDependentSet.has(course.code);
                      const dimUnrelated =
                        (hoveredCode !== null && !isRelatedToFocus) || !visible;

                      let surfaceClass = 'bg-white border-slate-200 hover:border-slate-300';
                      let statusTextColor = 'text-slate-600';
                      let slackLabel = 'Margen';

                      if (isInErrorCycle) {
                        surfaceClass = 'bg-red-50 border-red-400 ring-1 ring-red-300';
                        statusTextColor = 'text-red-800';
                        slackLabel = 'En ciclo circular';
                      } else if (status === 'approved') {
                        surfaceClass = 'bg-emerald-50 border-emerald-200 hover:border-emerald-300';
                        statusTextColor = 'text-emerald-800';
                        slackLabel = 'Aprobado';
                      } else if (status === 'failed') {
                        surfaceClass = 'bg-rose-50 border-rose-300 hover:border-rose-400';
                        statusTextColor = 'text-rose-800';
                        slackLabel = metric ? `Desaprob. · h=${metric.slack}` : 'Desaprobado';
                      } else if (metric?.tier === 'critical') {
                        surfaceClass = 'bg-red-50 border-red-300 hover:border-red-400';
                        statusTextColor = 'text-red-800';
                        slackLabel = 'Crítico · h=0';
                      } else if (metric?.tier === 'warning') {
                        surfaceClass = 'bg-amber-50 border-amber-300 hover:border-amber-400';
                        statusTextColor = 'text-amber-800';
                        slackLabel = 'Riesgo · h=1';
                      } else if (metric) {
                        slackLabel = `Margen · h=${metric.slack}`;
                      }

                      if (isSelected) {
                        surfaceClass += ' ring-2 ring-blue-600 border-blue-500';
                      }

                      return (
                        <article
                          key={course.code}
                          data-course-code={course.code}
                          onMouseEnter={() => setHoveredCode(course.code)}
                          onMouseLeave={() => setHoveredCode(null)}
                          className={`relative z-10 rounded-lg border p-2.5 ${surfaceClass}`}
                        >
                          <div
                            className={`transition-opacity duration-150 ${
                              dimUnrelated ? 'opacity-35' : 'opacity-100'
                            }`}
                          >
                          {/* Primary click area selects course for What-If simulation */}
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course.code)}
                            aria-label={`Inspeccionar y simular ${course.code} ${course.name}`}
                            className="w-full text-left focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                              <span className="font-semibold text-slate-900">
                                {course.code} · {course.credits}cr
                              </span>
                              {metric?.isEnabled && status !== 'approved' && (
                                <span className="text-[10px] font-sans font-medium text-blue-700">
                                  Habilitado
                                </span>
                              )}
                            </div>

                            <p className="mt-1 text-xs font-medium text-slate-900 leading-snug line-clamp-2 min-h-[2rem]">
                              {course.name}
                            </p>

                            <div className={`mt-1.5 text-[11px] font-medium font-mono tabular-nums ${statusTextColor}`}>
                              {slackLabel}
                            </div>
                          </button>

                          {/* Interactive selector for official Elective (E) slots */}
                          {course.electiveGroup && (
                            <div className="mt-2 pt-1.5 border-t border-slate-200/70">
                              <label
                                htmlFor={`elective-card-${course.electiveGroup.id}`}
                                className="block text-[10px] font-medium text-blue-700 mb-1"
                              >
                                Electivo (1 de {course.electiveGroup.options.length})
                              </label>
                              <select
                                id={`elective-card-${course.electiveGroup.id}`}
                                value={course.code}
                                onChange={(e) =>
                                  onSelectElective(course.electiveGroup!.id, e.target.value)
                                }
                                className="w-full h-7 px-1.5 text-[11px] font-mono text-slate-800 bg-white border border-slate-300 rounded focus-visible:outline-2 focus-visible:outline-blue-600"
                              >
                                {course.electiveGroup.options.map((opt) => (
                                  <option key={opt.code} value={opt.code}>
                                    {opt.code} — {opt.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          {/* Dedicated status toggle button */}
                          <div className="mt-2 pt-2 border-t border-slate-200/70 flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => onCycleStatus(course.code)}
                              aria-label={`Cambiar estado de ${course.code} (${
                                status === 'approved'
                                  ? 'Aprobado'
                                  : status === 'failed'
                                    ? 'Desaprobado'
                                    : 'Pendiente'
                              })`}
                              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                                status === 'approved'
                                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                  : status === 'failed'
                                    ? 'bg-rose-700 text-white hover:bg-rose-800'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {status === 'approved' ? (
                                <Check className="w-3 h-3" aria-hidden="true" />
                              ) : status === 'failed' ? (
                                <XCircle className="w-3 h-3" aria-hidden="true" />
                              ) : (
                                <Circle className="w-3 h-3" aria-hidden="true" />
                              )}
                              <span>
                                {status === 'approved'
                                  ? 'Aprobado'
                                  : status === 'failed'
                                    ? 'Desaprob.'
                                    : 'Pendiente'}
                              </span>
                            </button>

                            {metric && status !== 'approved' && (
                              <span className="text-[10px] font-mono tabular-nums text-slate-500">
                                L={metric.remainingLength} · D={metric.directDependents}
                              </span>
                            )}
                          </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
