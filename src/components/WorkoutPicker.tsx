import { Play, Dumbbell, Check } from 'lucide-react';
import type { Routine, WorkoutDay, WorkoutSessionLog } from '../types';
import { getNextDay, startOfWeek } from '../utils/progression';

interface WorkoutPickerProps {
  routine: Routine | null;
  historyLogs: WorkoutSessionLog[];
  onStartDay: (day: WorkoutDay) => void;
  onGoToRoutines: () => void;
}

export const WorkoutPicker: React.FC<WorkoutPickerProps> = ({
  routine,
  historyLogs,
  onStartDay,
  onGoToRoutines,
}) => {
  if (!routine || routine.days.length === 0) {
    return (
      <div className="text-center py-16 text-neutral-400 space-y-4 max-w-md mx-auto">
        <Dumbbell className="w-12 h-12 mx-auto text-neutral-600" />
        <h2 className="text-lg font-bold text-neutral-200">
          No hay rutina disponible para iniciar
        </h2>
        <p className="text-xs">
          Crea tu rutina y añade los días que vas a entrenar para empezar a registrar pesos y repeticiones.
        </p>
        <button
          onClick={onGoToRoutines}
          className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-sm"
        >
          Ir a Administrar Rutinas
        </button>
      </div>
    );
  }

  const nextDay = getNextDay(routine, historyLogs);
  const weekStart = startOfWeek();
  const thisWeek = historyLogs.filter((h) => new Date(h.startTime) >= weekStart);
  const doneThisWeek = new Set(
    thisWeek.filter((h) => h.routineId === routine.id).map((h) => h.dayId)
  );
  const weeklyGoal = routine.days.length;

  return (
    <div className="space-y-6 max-w-2xl mx-auto pb-20">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-2xl mx-auto flex items-center justify-center">
          <Play className="w-6 h-6 fill-emerald-400" />
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-neutral-100">
          ¿Qué entrenamos hoy?
        </h1>
        <p className="text-xs text-neutral-400">
          {routine.name}
        </p>
      </div>

      {/* Progreso semanal */}
      <div className="p-4 bg-neutral-900 border border-neutral-800 rounded-2xl">
        <div className="flex items-baseline justify-between mb-3">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-neutral-400">
            Esta semana
          </span>
          <span className="text-xs text-neutral-400">
            <strong className="text-lg text-emerald-400">{Math.min(thisWeek.length, weeklyGoal)}</strong>/{weeklyGoal} entrenos
          </span>
        </div>
        <div className="flex gap-2">
          {routine.days.map((day, idx) => {
            const done = doneThisWeek.has(day.id);
            return (
              <div key={day.id} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${
                    done
                      ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/30'
                      : 'border border-dashed border-neutral-700 text-neutral-500'
                  }`}
                >
                  {done ? <Check className="w-4 h-4 stroke-[3]" /> : idx + 1}
                </div>
                <span className="text-[10px] text-neutral-400 truncate max-w-full">
                  {day.tag || `Día ${idx + 1}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        {routine.days.map((day, idx) => {
          const isNext = nextDay?.id === day.id;
          const totalSets = day.exercises.reduce((n, e) => n + (e.targetSets || 0), 0);
          return (
            <div
              key={day.id}
              onClick={() => onStartDay(day)}
              className={`p-4 sm:p-5 bg-neutral-900 border rounded-2xl shadow-lg cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99] group flex items-center justify-between gap-4 ${
                isNext
                  ? 'border-emerald-500/60 shadow-emerald-500/10 ring-1 ring-emerald-500/20'
                  : 'border-neutral-800 hover:border-emerald-500/50'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center font-bold text-sm shrink-0 transition-colors ${
                    isNext
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                      : 'bg-neutral-950 border-neutral-800 group-hover:border-emerald-500/30 text-neutral-400 group-hover:text-emerald-400'
                  }`}
                >
                  {idx + 1}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    {isNext && (
                      <span className="text-[10px] uppercase tracking-widest font-bold text-emerald-400">
                        Te toca
                      </span>
                    )}
                    {day.tag && (
                      <span className="px-2 py-0.5 bg-neutral-800 text-cyan-400 text-[10px] font-semibold rounded-md shrink-0">
                        {day.tag}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold leading-snug text-neutral-100 group-hover:text-emerald-400 transition-colors line-clamp-2">
                    {day.name}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5 truncate">
                    {day.exercises.length} ejercicios · {totalSets} series ·{' '}
                    {day.exercises.map((e) => e.name).join(', ') || 'Sin ejercicios'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="px-4 py-2 bg-emerald-500 group-hover:bg-emerald-400 text-black text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-500/20 shrink-0 transition-all"
              >
                <Play className="w-3.5 h-3.5 fill-black" />
                Comenzar
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
