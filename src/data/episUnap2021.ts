import type { Course, CurriculumDataset, EdgeMutation, PlannerConfig } from '../types/curriculum';

export const DEFAULT_PLANNER_CONFIG: PlannerConfig = {
  maxCredits: 24,
  weights: {
    w1: 3.0,
    w2: 4.5,
    w3: 1.5,
  },
};

export const EPIS_UNAP_2021_DATASET: CurriculumDataset = {
  id: 'epis-unap-oficial-240',
  name: 'Ingeniería de Sistemas — UNAP (Plan Oficial)',
  institution: 'Universidad Nacional del Altiplano – Puno',
  planPeriod: 'Plan Oficial 2021–2025',
  planVersion: 'v2021-2025 · 240 cr',
  isOfficial: true,
  courses: [
    // =========================================================================
    // CICLO I — 24 créditos (7 cursos)
    // =========================================================================
    {
      code: 'EG101',
      name: 'Comprensión y Argumentación',
      cycle: 1,
      credits: 4,
      area: 'General',
      prerequisites: [],
    },
    {
      code: 'EG102',
      name: 'Pensamiento racional y ética',
      cycle: 1,
      credits: 3,
      area: 'General',
      prerequisites: [],
    },
    {
      code: 'EG103',
      name: 'Matemática básica',
      cycle: 1,
      credits: 4,
      area: 'General',
      prerequisites: [],
    },
    {
      code: 'EG104',
      name: 'Taller de Innovación y emprendimiento',
      cycle: 1,
      credits: 3,
      area: 'General',
      prerequisites: [],
    },
    {
      code: 'EG105',
      name: 'Ecología y Desarrollo Sostenible',
      cycle: 1,
      credits: 3,
      area: 'General',
      prerequisites: [],
    },
    {
      code: 'SIS201',
      name: 'Pensamiento computacional',
      cycle: 1,
      credits: 3,
      area: 'Específico',
      prerequisites: [],
    },
    {
      code: 'SIS202',
      name: 'Introducción a la Ingeniería de Sistemas',
      cycle: 1,
      credits: 4,
      area: 'Específico',
      prerequisites: [],
    },

    // =========================================================================
    // CICLO II — 24 créditos (7 cursos)
    // =========================================================================
    {
      code: 'EG119',
      name: 'Seguridad y defensa nacional',
      cycle: 2,
      credits: 4,
      area: 'General',
      prerequisites: [],
    },
    {
      code: 'EG116',
      name: 'Actividades físicas y deportes para la salud',
      cycle: 2,
      credits: 3,
      area: 'General',
      prerequisites: [],
    },
    {
      code: 'HUM203',
      name: 'Inglés básico',
      cycle: 2,
      credits: 3,
      area: 'Específico',
      prerequisites: [],
    },
    {
      code: 'EG111',
      name: 'Cálculo Diferencial',
      cycle: 2,
      credits: 4,
      area: 'General',
      prerequisites: ['EG103'],
    },
    {
      code: 'EG112',
      name: 'Física I',
      cycle: 2,
      credits: 4,
      area: 'General',
      prerequisites: ['EG103'],
    },
    {
      code: 'SIS204',
      name: 'Programación orientada a objetos I',
      cycle: 2,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS201'],
    },
    {
      code: 'SIS205',
      name: 'Estructuras Discretas',
      cycle: 2,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS201'],
    },

    // =========================================================================
    // CICLO III — 24 créditos (7 cursos)
    // =========================================================================
    {
      code: 'SIS206',
      name: 'Programación orientada a objetos II',
      cycle: 3,
      credits: 4,
      area: 'Específico',
      prerequisites: ['SIS204'],
    },
    {
      code: 'SIS301',
      name: 'Sistemas Electrónicos y Digitales',
      cycle: 3,
      credits: 3,
      area: 'Especialidad',
      prerequisites: [],
    },
    {
      code: 'SIS302',
      name: 'Desarrollo Basado en Plataformas I',
      cycle: 3,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS201'],
    },
    {
      code: 'HUM207',
      name: 'Inglés Técnico',
      cycle: 3,
      credits: 3,
      area: 'Específico',
      prerequisites: ['HUM203'],
    },
    {
      code: 'MAT208',
      name: 'Física II',
      cycle: 3,
      credits: 4,
      area: 'Específico',
      prerequisites: ['EG112'],
    },
    {
      code: 'MAT209',
      name: 'Cálculo Integral',
      cycle: 3,
      credits: 3,
      area: 'Específico',
      prerequisites: ['EG111'],
    },
    {
      code: 'EG110',
      name: 'Estadística',
      cycle: 3,
      credits: 4,
      area: 'General',
      prerequisites: ['EG103'],
    },

    // =========================================================================
    // CICLO IV — 24 créditos (7 cursos)
    // =========================================================================
    {
      code: 'SIS210',
      name: 'Algoritmos y Estructuras de Datos',
      cycle: 4,
      credits: 5,
      area: 'Específico',
      prerequisites: ['SIS206'],
    },
    {
      code: 'SIS211',
      name: 'Teoría de la Computación',
      cycle: 4,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS204'],
    },
    {
      code: 'SIS303',
      name: 'Base de Datos I',
      cycle: 4,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS204'],
    },
    {
      code: 'MAT212',
      name: 'Cálculo Vectorial',
      cycle: 4,
      credits: 3,
      area: 'Específico',
      prerequisites: ['MAT209'],
    },
    {
      code: 'MAT213',
      name: 'Álgebra lineal',
      cycle: 4,
      credits: 4,
      area: 'Específico',
      prerequisites: ['EG103'],
    },
    {
      code: 'SIS304',
      name: 'Desarrollo Basado en Plataformas II',
      cycle: 4,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS302'],
    },
    {
      code: 'SIS305',
      name: 'Arquitectura de Computadoras',
      cycle: 4,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS301'],
    },

    // =========================================================================
    // CICLO V — 24 créditos (7 cursos)
    // =========================================================================
    {
      code: 'SIS214',
      name: 'Análisis y Diseño de Algoritmos',
      cycle: 5,
      credits: 5,
      area: 'Específico',
      prerequisites: ['SIS210'],
    },
    {
      code: 'SIS306',
      name: 'Base de Datos II',
      cycle: 5,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS303'],
    },
    {
      code: 'SIS307',
      name: 'Ingeniería de Software',
      cycle: 5,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS303'],
    },
    {
      code: 'SIS215',
      name: 'Sistemas Operativos',
      cycle: 5,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS305'],
    },
    {
      code: 'SIS216',
      name: 'Compiladores',
      cycle: 5,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS211'],
    },
    {
      code: 'SIS217',
      name: 'Métodos numéricos',
      cycle: 5,
      credits: 4,
      area: 'Específico',
      prerequisites: ['EG103'],
    },
    {
      code: 'SOC218',
      name: 'Ideologías contemporáneas',
      cycle: 5,
      credits: 3,
      area: 'Específico',
      prerequisites: [],
    },

    // =========================================================================
    // CICLO VI — 24 créditos (7 cursos)
    // =========================================================================
    {
      code: 'SIS308',
      name: 'Sistemas de Comunicación de datos',
      cycle: 6,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS215'],
    },
    {
      code: 'SIS219',
      name: 'Programación Competitiva',
      cycle: 6,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS214'],
    },
    {
      code: 'SIS220',
      name: 'Estructuras de Datos Avanzadas',
      cycle: 6,
      credits: 5,
      area: 'Específico',
      prerequisites: ['SIS214'],
    },
    {
      code: 'SIS309',
      name: 'Sistemas de Información',
      cycle: 6,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS303'],
    },
    {
      code: 'SIS221',
      name: 'Investigación de Operaciones',
      cycle: 6,
      credits: 4,
      area: 'Específico',
      prerequisites: [],
    },
    {
      code: 'SIS222',
      name: 'Ingeniería de Procesos',
      cycle: 6,
      credits: 3,
      area: 'Específico',
      prerequisites: [],
    },
    {
      code: 'SIS223',
      name: 'Teoría y ciencia de sistemas',
      cycle: 6,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS202'],
    },

    // =========================================================================
    // CICLO VII — 24 créditos (7 cursos)
    // =========================================================================
    {
      code: 'SIS310',
      name: 'Interacción Humano Computador',
      cycle: 7,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS309'],
    },
    {
      code: 'SIS224',
      name: 'Lenguajes de Programación',
      cycle: 7,
      credits: 4,
      area: 'Específico',
      prerequisites: ['SIS211'],
    },
    {
      code: 'SIS225',
      name: 'Computación Paralela y Distribuida',
      cycle: 7,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS214', 'SIS308'],
    },
    {
      code: 'SIS226',
      name: 'Computación Gráfica',
      cycle: 7,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS220'],
    },
    {
      code: 'SIS311',
      name: 'Inteligencia Artificial',
      cycle: 7,
      credits: 5,
      area: 'Especialidad',
      prerequisites: ['SIS220'],
    },
    {
      code: 'SIS227',
      name: 'Programación de Video Juegos',
      cycle: 7,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS214'],
    },
    {
      code: 'SIS312',
      name: 'Administración de Sistemas de Comunicación de Datos',
      cycle: 7,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS308'],
    },

    // =========================================================================
    // CICLO VIII — 24 créditos (7 cursos)
    // =========================================================================
    {
      code: 'SIS228',
      name: 'Formación de Empresas de Base Tecnológica',
      cycle: 8,
      credits: 3,
      area: 'Específico',
      prerequisites: ['EG104'],
    },
    {
      code: 'SIS229',
      name: 'Formulación y gestión de proyectos',
      cycle: 8,
      credits: 3,
      area: 'Específico',
      prerequisites: [],
    },
    {
      code: 'SIS313',
      name: 'Seguridad en Sistemas Informáticos',
      cycle: 8,
      credits: 3,
      area: 'Especialidad',
      prerequisites: [],
    },
    {
      code: 'SIS314',
      name: 'Internet de las Cosas',
      cycle: 8,
      credits: 3,
      area: 'Especialidad',
      prerequisites: [],
    },
    {
      code: 'SIS315',
      name: 'Redes Neuronales',
      cycle: 8,
      credits: 5,
      area: 'Especialidad',
      prerequisites: ['SIS311'],
    },
    {
      code: 'SIS230',
      name: 'Modelado Sistémico y Simulación',
      cycle: 8,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS223'],
    },
    {
      code: 'SIS231',
      name: 'Investigación en Ingeniería de Sistemas',
      cycle: 8,
      credits: 4,
      area: 'Específico',
      prerequisites: [],
    },

    // =========================================================================
    // CICLO IX — 24 créditos (7 cursos: 6 obligatorios + 1 Electivo de 5 cr)
    // =========================================================================
    {
      code: 'SIS232',
      name: 'Proyecto de Tesis en Ingeniería de Sistemas',
      cycle: 9,
      credits: 4,
      area: 'Específico',
      prerequisites: ['SIS231'],
    },
    {
      code: 'SIS316',
      name: 'Auditoría en sistemas computacionales (E)',
      cycle: 9,
      credits: 5,
      area: 'Especialidad',
      prerequisites: ['SIS313'],
      electiveGroup: {
        id: 'ELECTIVO_IX',
        label: 'Electivo Ciclo IX (elegir 1 de 3 · 5 cr)',
        options: [
          {
            code: 'SIS316',
            name: 'Auditoría en sistemas computacionales (E)',
            prerequisites: ['SIS313'],
          },
          {
            code: 'SIS317',
            name: 'Tópicos en ciberseguridad I (E)',
            prerequisites: [],
          },
          {
            code: 'SIS318',
            name: 'Tópicos en Sistemas de Información I (E)',
            prerequisites: [],
          },
        ],
      },
    },
    {
      code: 'SIS319',
      name: 'Aprendizaje Profundo',
      cycle: 9,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS315'],
    },
    {
      code: 'SIS320',
      name: 'Aprendizaje de Máquina',
      cycle: 9,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS315'],
    },
    {
      code: 'SIS321',
      name: 'Procesamiento de Lenguaje Natural',
      cycle: 9,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS315'],
    },
    {
      code: 'SIS322',
      name: 'Ciencia de datos',
      cycle: 9,
      credits: 3,
      area: 'Especialidad',
      prerequisites: [],
    },
    {
      code: 'SIS323',
      name: 'Análisis de datos',
      cycle: 9,
      credits: 3,
      area: 'Especialidad',
      prerequisites: [],
    },

    // =========================================================================
    // CICLO X — 24 créditos (7 cursos: 6 obligatorios + 1 Electivo de 4 cr)
    // =========================================================================
    {
      code: 'SIS233',
      name: 'Tesis universitaria',
      cycle: 10,
      credits: 3,
      area: 'Específico',
      prerequisites: ['SIS232'],
    },
    {
      code: 'SIS234',
      name: 'Práctica Pre-profesional',
      cycle: 10,
      credits: 2,
      area: 'Específico',
      prerequisites: [],
    },
    {
      code: 'SIS324',
      name: 'Arquitectura de la ciberseguridad y protección de la infraestructura crítica (E)',
      cycle: 10,
      credits: 4,
      area: 'Especialidad',
      prerequisites: [],
      electiveGroup: {
        id: 'ELECTIVO_X',
        label: 'Electivo Ciclo X (elegir 1 de 3 · 4 cr)',
        options: [
          {
            code: 'SIS324',
            name: 'Arquitectura de la ciberseguridad y protección de la infraestructura crítica (E)',
            prerequisites: [],
          },
          {
            code: 'SIS325',
            name: 'Tópicos en ciberseguridad II (E)',
            prerequisites: [],
          },
          {
            code: 'SIS326',
            name: 'Tópicos en Sistemas de Información II (E)',
            prerequisites: [],
          },
        ],
      },
    },
    {
      code: 'SIS327',
      name: 'Sistemas de Recomendación',
      cycle: 10,
      credits: 4,
      area: 'Especialidad',
      prerequisites: ['SIS322'],
    },
    {
      code: 'SIS328',
      name: 'Visualización de datos',
      cycle: 10,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS322'],
    },
    {
      code: 'SIS329',
      name: 'Visión Artificial',
      cycle: 10,
      credits: 5,
      area: 'Especialidad',
      prerequisites: ['SIS320'],
    },
    {
      code: 'SIS330',
      name: 'Robótica',
      cycle: 10,
      credits: 3,
      area: 'Especialidad',
      prerequisites: ['SIS320'],
    },
  ],
};

/**
 * Resolves elective slots using the student's chosen elective codes so the DAG
 * always has exactly one active course per elective group (24 cr/cycle, 240 cr total).
 */
export function resolveElectiveCourses(
  courses: Course[],
  selectedElectives: Record<string, string>,
): Course[] {
  return courses.map((course) => {
    if (!course.electiveGroup) return course;
    const chosenCode = selectedElectives[course.electiveGroup.id];
    const match =
      course.electiveGroup.options.find((opt) => opt.code === chosenCode) ??
      course.electiveGroup.options[0];
    if (!match) return course;
    return {
      ...course,
      code: match.code,
      name: match.name,
      prerequisites: match.prerequisites,
    };
  });
}

export const DEMO_CYCLE_PRESETS: EdgeMutation[] = [
  {
    id: 'preset-prog-cycle',
    from: 'SIS214',
    to: 'SIS206',
    label: 'Ciclo en línea de algoritmos (SIS214 → SIS206 → SIS210 → SIS214)',
  },
  {
    id: 'preset-disconnected-cycle',
    from: 'HUM207',
    to: 'HUM203',
    label: 'Ciclo en rama desconectada de idiomas (HUM207 ↔ HUM203)',
  },
  {
    id: 'preset-ai-cycle',
    from: 'SIS329',
    to: 'SIS311',
    label: 'Ciclo en línea de Inteligencia Artificial (SIS329 → SIS311 → SIS315 → SIS320 → SIS329)',
  },
];

export const ROMAN_CYCLES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
