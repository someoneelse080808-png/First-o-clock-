import {Check} from 'lucide-react';
import {
  formatMinutesSeconds,
  TOTAL_SESSION_SECONDS,
  type PomodoroPhase,
  type TimerStatus,
} from '../types/timer';

interface SessionProgressBarProps {
  phases: readonly PomodoroPhase[];
  currentPhaseIndex: number;
  remainingMs: number;
  status: TimerStatus;
}

export function SessionProgressBar({
  phases,
  currentPhaseIndex,
  remainingMs,
  status,
}: SessionProgressBarProps) {
  const totalSessionMs = TOTAL_SESSION_SECONDS * 1000;

  let elapsedMs = 0;
  if (status === 'completed') {
    elapsedMs = totalSessionMs;
  } else {
    for (let i = 0; i < currentPhaseIndex; i++) {
      elapsedMs += phases[i].durationSeconds * 1000;
    }
    const currentPhaseMs = phases[currentPhaseIndex].durationSeconds * 1000;
    elapsedMs += Math.max(0, currentPhaseMs - remainingMs);
  }

  const clampedElapsedMs = Math.min(totalSessionMs, Math.max(0, elapsedMs));
  const elapsedSeconds =
    status === 'completed'
      ? TOTAL_SESSION_SECONDS
      : Math.floor(clampedElapsedMs / 1000);
  const percentComplete = Math.min(
    100,
    Math.round((clampedElapsedMs / totalSessionMs) * 100),
  );

  return (
    <section
      aria-label="Total 1-hour session progress"
      className="w-full max-w-2xl mx-auto"
    >
      {/* Header row with unboxed metadata */}
      <div className="flex items-baseline justify-between gap-4 mb-3">
        <span className="text-xs sm:text-sm font-medium text-[#A3ADBF]">
          Total Session Progress
        </span>
        <div className="flex items-center gap-2 text-xs sm:text-sm font-mono tabular-nums text-[#E2E8F0]">
          <span>{formatMinutesSeconds(elapsedSeconds)}</span>
          <span className="text-[#546074]" aria-hidden="true">
            /
          </span>
          <span className="text-[#8E99AD]">60:00</span>
          <span className="text-[#546074]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#E5A952] font-medium">{percentComplete}%</span>
        </div>
      </div>

      {/* Proportional 4-segment visual progress bar (25m · 5m · 25m · 5m) */}
      <div
        className="flex w-full h-2.5 gap-1.5"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentComplete}
        aria-valuetext={`${percentComplete}% of 60-minute study session completed`}
      >
        {phases.map((phase, idx) => {
          const phaseMs = phase.durationSeconds * 1000;
          let fillRatio = 0;

          if (status === 'completed' || idx < currentPhaseIndex) {
            fillRatio = 1;
          } else if (idx === currentPhaseIndex) {
            fillRatio = Math.max(0, Math.min(1, (phaseMs - remainingMs) / phaseMs));
          }

          const fillColor =
            phase.type === 'STUDY' ? 'bg-[#E5A952]' : 'bg-[#5BB5A2]';

          return (
            <div
              key={phase.id}
              style={{flexGrow: phase.durationSeconds}}
              className="relative h-full bg-white/[0.07] rounded-full overflow-hidden"
              title={`${phase.title} (${phase.durationSeconds / 60} min)`}
            >
              <div
                className={`h-full w-full ${fillColor} rounded-full origin-left`}
                style={{
                  transform: `scaleX(${fillRatio})`,
                  transition:
                    status === 'running'
                      ? 'transform 120ms linear'
                      : 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Phase breakdown legend */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
        {phases.map((phase, idx) => {
          const isCompleted = status === 'completed' || idx < currentPhaseIndex;
          const isCurrent = status !== 'completed' && idx === currentPhaseIndex;
          const minutes = phase.durationSeconds / 60;
          const isStudy = phase.type === 'STUDY';

          return (
            <div
              key={phase.id}
              className={`flex items-center justify-between px-3 py-2 rounded-lg border transition-colors duration-200 ${
                isCurrent
                  ? isStudy
                    ? 'bg-[#E5A952]/[0.08] border-[#E5A952]/30 text-[#F5F7FA]'
                    : 'bg-[#5BB5A2]/[0.08] border-[#5BB5A2]/30 text-[#F5F7FA]'
                  : isCompleted
                    ? 'bg-[#121722] border-white/[0.06] text-[#9CA6B8]'
                    : 'bg-transparent border-white/[0.05] text-[#6E788B]'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {isCompleted ? (
                  <Check
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isStudy ? 'text-[#E5A952]' : 'text-[#5BB5A2]'
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className={`text-[11px] font-mono tabular-nums shrink-0 ${
                      isCurrent
                        ? isStudy
                          ? 'text-[#E5A952]'
                          : 'text-[#5BB5A2]'
                        : 'text-[#546074]'
                    }`}
                  >
                    {idx + 1}.
                  </span>
                )}
                <span className="text-xs font-medium truncate">
                  {phase.shortLabel}
                </span>
              </div>
              <span className="text-[11px] font-mono tabular-nums shrink-0 opacity-80">
                {minutes}m
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
