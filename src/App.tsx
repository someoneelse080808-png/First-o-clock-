import {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowRight,
  Award,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {CircularTimer} from './components/CircularTimer';
import {SessionProgressBar} from './components/SessionProgressBar';
import {
  BREAK_MESSAGES,
  formatMinutesSeconds,
  POMODORO_PHASES,
  STUDY_MOTIVATIONS,
  type PhaseType,
  type TimerStatus,
} from './types/timer';
import {
  playCompletionSound,
  playPhaseTransitionSound,
  unlockAudio,
} from './utils/sound';

const INITIAL_PHASE = POMODORO_PHASES[0];
const INITIAL_REMAINING_MS = INITIAL_PHASE.durationSeconds * 1000;

export default function App() {
  const [status, setStatus] = useState<TimerStatus>('idle');
  const [phaseIndex, setPhaseIndex] = useState<number>(0);
  const [remainingMs, setRemainingMs] = useState<number>(INITIAL_REMAINING_MS);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Authoritative refs prevent stale closures, double timers, and StrictMode audio duplication
  const statusRef = useRef<TimerStatus>('idle');
  const phaseIndexRef = useRef<number>(0);
  const remainingMsRef = useRef<number>(INITIAL_REMAINING_MS);
  const lastTickRef = useRef<number>(0);
  const intervalIdRef = useRef<number | null>(null);
  const isMutedRef = useRef<boolean>(false);

  isMutedRef.current = isMuted;

  const clearTimerInterval = useCallback(() => {
    if (intervalIdRef.current !== null) {
      window.clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }
  }, []);

  const advanceClock = useCallback(() => {
    if (statusRef.current !== 'running') {
      return;
    }

    const now = Date.now();
    const elapsed = Math.max(0, now - lastTickRef.current);
    lastTickRef.current = now;

    if (elapsed === 0) {
      return;
    }

    let nextRemaining = remainingMsRef.current - elapsed;
    let nextPhaseIdx = phaseIndexRef.current;
    let enteredPhaseType: PhaseType | null = null;
    let finishedSession = false;

    while (nextRemaining <= 0) {
      if (nextPhaseIdx < POMODORO_PHASES.length - 1) {
        nextPhaseIdx += 1;
        nextRemaining += POMODORO_PHASES[nextPhaseIdx].durationSeconds * 1000;
        enteredPhaseType = POMODORO_PHASES[nextPhaseIdx].type;
      } else {
        nextRemaining = 0;
        finishedSession = true;
        break;
      }
    }

    remainingMsRef.current = nextRemaining;
    phaseIndexRef.current = nextPhaseIdx;

    if (finishedSession) {
      statusRef.current = 'completed';
      clearTimerInterval();
      setPhaseIndex(nextPhaseIdx);
      setRemainingMs(0);
      setStatus('completed');
      playCompletionSound(isMutedRef.current);
      return;
    }

    if (enteredPhaseType !== null) {
      playPhaseTransitionSound(enteredPhaseType, isMutedRef.current);
    }

    setPhaseIndex(nextPhaseIdx);
    setRemainingMs(nextRemaining);
  }, [clearTimerInterval]);

  useEffect(() => {
    if (status !== 'running') {
      clearTimerInterval();
      return;
    }

    clearTimerInterval();
    lastTickRef.current = Date.now();
    intervalIdRef.current = window.setInterval(advanceClock, 100);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        advanceClock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimerInterval();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [status, advanceClock, clearTimerInterval]);

  const handleStart = useCallback(() => {
    if (statusRef.current !== 'idle') {
      return;
    }
    void unlockAudio();
    lastTickRef.current = Date.now();
    statusRef.current = 'running';
    setStatus('running');
  }, []);

  const handlePause = useCallback(() => {
    if (statusRef.current !== 'running') {
      return;
    }
    advanceClock();
    if (statusRef.current !== 'running') {
      return;
    }
    clearTimerInterval();
    statusRef.current = 'paused';
    setStatus('paused');
  }, [advanceClock, clearTimerInterval]);

  const handleResume = useCallback(() => {
    if (statusRef.current !== 'paused') {
      return;
    }
    void unlockAudio();
    lastTickRef.current = Date.now();
    statusRef.current = 'running';
    setStatus('running');
  }, []);

  const handleReset = useCallback(() => {
    clearTimerInterval();
    statusRef.current = 'idle';
    phaseIndexRef.current = 0;
    remainingMsRef.current = INITIAL_REMAINING_MS;
    setStatus('idle');
    setPhaseIndex(0);
    setRemainingMs(INITIAL_REMAINING_MS);
  }, [clearTimerInterval]);

  const handleStartNewSession = useCallback(() => {
    clearTimerInterval();
    void unlockAudio();
    phaseIndexRef.current = 0;
    remainingMsRef.current = INITIAL_REMAINING_MS;
    lastTickRef.current = Date.now();
    statusRef.current = 'running';
    setPhaseIndex(0);
    setRemainingMs(INITIAL_REMAINING_MS);
    setStatus('running');
  }, [clearTimerInterval]);

  // Keep browser tab title synchronized with active countdown
  const currentPhase = POMODORO_PHASES[phaseIndex];
  const nextPhase =
    phaseIndex < POMODORO_PHASES.length - 1
      ? POMODORO_PHASES[phaseIndex + 1]
      : null;

  useEffect(() => {
    if (status === 'running' || status === 'paused') {
      const formatted = formatMinutesSeconds(Math.ceil(remainingMs / 1000));
      const pausedPrefix = status === 'paused' ? 'Paused · ' : '';
      document.title = `${pausedPrefix}${formatted} · ${currentPhase.type} — Scholar's Hour`;
    } else if (status === 'completed') {
      document.title = "60:00 Complete — Scholar's Hour";
    } else {
      document.title = "Scholar's Hour — 1-Hour Pomodoro Study Timer";
    }
  }, [status, remainingMs, currentPhase.type]);

  // Spacebar shortcut for Start / Pause / Resume when not focused on a button
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space') {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'BUTTON' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      if (statusRef.current === 'idle') {
        handleStart();
      } else if (statusRef.current === 'running') {
        handlePause();
      } else if (statusRef.current === 'paused') {
        handleResume();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStart, handlePause, handleResume]);

  // Determine calm motivational / break / completion message
  let guidanceMessage = '';
  if (status === 'completed') {
    guidanceMessage =
      'Well done. You completed a full 60-minute study hour with sustained focus and mindful rest.';
  } else if (status === 'idle') {
    guidanceMessage =
      'Prepare your desk, silence notifications, and begin your first 25-minute block of deep study.';
  } else if (currentPhase.type === 'STUDY') {
    const totalPhaseMs = currentPhase.durationSeconds * 1000;
    const elapsedPhaseMinutes = Math.floor(
      Math.max(0, totalPhaseMs - remainingMs) / 60000,
    );
    const fiveMinStep = Math.floor(elapsedPhaseMinutes / 5);
    const phaseOffset = currentPhase.index === 2 ? 4 : 0;
    guidanceMessage =
      STUDY_MOTIVATIONS[
        (phaseOffset + fiveMinStep) % STUDY_MOTIVATIONS.length
      ];
  } else {
    const breakIdx = currentPhase.index === 1 ? 0 : 2;
    const elapsedBreakMinutes = Math.floor(
      Math.max(0, currentPhase.durationSeconds * 1000 - remainingMs) / 60000,
    );
    guidanceMessage =
      BREAK_MESSAGES[(breakIdx + (elapsedBreakMinutes >= 2 ? 1 : 0)) % BREAK_MESSAGES.length];
  }

  const isStudyPhase = currentPhase.type === 'STUDY';
  const isAtInitialIdle =
    status === 'idle' &&
    phaseIndex === 0 &&
    remainingMs === INITIAL_REMAINING_MS;

  return (
    <div className="min-h-dvh flex flex-col bg-[#0B0E14] text-[#F1F3F6] relative overflow-x-hidden">
      {/* Subtle atmospheric top desk-lamp wash */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] transition-opacity duration-700"
        style={{
          background:
            status === 'completed'
              ? 'radial-gradient(ellipse 65% 50% at 50% 0%, rgba(232, 197, 123, 0.08), transparent)'
              : isStudyPhase
                ? 'radial-gradient(ellipse 65% 50% at 50% 0%, rgba(229, 169, 82, 0.07), transparent)'
                : 'radial-gradient(ellipse 65% 50% at 50% 0%, rgba(91, 181, 162, 0.07), transparent)',
        }}
        aria-hidden="true"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 w-full border-b border-white/[0.06]">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <span className="font-serif text-lg sm:text-xl font-medium tracking-tight text-[#F5F7FA] whitespace-nowrap shrink-0">
            Scholar&apos;s Hour
          </span>

          <p className="hidden md:flex items-center gap-2 text-xs text-[#8E99AD] whitespace-nowrap">
            <span>25m Study</span>
            <span className="text-[#475569]" aria-hidden="true">
              ·
            </span>
            <span>5m Break</span>
            <span className="text-[#475569]" aria-hidden="true">
              ·
            </span>
            <span>25m Study</span>
            <span className="text-[#475569]" aria-hidden="true">
              ·
            </span>
            <span>5m Break</span>
          </p>

          <button
            type="button"
            onClick={() => {
              void unlockAudio();
              setIsMuted((prev) => !prev);
            }}
            aria-label={
              isMuted
                ? 'Unmute phase transition chime'
                : 'Mute phase transition chime'
            }
            aria-pressed={isMuted}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A952]"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-[#8E99AD]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#E5A952]" aria-hidden="true" />
            )}
            <span>{isMuted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>
      </header>

      {/* Main Distraction-Free Study Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-8 py-8 sm:py-12">
        <div className="w-full max-w-3xl mx-auto flex flex-col items-center">
          {/* Circular Timer Dial */}
          <CircularTimer
            phase={currentPhase}
            totalPhases={POMODORO_PHASES.length}
            status={status}
            remainingMs={remainingMs}
          />

          {/* Completion Banner or Motivational Message */}
          <div className="mt-7 sm:mt-8 max-w-xl text-center min-h-[3.75rem] flex flex-col items-center justify-center">
            {status === 'completed' ? (
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-sm font-medium text-[#E8C57B]">
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>1-Hour Pomodoro Session Complete</span>
                </div>
                <p className="font-serif text-lg sm:text-xl leading-relaxed text-[#E2E8F0] text-balance">
                  {guidanceMessage}
                </p>
              </div>
            ) : (
              <p
                key={`${currentPhase.id}-${guidanceMessage}`}
                className="font-serif text-base sm:text-lg leading-relaxed text-[#CBD5E1] text-balance transition-opacity duration-500"
              >
                &ldquo;{guidanceMessage}&rdquo;
              </p>
            )}
          </div>

          {/* Primary Timer Controls */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            {status === 'idle' && (
              <button
                type="button"
                onClick={handleStart}
                className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-7 py-3 rounded-xl bg-[#E5A952] text-[#0B0E14] font-semibold text-sm hover:bg-[#EEB868] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A952]"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Start Session</span>
              </button>
            )}

            {status === 'running' && (
              <button
                type="button"
                onClick={handlePause}
                className={`inline-flex items-center justify-center gap-2.5 min-h-[48px] px-7 py-3 rounded-xl font-semibold text-sm active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isStudyPhase
                    ? 'bg-[#E5A952] text-[#0B0E14] hover:bg-[#EEB868] focus-visible:outline-[#E5A952]'
                    : 'bg-[#5BB5A2] text-[#0B0E14] hover:bg-[#6EC4B2] focus-visible:outline-[#5BB5A2]'
                }`}
              >
                <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Pause</span>
              </button>
            )}

            {status === 'paused' && (
              <button
                type="button"
                onClick={handleResume}
                className={`inline-flex items-center justify-center gap-2.5 min-h-[48px] px-7 py-3 rounded-xl font-semibold text-sm active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isStudyPhase
                    ? 'bg-[#E5A952] text-[#0B0E14] hover:bg-[#EEB868] focus-visible:outline-[#E5A952]'
                    : 'bg-[#5BB5A2] text-[#0B0E14] hover:bg-[#6EC4B2] focus-visible:outline-[#5BB5A2]'
                }`}
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Resume</span>
              </button>
            )}

            {status === 'completed' && (
              <button
                type="button"
                onClick={handleStartNewSession}
                className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-7 py-3 rounded-xl bg-[#E8C57B] text-[#0B0E14] font-semibold text-sm hover:bg-[#F0D18F] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C57B]"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Start New Hour</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              disabled={isAtInitialIdle}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl border border-white/[0.1] bg-[#121722] text-[#E2E8F0] font-medium text-sm hover:bg-[#19202F] hover:border-white/[0.18] active:scale-[0.98] transition-all duration-150 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94A3B8]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          {/* Next Phase Indicator */}
          <div className="mt-5 flex items-center justify-center gap-2 text-xs sm:text-sm text-[#8E99AD]">
            {status === 'completed' ? (
              <span>
                50 minutes of study and 10 minutes of rest completed
              </span>
            ) : nextPhase ? (
              <>
                <span className="text-[#6E788B]">Next phase</span>
                <ArrowRight
                  className="w-3.5 h-3.5 text-[#546074] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-[#CBD5E1] font-medium">
                  {nextPhase.title}
                </span>
                <span className="text-[#546074]" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-[#9CA6B8]">
                  {nextPhase.durationSeconds / 60}:00 ({nextPhase.type})
                </span>
              </>
            ) : (
              <>
                <span className="text-[#6E788B]">Next</span>
                <ArrowRight
                  className="w-3.5 h-3.5 text-[#546074] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-[#CBD5E1] font-medium">
                  1-Hour Session Complete
                </span>
              </>
            )}
          </div>

          {/* Hairline Divider & Total 60-Minute Progress */}
          <div className="w-full max-w-2xl border-t border-white/[0.06] mt-9 pt-7">
            <SessionProgressBar
              phases={POMODORO_PHASES}
              currentPhaseIndex={phaseIndex}
              remainingMs={remainingMs}
              status={status}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
