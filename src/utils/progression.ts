import type { Exercise, Routine, WorkoutDay, WorkoutSessionLog, WorkoutSetLog } from '../types';

export interface RepRange {
  min: number;
  max: number;
}

// "8-12" → {8, 12}; "10" → {10, 10}; texto raro → {0, 0}
export function parseRepRange(targetReps: string | undefined): RepRange {
  const nums = (targetReps || '').match(/\d+/g)?.map(Number) || [];
  if (nums.length === 0) return { min: 0, max: 0 };
  return { min: Math.min(...nums), max: Math.max(...nums) };
}

// Series de trabajo completadas la última vez que se hizo el ejercicio
// (historyLogs viene ordenado del más nuevo al más viejo).
export function getLastWorkingSets(
  historyLogs: WorkoutSessionLog[],
  exerciseId: string
): WorkoutSetLog[] | null {
  for (const log of historyLogs) {
    const ex = log.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    const sets = ex.sets.filter((s) => s.completed && s.reps > 0 && s.type !== 'warmup');
    if (sets.length > 0) return sets;
  }
  return null;
}

export type SuggestionKind = 'new' | 'up' | 'keep' | 'down';

export interface Suggestion {
  kind: SuggestionKind;
  weight: number; // 0 = sin sugerencia de peso
  text: string;
}

function weightIncrement(exercise: Exercise, unit: 'kg' | 'lb'): number {
  const heavyLower =
    (exercise.equipment === 'Barra' || exercise.equipment === 'Máquina') &&
    (exercise.muscleGroup === 'Piernas' || exercise.muscleGroup === 'Glúteos');
  const base = heavyLower ? 5 : exercise.equipment === 'Mancuerna' ? 2 : 2.5;
  return unit === 'lb' ? base * 2 : base;
}

const roundTo = (n: number, step: number) => Math.round(n / step) * step;

// Progresión doble: completar todas las series en el tope del rango → subir peso.
export function getSuggestion(
  exercise: Exercise,
  lastSets: WorkoutSetLog[] | null,
  unit: 'kg' | 'lb'
): Suggestion {
  const { min, max } = parseRepRange(exercise.targetReps);
  const rir = exercise.rir ? ` dejando ${exercise.rir} reps en reserva` : '';

  if (!lastSets) {
    return {
      kind: 'new',
      weight: 0,
      text: `Primera vez: elige un peso con el que llegues a ${exercise.targetReps} reps${rir}.`,
    };
  }

  const top = Math.max(...lastSets.map((s) => s.weight));
  const working = lastSets.filter((s) => s.weight === top);
  const step = unit === 'lb' ? 2.5 : 0.5;

  if (max > 0 && working.length >= exercise.targetSets && working.every((s) => s.reps >= max)) {
    if (top === 0) {
      return { kind: 'up', weight: 0, text: `¡Llegaste a ${max} reps en todas! Agrega lastre o pasa a una variante más difícil.` };
    }
    const next = roundTo(top + weightIncrement(exercise, unit), step);
    return { kind: 'up', weight: next, text: `¡Tope del rango en todas las series! Sube a ${next} ${unit}.` };
  }

  if (min > 0 && top > 0 && working.every((s) => s.reps < min)) {
    const next = roundTo(top * 0.9, step);
    return { kind: 'down', weight: next, text: `Quedaste por debajo de ${min} reps. Baja a ${next} ${unit} y vuelve a subir.` };
  }

  if (top === 0) {
    return { kind: 'keep', weight: 0, text: `Suma reps hasta llegar a ${max} en todas las series.` };
  }
  return {
    kind: 'keep',
    weight: top,
    text: `Mantén ${top} ${unit} y suma reps hasta llegar a ${max} en todas las series.`,
  };
}

// Próximo día de la rutina: el siguiente al último entrenado (rota A → B → C → A).
export function getNextDay(routine: Routine | null, historyLogs: WorkoutSessionLog[]): WorkoutDay | null {
  if (!routine || routine.days.length === 0) return null;
  const last = historyLogs.find(
    (h) => h.routineId === routine.id && routine.days.some((d) => d.id === h.dayId)
  );
  if (!last) return routine.days[0];
  const idx = routine.days.findIndex((d) => d.id === last.dayId);
  return routine.days[(idx + 1) % routine.days.length];
}

// Lunes 00:00 de la semana actual (hora local)
export function startOfWeek(date = new Date()): Date {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  d.setHours(0, 0, 0, 0);
  return d;
}
