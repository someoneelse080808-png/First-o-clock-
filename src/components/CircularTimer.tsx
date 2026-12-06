import {BookOpen, CheckCircle2, Coffee} from 'lucide-react';
import {
  formatMinutesSeconds,
  type PomodoroPhase,
  type TimerStatus,
} from '../types/timer';

interface CircularTimerProps {
  phase: PomodoroPhase;
  totalPhases: number;
  status: TimerStatus;
  remainingMs: number;
}

const DIAL_SIZE = 340;
const CENTER = DIAL_SIZE / 2;
const RING_RADIUS = 138;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TICK_COUNT = 60;

export function CircularTimer({
  phase,
  totalPhases,
  status,
  remainingMs,
}: CircularTimerProps) {
  const totalPhaseMs = phase.durationSeconds * 1000;
  const remainingFraction =
    status === 'completed'
      ? 1
      : Math.max(0, Math.min(1, remainingMs / totalPhaseMs));

  const strokeDashoffset = CIRCUMFERENCE * (1 - remainingFraction);

  const displaySeconds =
    status === 'completed' ? 0 : Math.ceil(remainingMs / 1000);
  const formattedTime = formatMinutesSeconds(displaySeconds);

  const isStudy = phase.type === 'STUDY';
  const accentStroke =
    status === 'completed'
      ? '#E8C57B'
      : isStudy
        ? '#E5A952'
        : '#5BB5A2';

  const glowColor =
    status === 'completed'
      ? 'rgba(232, 197, 123, 0.14)'
      : isStudy
        ? 'rgba(229, 169, 82, 0.14)'
        : 'rgba(91, 181, 162, 0.14)';

  return (
    <div
      className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[336px] sm:h-[336px] select-none"
      aria-live="off"
    >
      {/* Subtle ambient radial aura behind dial */}
      <div
        className="absolute inset-6 rounded-full blur-3xl transition-colors duration-700 pointer-events-none"
        style={{backgroundColor: glowColor}}
        aria-hidden="true"
      />

      <svg
        viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
        className="w-full h-full overflow-visible"
        role="img"
        aria-label={
          status === 'completed'
            ? 'One hour study session completed'
            : `${phase.type} phase, ${formattedTime} remaining`
        }
      >
        {/* Chronometer degree ticks */}
        <g aria-hidden="true">
          {Array.from({length: TICK_COUNT}).map((_, index) => {
            const angleDeg = index * (360 / TICK_COUNT) - 90;
            const angleRad = (angleDeg * Math.PI) / 180;
            const isMajor = index % 5 === 0;
            const outerR = 159;
            const innerR = isMajor ? 151 : 155;
            const x1 = CENTER + outerR * Math.cos(angleRad);
            const y1 = CENTER + outerR * Math.sin(angleRad);
            const x2 = CENTER + innerR * Math.cos(angleRad);
            const y2 = CENTER + innerR * Math.sin(angleRad);

            return (
              <line
                key={index}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={
                  isMajor
                    ? 'rgba(255, 255, 255, 0.22)'
                    : 'rgba(255, 255, 255, 0.08)'
                }
                strokeWidth={isMajor ? 1.5 : 1}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* Inner dial surface */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RING_RADIUS - 12}
          fill="#10151F"
          stroke="rgba(255, 255, 255, 0.06)"
          strokeWidth={1}
        />

        {/* Track ring */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RING_RADIUS}
          fill="none"
          stroke="rgba(255, 255, 255, 0.07)"
          strokeWidth={6}
        />

        {/* Active progress ring */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RING_RADIUS}
          fill="none"
          stroke={accentStroke}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(-90 ${CENTER} ${CENTER})`}
          style={{
            transition:
              status === 'running'
                ? 'stroke-dashoffset 120ms linear, stroke 400ms ease'
                : 'stroke-dashoffset 350ms cubic-bezier(0.16, 1, 0.3, 1), stroke 400ms ease',
          }}
        />
      </svg>

      {/* Centered readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        {status === 'completed' ? (
          <>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-[#E8C57B] mb-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>COMPLETED</span>
            </div>
            <div className="font-mono tabular-nums text-[3.25rem] sm:text-[4rem] font-medium leading-none tracking-tight text-[#F5F7FA]">
              60:00
            </div>
            <p className="mt-3 text-xs sm:text-sm text-[#9CA6B8] font-medium">
              Full hour finished
            </p>
          </>
        ) : (
          <>
            <div
              className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] mb-2 transition-colors duration-300"
              style={{color: accentStroke}}
            >
              {isStudy ? (
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Coffee className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{phase.type}</span>
            </div>

            <div className="font-mono tabular-nums text-[3.4rem] sm:text-[4.25rem] font-medium leading-none tracking-tight text-[#F5F7FA]">
              {formattedTime}
            </div>

            <p className="mt-3 text-xs sm:text-sm text-[#9CA6B8]">
              {phase.title}
              <span className="mx-1.5 text-[#546074]" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">
                {phase.index + 1} of {totalPhases}
              </span>
            </p>

            {status === 'paused' && (
              <p className="mt-1.5 text-xs font-medium text-[#CBD5E1]">
                Paused
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
