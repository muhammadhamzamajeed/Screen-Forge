/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AudioSpectrumController {
  startMicrophone: () => Promise<{ ok: boolean; error?: string }>;
  stop: () => void;
  sampleBands: (count: number, timeSec: number, mode: 'none' | 'pulse-synth' | 'microphone') => number[];
  isMicActive: () => boolean;
}

export function createAudioSpectrumController(): AudioSpectrumController {
  let ctx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let stream: MediaStream | null = null;
  let freqData: Uint8Array<ArrayBuffer> | null = null;
  let micActive = false;

  const stop = () => {
    micActive = false;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    if (ctx) {
      ctx.close().catch(() => undefined);
      ctx = null;
    }
    analyser = null;
    freqData = null;
  };

  const startMicrophone = async (): Promise<{ ok: boolean; error?: string }> => {
    stop();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return { ok: false, error: 'Microphone capture is unavailable in this environment.' };
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AudioCtx();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      micActive = true;
      return { ok: true };
    } catch (err) {
      stop();
      return { ok: false, error: err instanceof Error ? err.message : 'Microphone permission denied.' };
    }
  };

  const sampleBands = (
    count: number,
    timeSec: number,
    mode: 'none' | 'pulse-synth' | 'microphone'
  ): number[] => {
    if (mode === 'microphone' && micActive && analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      const out: number[] = [];
      const step = Math.max(1, Math.floor(freqData.length / count));
      for (let i = 0; i < count; i++) {
        let sum = 0;
        for (let j = 0; j < step; j++) {
          sum += freqData[Math.min(freqData.length - 1, i * step + j)];
        }
        out.push(Math.min(1, sum / (step * 255)));
      }
      return out;
    }

    if (mode === 'pulse-synth') {
      const out: number[] = [];
      for (let i = 0; i < count; i++) {
        const phase = timeSec * 3.1 + i * 0.42;
        const beat = Math.pow(0.5 + 0.5 * Math.sin(timeSec * 2.2), 2);
        const val = 0.18 + beat * 0.38 + 0.25 * Math.abs(Math.sin(phase));
        out.push(Math.min(1, val));
      }
      return out;
    }

    return new Array(count).fill(0);
  };

  return {
    startMicrophone,
    stop,
    sampleBands,
    isMicActive: () => micActive,
  };
}
