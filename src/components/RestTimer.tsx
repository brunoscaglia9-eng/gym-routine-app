import { useState, useEffect, useRef } from 'react';
import { Play, Pause, Plus, Minus, RotateCcw, X, Minimize2, Maximize2, Bell } from 'lucide-react';
import { playTimerWarning, playTimerComplete } from '../utils/audio';

interface RestTimerProps {
  initialSeconds: number;
  // Cambia en cada serie completada: reinicia el reloj aunque el descanso sea el mismo
  startToken?: number;
  isOpen: boolean;
  onClose: () => void;
  soundEnabled: boolean;
}

export const RestTimer: React.FC<RestTimerProps> = ({
  initialSeconds,
  startToken = 0,
  isOpen,
  onClose,
  soundEnabled,
}) => {
  // El tiempo se calcula contra el reloj real (endsAt), así no se atrasa
  // cuando el celular bloquea la pantalla y frena los intervalos.
  const [endsAt, setEndsAt] = useState(() => Date.now() + initialSeconds * 1000);
  const [pausedLeft, setPausedLeft] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [isMinimized, setIsMinimized] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(initialSeconds);
  const lastAnnounced = useRef<number | null>(null);

  const isRunning = pausedLeft === null;
  const timeLeft = isRunning ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : pausedLeft;

  useEffect(() => {
    const t = Date.now();
    setTotalSeconds(initialSeconds);
    setEndsAt(t + initialSeconds * 1000);
    setNow(t);
    setPausedLeft(null);
    lastAnnounced.current = null;
  }, [initialSeconds, startToken]);

  useEffect(() => {
    if (!isOpen || !isRunning) return undefined;
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [isOpen, isRunning]);

  // Avisos sonoros a los 3-2-1 y al terminar (una sola vez por segundo)
  useEffect(() => {
    if (!isOpen || !isRunning || lastAnnounced.current === timeLeft) return;
    lastAnnounced.current = timeLeft;
    if (timeLeft === 0) {
      if (soundEnabled) playTimerComplete();
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([200, 100, 200]);
      }
    } else if (timeLeft <= 3 && soundEnabled) {
      playTimerWarning();
    }
  }, [timeLeft, isOpen, isRunning, soundEnabled]);

  const toggleRunning = () => {
    if (isRunning) {
      setPausedLeft(timeLeft);
    } else {
      const t = Date.now();
      setEndsAt(t + (pausedLeft ?? 0) * 1000);
      setNow(t);
      setPausedLeft(null);
    }
  };

  if (!isOpen) return null;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent = totalSeconds > 0 ? Math.min(100, ((totalSeconds - timeLeft) / totalSeconds) * 100) : 100;

  const addSeconds = (val: number) => {
    if (isRunning) {
      const t = Date.now();
      setEndsAt((prev) => Math.max(t, prev + val * 1000));
      setNow(t);
    } else {
      setPausedLeft((prev) => Math.max(0, (prev ?? 0) + val));
    }
    if (timeLeft + val > 3) lastAnnounced.current = null;
    setTotalSeconds((prev) => Math.max(prev, timeLeft + val));
  };

  const resetTimer = () => {
    const t = Date.now();
    setEndsAt(t + totalSeconds * 1000);
    setNow(t);
    setPausedLeft(null);
    lastAnnounced.current = null;
  };

  // Minimized floating pill (e.g. at bottom right)
  if (isMinimized) {
    return (
      <div className="fixed bottom-20 right-4 z-50 flex items-center gap-2 bg-neutral-900 border border-amber-500/50 shadow-xl shadow-amber-500/10 px-3 py-2 rounded-full text-neutral-100 animate-in slide-in-from-bottom duration-200">
        <div className={`w-2.5 h-2.5 rounded-full ${timeLeft === 0 ? 'bg-emerald-500 animate-ping' : 'bg-amber-400 animate-pulse'}`} />
        <span className="font-mono text-sm font-bold text-amber-400">
          {formatTime(timeLeft)}
        </span>
        <button
          onClick={toggleRunning}
          className="p-1 hover:text-white text-neutral-400"
          title={isRunning ? 'Pausar' : 'Reanudar'}
        >
          {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          onClick={() => setIsMinimized(false)}
          className="p-1 hover:text-white text-neutral-400"
          title="Maximizar"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onClose}
          className="p-1 hover:text-red-400 text-neutral-400"
          title="Cerrar"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-sm bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-2xl text-center">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <Bell className="w-4 h-4" />
            Descanso entre Series
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMinimized(true)}
              className="p-1.5 text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800 rounded-lg"
              title="Minimizar"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800 rounded-lg"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Circular Countdown Progress */}
        <div className="relative w-48 h-48 mx-auto my-4 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            {/* Background Circle */}
            <circle
              cx="50"
              cy="50"
              r="44"
              className="stroke-neutral-800 fill-none"
              strokeWidth="7"
            />
            {/* Progress Circle */}
            <circle
              cx="50"
              cy="50"
              r="44"
              className={`transition-all duration-300 fill-none ${
                timeLeft === 0 ? 'stroke-emerald-400' : 'stroke-amber-400'
              }`}
              strokeWidth="7"
              strokeDasharray={276.46}
              strokeDashoffset={276.46 - (276.46 * progressPercent) / 100}
              strokeLinecap="round"
            />
          </svg>

          {/* Time digits */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`font-mono text-4xl font-extrabold tracking-tight ${
                timeLeft === 0 ? 'text-emerald-400 animate-bounce' : 'text-neutral-100'
              }`}
            >
              {formatTime(timeLeft)}
            </span>
            <span className="text-xs text-neutral-400 font-medium mt-1">
              {timeLeft === 0 ? '¡Listo para la siguiente serie!' : isRunning ? 'Descansando...' : 'En pausa'}
            </span>
          </div>
        </div>

        {/* Quick Add / Sub controls */}
        <div className="flex justify-center items-center gap-2 mb-6">
          <button
            onClick={() => addSeconds(-15)}
            className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-xl text-xs font-semibold flex items-center gap-1 active:scale-95 transition-all"
          >
            <Minus className="w-3.5 h-3.5" /> 15s
          </button>
          <button
            onClick={() => addSeconds(15)}
            className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-xl text-xs font-semibold flex items-center gap-1 active:scale-95 transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> 15s
          </button>
          <button
            onClick={() => addSeconds(30)}
            className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-xl text-xs font-semibold flex items-center gap-1 active:scale-95 transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> 30s
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={resetTimer}
            className="p-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-2xl active:scale-95 transition-all"
            title="Reiniciar"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            onClick={toggleRunning}
            className={`flex-1 py-3 px-6 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg ${
              isRunning
                ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/20'
                : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-500/20'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-5 h-5" /> Pausar
              </>
            ) : (
              <>
                <Play className="w-5 h-5" /> Reanudar
              </>
            )}
          </button>

          <button
            onClick={onClose}
            className="py-3 px-4 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-2xl text-xs font-semibold active:scale-95 transition-all"
          >
            Saltar
          </button>
        </div>
      </div>
    </div>
  );
};
