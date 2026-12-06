import type {PhaseType} from '../types/timer';

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  if (!audioContext) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    audioContext = new AudioCtx();
  }

  return audioContext;
}

export async function unlockAudio(): Promise<void> {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      // Ignore autoplay restriction errors until next user gesture
    }
  }
}

function playBellTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSeconds: number,
  durationSeconds: number,
  peakGain: number,
): void {
  const now = ctx.currentTime + startOffsetSeconds;

  const primaryOsc = ctx.createOscillator();
  const harmonicOsc = ctx.createOscillator();
  const gainNode = ctx.createGain();
  const harmonicGain = ctx.createGain();

  primaryOsc.type = 'sine';
  primaryOsc.frequency.setValueAtTime(frequency, now);

  harmonicOsc.type = 'triangle';
  harmonicOsc.frequency.setValueAtTime(frequency * 2, now);

  harmonicGain.gain.setValueAtTime(0.16, now);

  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(peakGain, now + 0.025);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);

  primaryOsc.connect(gainNode);
  harmonicOsc.connect(harmonicGain);
  harmonicGain.connect(gainNode);
  gainNode.connect(ctx.destination);

  primaryOsc.start(now);
  harmonicOsc.start(now);
  primaryOsc.stop(now + durationSeconds + 0.05);
  harmonicOsc.stop(now + durationSeconds + 0.05);
}

export function playPhaseTransitionSound(
  enteringPhaseType: PhaseType,
  isMuted: boolean,
): void {
  if (isMuted) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  if (ctx.state === 'suspended') {
    void ctx.resume();
  }

  if (enteringPhaseType === 'BREAK') {
    // Gentle descending chime signaling rest after study
    playBellTone(ctx, 659.25, 0.0, 1.15, 0.16); // E5
    playBellTone(ctx, 523.25, 0.24, 1.4, 0.14); // C5
  } else {
    // Clear ascending chime signaling return to focused study
    playBellTone(ctx, 440.0, 0.0, 0.9, 0.14); // A4
    playBellTone(ctx, 554.37, 0.2, 0.95, 0.14); // C#5
    playBellTone(ctx, 659.25, 0.4, 1.35, 0.16); // E5
  }
}

export function playCompletionSound(isMuted: boolean): void {
  if (isMuted) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  if (ctx.state === 'suspended') {
    void ctx.resume();
  }

  // Warm four-note academic resolution chord
  playBellTone(ctx, 523.25, 0.0, 1.6, 0.13); // C5
  playBellTone(ctx, 659.25, 0.18, 1.6, 0.13); // E5
  playBellTone(ctx, 783.99, 0.36, 1.7, 0.13); // G5
  playBellTone(ctx, 1046.5, 0.56, 2.2, 0.15); // C6
}
