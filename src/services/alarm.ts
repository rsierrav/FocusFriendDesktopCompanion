export type AlarmTone = "focus" | "break";

let audioContext: AudioContext | null = null;
let intervalId: number | null = null;
let activeNodes: AudioNode[] = [];

function getContext(): AudioContext {
  audioContext ??= new AudioContext();
  return audioContext;
}

function stopActiveNodes(): void {
  activeNodes.forEach((node) => {
    if ("stop" in node && typeof node.stop === "function") {
      try {
        node.stop();
      } catch {
        // Already stopped.
      }
    }
  });
  activeNodes = [];
}

function playBeep(tone: AlarmTone, volume: number): void {
  const context = getContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = tone === "focus" ? "triangle" : "sine";
  oscillator.frequency.value = tone === "focus" ? 880 : 523.25;
  gain.gain.value = Math.min(1, Math.max(0, volume));

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + (tone === "focus" ? 0.45 : 0.25));
  activeNodes.push(oscillator);
}

export async function startAlarm(
  tone: AlarmTone,
  volume: number,
  repeat: boolean
): Promise<void> {
  stopAlarm();
  const context = getContext();
  if (context.state === "suspended") {
    await context.resume();
  }

  playBeep(tone, volume);

  if (repeat) {
    intervalId = window.setInterval(() => playBeep(tone, volume), tone === "focus" ? 900 : 1400);
  }
}

export async function prepareAudio(): Promise<void> {
  try {
    const context = getContext();
    if (context.state === "suspended") {
      await context.resume();
    }
  } catch {
    // Audio setup can fail in non-browser test environments.
  }
}

export function stopAlarm(): void {
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
  stopActiveNodes();
}
