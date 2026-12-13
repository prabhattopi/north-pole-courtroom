import { SpeakerId, StampType } from "./types";

let audioCtx: AudioContext | null = null;
let activeUtteranceRef: SpeechSynthesisUtterance | null = null;
let activeSafetyTimer: ReturnType<typeof setTimeout> | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "triangle",
  volume = 0.08,
  delay = 0
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playSpeakerBlip(speaker: SpeakerId) {
  switch (speaker) {
    case "practical":
      playTone(440, 0.09, "square", 0.04);
      playTone(554, 0.09, "triangle", 0.04, 0.05);
      break;
    case "sentimental":
      playTone(523.25, 0.14, "sine", 0.07);
      playTone(659.25, 0.18, "sine", 0.06, 0.07);
      break;
    case "chaotic":
      playTone(740, 0.07, "sawtooth", 0.04);
      playTone(987, 0.08, "sawtooth", 0.04, 0.05);
      playTone(587, 0.09, "triangle", 0.05, 0.1);
      break;
    case "santa":
      playTone(196, 0.18, "triangle", 0.09);
      playTone(246.94, 0.22, "triangle", 0.08, 0.09);
      break;
  }
}

export function playStampSound(stamp?: StampType) {
  if (!stamp) return;
  if (stamp === "ORDER!") {
    playGavelSound();
    return;
  }
  playTone(293.66, 0.16, "sawtooth", 0.05);
  playTone(440, 0.22, "triangle", 0.08, 0.02);
  playTone(587.33, 0.24, "square", 0.04, 0.04);
}

export function playGavelSound() {
  playTone(130, 0.12, "triangle", 0.16, 0);
  playTone(85, 0.14, "sine", 0.18, 0.01);
  playTone(135, 0.12, "triangle", 0.16, 0.22);
  playTone(85, 0.16, "sine", 0.18, 0.23);
}

export function playVerdictFanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, 0.28, "triangle", 0.08, idx * 0.09);
  });
}

export function stopSpeech() {
  if (activeSafetyTimer) {
    clearTimeout(activeSafetyTimer);
    activeSafetyTimer = null;
  }
  activeUtteranceRef = null;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function pickVoiceForSpeaker(
  voices: SpeechSynthesisVoice[],
  speaker: SpeakerId
): SpeechSynthesisVoice | undefined {
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const pool = english.length > 0 ? english : voices;
  if (pool.length === 0) return undefined;

  const idxMap: Record<SpeakerId, number> = {
    practical: 0,
    sentimental: 1 % pool.length,
    chaotic: 2 % pool.length,
    santa: 3 % pool.length,
  };
  return pool[idxMap[speaker]];
}

export function speakLine(
  text: string,
  speaker: SpeakerId,
  enabled: boolean,
  onComplete?: () => void,
  onStart?: () => void
) {
  stopSpeech();

  if (
    !enabled ||
    typeof window === "undefined" ||
    !("speechSynthesis" in window)
  ) {
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  activeUtteranceRef = utterance;

  const voices = window.speechSynthesis.getVoices();
  const chosenVoice = pickVoiceForSpeaker(voices, speaker);
  if (chosenVoice) {
    utterance.voice = chosenVoice;
  }

  switch (speaker) {
    case "practical":
      utterance.pitch = 0.98;
      utterance.rate = 1.05;
      break;
    case "sentimental":
      utterance.pitch = 1.24;
      utterance.rate = 0.96;
      break;
    case "chaotic":
      utterance.pitch = 1.45;
      utterance.rate = 1.18;
      break;
    case "santa":
      utterance.pitch = 0.72;
      utterance.rate = 0.92;
      break;
  }

  utterance.volume = 0.95;

  let finished = false;
  const finishOnce = () => {
    if (finished) return;
    finished = true;
    if (activeSafetyTimer) {
      clearTimeout(activeSafetyTimer);
      activeSafetyTimer = null;
    }
    if (activeUtteranceRef === utterance) {
      activeUtteranceRef = null;
      onComplete?.();
    }
  };

  utterance.onstart = () => {
    if (activeUtteranceRef === utterance) {
      onStart?.();
    }
  };
  utterance.onend = finishOnce;
  utterance.onerror = finishOnce;

  // Safety fallback in case browser TTS stalls on a long line
  const maxDurationMs = Math.max(7000, Math.min(20000, text.length * 95));
  activeSafetyTimer = setTimeout(finishOnce, maxDurationMs);

  window.speechSynthesis.speak(utterance);
}
