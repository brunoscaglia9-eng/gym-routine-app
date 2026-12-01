import type { WorkoutDay, WorkoutExerciseLog } from '../types';

// Entreno en curso guardado en localStorage: si el celular cierra la app
// o se recarga la página en el gym, no se pierde lo registrado.
const KEY = 'gym_active_workout';

export interface SavedWorkout {
  day: WorkoutDay;
  routineId?: string;
  startTime: string; // ISO
  exercises: WorkoutExerciseLog[];
  notes: string;
}

export function loadSavedWorkout(): SavedWorkout | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedWorkout;
    return parsed?.day && Array.isArray(parsed.exercises) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveWorkout(workout: SavedWorkout): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(workout));
  } catch {
    /* almacenamiento lleno: se sigue en memoria */
  }
}

export function clearSavedWorkout(): void {
  localStorage.removeItem(KEY);
}
