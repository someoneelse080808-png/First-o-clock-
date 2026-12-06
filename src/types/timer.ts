export type PhaseType = 'STUDY' | 'BREAK';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface PomodoroPhase {
  id: string;
  index: number;
  type: PhaseType;
  title: string;
  shortLabel: string;
  durationSeconds: number;
}

export const POMODORO_PHASES: readonly PomodoroPhase[] = [
  {
    id: 'study-1',
    index: 0,
    type: 'STUDY',
    title: 'First Study Session',
    shortLabel: 'Study 1',
    durationSeconds: 25 * 60,
  },
  {
    id: 'break-1',
    index: 1,
    type: 'BREAK',
    title: 'First Break',
    shortLabel: 'Break 1',
    durationSeconds: 5 * 60,
  },
  {
    id: 'study-2',
    index: 2,
    type: 'STUDY',
    title: 'Second Study Session',
    shortLabel: 'Study 2',
    durationSeconds: 25 * 60,
  },
  {
    id: 'break-2',
    index: 3,
    type: 'BREAK',
    title: 'Final Break',
    shortLabel: 'Break 2',
    durationSeconds: 5 * 60,
  },
] as const;

export const TOTAL_SESSION_SECONDS = POMODORO_PHASES.reduce(
  (sum, phase) => sum + phase.durationSeconds,
  0,
);

export const STUDY_MOTIVATIONS: readonly string[] = [
  'Deep comprehension grows quietly in uninterrupted minutes.',
  'Stay with one idea until its structure becomes clear.',
  'Small, steady blocks of attention build lasting mastery.',
  'Read slowly, think carefully, and let distractions pass.',
  'Every focused minute compounds into genuine understanding.',
  'Clarity arrives when you give a single problem your full presence.',
  'Consistent focus outperforms hurried effort.',
  'Hold a calm, unhurried pace through this study block.',
];

export const BREAK_MESSAGES: readonly string[] = [
  'Step back briefly, relax your shoulders, and let the material settle.',
  'Rest your eyes on a distant point and take a slow breath.',
  'Drink a glass of water and stretch gently before the next block.',
  'A quiet pause keeps your focus sharp for the remainder of the hour.',
];

export function formatMinutesSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
