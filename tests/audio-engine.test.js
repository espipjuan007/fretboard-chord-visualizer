import test from "node:test";
import assert from "node:assert/strict";

import {
  AudioEngine,
  createProgressionSchedule,
  createVoicingSchedule,
  midiToFrequency
} from "../js/audio/audio-engine.js";

test("MIDI notes convert to standard equal-temperament frequencies", () => {
  assert.equal(midiToFrequency(69), 440);
  assert.ok(Math.abs(midiToFrequency(60) - 261.625565) < 0.0001);
});

test("voicing schedules strum from lowest pitch to highest", () => {
  const schedule = createVoicingSchedule(
    [{ midi: 64 }, { midi: 48 }, { midi: 55 }],
    { startTime: 2, strumDelay: 0.04 }
  );
  assert.deepEqual(
    schedule.map((event) => event.midi),
    [48, 55, 64]
  );
  assert.deepEqual(
    schedule.map((event) => event.time),
    [2, 2.04, 2.08]
  );
});

test("progression timing uses tempo and two beats per chord", () => {
  const voicings = [
    { positions: [{ midi: 48 }] },
    { positions: [{ midi: 50 }] },
    { positions: [{ midi: 52 }] }
  ];
  const schedule = createProgressionSchedule(voicings, {
    startTime: 1,
    tempo: 120,
    beatsPerChord: 2
  });
  assert.deepEqual(
    schedule.map((step) => step.time),
    [1, 2, 3]
  );
  assert.ok(schedule.every((step) => step.duration === 1));
});

test("volume changes do not create an AudioContext before playback", () => {
  let contextCreations = 0;
  const engine = new AudioEngine({
    contextFactory() {
      contextCreations += 1;
      return null;
    }
  });

  engine.setVolume(0.4);
  engine.stop();
  assert.equal(contextCreations, 0);
  assert.equal(engine.volume, 0.4);
});
