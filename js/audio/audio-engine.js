export function midiToFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function createVoicingSchedule(
  positions,
  { startTime = 0, strumDelay = 0.035 } = {}
) {
  return [...positions]
    .sort((a, b) => a.midi - b.midi)
    .map((position, index) => ({
      midi: position.midi,
      time: startTime + index * strumDelay,
      pan: positions.length <= 1 ? 0 : -0.28 + (index / (positions.length - 1)) * 0.56
    }));
}

export function createProgressionSchedule(
  voicings,
  { startTime = 0, tempo = 92, beatsPerChord = 2 } = {}
) {
  const secondsPerChord = (60 / tempo) * beatsPerChord;
  return voicings.map((voicing, chordIndex) => ({
    chordIndex,
    time: startTime + chordIndex * secondsPerChord,
    duration: secondsPerChord,
    notes: createVoicingSchedule(voicing.positions, {
      startTime: startTime + chordIndex * secondsPerChord
    })
  }));
}

function defaultContextFactory() {
  const AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!AudioContextClass) return null;
  return new AudioContextClass({ latencyHint: "interactive" });
}

function createPluckBuffer(context, frequency, duration, random) {
  const frameCount = Math.ceil(context.sampleRate * duration);
  const buffer = context.createBuffer(1, frameCount, context.sampleRate);
  const output = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(context.sampleRate / frequency));
  const ring = new Float32Array(period);
  const pickPoint = Math.max(1, Math.floor(period * 0.22));
  let smoothedNoise = 0;

  for (let index = 0; index < period; index += 1) {
    // A real pick displaces the string around one point instead of exciting
    // every harmonic equally. Mix that triangular displacement with filtered
    // noise to retain the crisp attack without the old buzzy texture.
    const displacement =
      index <= pickPoint
        ? index / pickPoint
        : (period - index) / Math.max(1, period - pickPoint);
    smoothedNoise = smoothedNoise * 0.38 + (random() * 2 - 1) * 0.62;
    ring[index] = displacement * 0.38 + smoothedNoise * 0.62;
  }

  for (let frame = 0; frame < frameCount; frame += 1) {
    const ringIndex = frame % period;
    const current = ring[ringIndex];
    const next = ring[(ringIndex + 1) % period];
    const damping = frequency < 180 ? 0.9976 : frequency < 360 ? 0.9969 : 0.9958;
    ring[ringIndex] = (current + next) * 0.5 * damping;
    output[frame] = current * Math.exp((-1.35 * frame) / frameCount);
  }

  return buffer;
}

function createBodyImpulse(context, random) {
  const duration = 0.48;
  const frameCount = Math.ceil(context.sampleRate * duration);
  const impulse = context.createBuffer(2, frameCount, context.sampleRate);
  const bodyModes = [
    { frequency: 105, gain: 0.34, decay: 8.5 },
    { frequency: 205, gain: 0.24, decay: 10.5 },
    { frequency: 410, gain: 0.1, decay: 15 }
  ];

  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel);
    let filteredNoise = 0;
    for (let frame = 0; frame < frameCount; frame += 1) {
      const time = frame / context.sampleRate;
      const envelope = Math.exp(-time * 11);
      filteredNoise =
        filteredNoise * 0.72 + (random() * 2 - 1) * 0.28;
      const resonances = bodyModes.reduce(
        (sum, mode, index) =>
          sum +
          Math.sin(
            2 * Math.PI * mode.frequency * time +
              channel * (0.17 + index * 0.08)
          ) *
            mode.gain *
            Math.exp(-time * mode.decay),
        0
      );
      data[frame] = filteredNoise * envelope * 0.24 + resonances;
    }
  }

  return impulse;
}

/**
 * Small, dependency-free modeled guitar. The AudioContext is deliberately
 * created only from a playback method, which is always called by a user action.
 */
export class AudioEngine {
  constructor({ contextFactory = defaultContextFactory, random = Math.random } = {}) {
    this.contextFactory = contextFactory;
    this.random = random;
    this.context = null;
    this.master = null;
    this.dryInput = null;
    this.bodyInput = null;
    this.activeSources = new Set();
    this.timers = new Set();
    this.volume = 0.75;
    this.playbackToken = 0;
  }

  get isSupported() {
    return Boolean(
      this.context ||
        globalThis.AudioContext ||
        globalThis.webkitAudioContext ||
        this.contextFactory !== defaultContextFactory
    );
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, Number(value)));
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(this.volume, this.context.currentTime, 0.015);
    }
  }

  ensureContext() {
    if (!this.context) {
      this.context = this.contextFactory();
      if (!this.context) return null;

      this.dryInput = this.context.createGain();
      this.dryInput.gain.value = 0.86;
      const warmth = this.context.createBiquadFilter();
      warmth.type = "lowshelf";
      warmth.frequency.value = 185;
      warmth.gain.value = 3.2;
      const presence = this.context.createBiquadFilter();
      presence.type = "peaking";
      presence.frequency.value = 1750;
      presence.Q.value = 0.72;
      presence.gain.value = 1.4;

      this.master = this.context.createGain();
      this.master.gain.value = this.volume;

      const compressor = this.context.createDynamicsCompressor?.();
      if (compressor) {
        compressor.threshold.value = -18;
        compressor.knee.value = 20;
        compressor.ratio.value = 3.5;
        compressor.attack.value = 0.006;
        compressor.release.value = 0.24;
        this.dryInput.connect(warmth);
        warmth.connect(presence);
        presence.connect(compressor);

        if (this.context.createConvolver) {
          this.bodyInput = this.context.createGain();
          this.bodyInput.gain.value = 0.24;
          const body = this.context.createConvolver();
          body.buffer = createBodyImpulse(this.context, this.random);
          const bodyTone = this.context.createBiquadFilter();
          bodyTone.type = "lowpass";
          bodyTone.frequency.value = 3900;
          bodyTone.Q.value = 0.45;
          this.bodyInput.connect(body);
          body.connect(bodyTone);
          bodyTone.connect(compressor);
        }

        compressor.connect(this.master);
        this.master.connect(this.context.destination);
      } else {
        this.dryInput.connect(warmth);
        warmth.connect(presence);
        presence.connect(this.master);
        this.master.connect(this.context.destination);
      }
    }

    if (this.context.state === "suspended") {
      this.context.resume?.();
    }
    return this.context;
  }

  scheduleTimer(callback, delay) {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      callback();
    }, Math.max(0, delay));
    this.timers.add(timer);
    return timer;
  }

  startVoice(midi, { time, duration = 1.65, velocity = 0.72, pan = 0 } = {}) {
    const context = this.ensureContext();
    if (!context) return null;

    const startTime = time ?? context.currentTime + 0.01;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const air = context.createBiquadFilter();
    const envelope = context.createGain();
    const panner = context.createStereoPanner?.();

    source.buffer = createPluckBuffer(
      context,
      midiToFrequency(midi),
      duration,
      this.random
    );
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(
      Math.min(6800, 2850 + midi * 42 + this.random() * 260),
      startTime
    );
    filter.frequency.exponentialRampToValueAtTime(
      Math.min(4100, 1850 + midi * 24),
      startTime + Math.min(0.7, duration * 0.42)
    );
    filter.Q.value = 0.42;
    air.type = "highpass";
    air.frequency.value = 48;
    air.Q.value = 0.5;
    envelope.gain.setValueAtTime(0.0001, startTime);
    envelope.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, velocity),
      startTime + 0.008
    );
    envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    source.connect(filter);
    filter.connect(air);
    air.connect(envelope);
    if (panner) {
      panner.pan.setValueAtTime(pan, startTime);
      envelope.connect(panner);
      panner.connect(this.dryInput);
      if (this.bodyInput) panner.connect(this.bodyInput);
    } else {
      envelope.connect(this.dryInput);
      if (this.bodyInput) envelope.connect(this.bodyInput);
    }

    source.onended = () => this.activeSources.delete(source);
    this.activeSources.add(source);
    source.start(startTime);
    source.stop(startTime + duration + 0.02);
    return source;
  }

  playNote(midi, options = {}) {
    this.stop();
    const context = this.ensureContext();
    if (!context) return false;
    this.startVoice(midi, {
      time: context.currentTime + 0.01,
      duration: options.duration ?? 1.5,
      velocity: options.velocity ?? 0.76,
      pan: options.pan ?? 0
    });
    return true;
  }

  playVoicing(positions, options = {}) {
    this.stop();
    const context = this.ensureContext();
    if (!context || positions.length === 0) return false;
    const events = createVoicingSchedule(positions, {
      startTime: context.currentTime + 0.025,
      strumDelay: options.strumDelay ?? 0.035
    });
    events.forEach((event) =>
      this.startVoice(event.midi, {
        time: event.time,
        pan: event.pan,
        duration: options.duration ?? 2.15,
        velocity: options.velocity ?? 0.64
      })
    );
    return true;
  }

  playScale(midis, options = {}) {
    this.stop();
    const context = this.ensureContext();
    if (!context || midis.length === 0) return false;

    const stepDuration = options.stepDuration ?? 0.2;
    const sequence = [...midis, ...midis.slice(0, -1).reverse()];
    sequence.forEach((midi, index) => {
      this.startVoice(midi, {
        time: context.currentTime + 0.025 + index * stepDuration,
        duration: 1.1,
        velocity: 0.62,
        pan: -0.18 + (index / Math.max(1, sequence.length - 1)) * 0.36
      });
    });
    return true;
  }

  playProgression(
    voicings,
    {
      tempo = 92,
      beatsPerChord = 2,
      loop = false,
      onStep = () => {},
      onComplete = () => {}
    } = {}
  ) {
    this.stop();
    if (voicings.length === 0) return false;
    const context = this.ensureContext();
    if (!context) return false;
    const token = this.playbackToken;

    const schedulePass = () => {
      if (token !== this.playbackToken) return;
      const startTime = context.currentTime + 0.04;
      const schedule = createProgressionSchedule(voicings, {
        startTime,
        tempo,
        beatsPerChord
      });
      const passDuration =
        schedule.length > 0
          ? schedule.at(-1).time + schedule.at(-1).duration - startTime
          : 0;

      schedule.forEach((step) => {
        step.notes.forEach((note) =>
          this.startVoice(note.midi, {
            time: note.time,
            pan: note.pan,
            duration: Math.min(2.25, step.duration + 0.8),
            velocity: 0.6
          })
        );
        this.scheduleTimer(
          () => token === this.playbackToken && onStep(step.chordIndex),
          (step.time - context.currentTime) * 1000
        );
      });

      this.scheduleTimer(() => {
        if (token !== this.playbackToken) return;
        if (loop) {
          schedulePass();
        } else {
          onStep(-1);
          onComplete();
        }
      }, (startTime - context.currentTime + passDuration) * 1000);
    };

    schedulePass();
    return true;
  }

  stop() {
    this.playbackToken += 1;
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
    this.activeSources.forEach((source) => {
      try {
        source.stop();
      } catch {
        // A source may already have naturally ended.
      }
    });
    this.activeSources.clear();
  }
}
