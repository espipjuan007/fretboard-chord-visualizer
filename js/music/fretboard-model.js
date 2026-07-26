import { normalizePitchClass } from "../data/note-spellings.js";

export const STRING_COUNT = 6;
export const FRET_COUNT = 22;

export const STANDARD_TUNING = Object.freeze([
  { index: 0, name: "E", octave: 2, openMidi: 40, gauge: 4.2 },
  { index: 1, name: "A", octave: 2, openMidi: 45, gauge: 3.5 },
  { index: 2, name: "D", octave: 3, openMidi: 50, gauge: 2.9 },
  { index: 3, name: "G", octave: 3, openMidi: 55, gauge: 2.2 },
  { index: 4, name: "B", octave: 3, openMidi: 59, gauge: 1.55 },
  { index: 5, name: "E", octave: 4, openMidi: 64, gauge: 1.05 }
]);

export function getFretPosition(stringIndex, fret) {
  if (!Number.isInteger(stringIndex) || stringIndex < 0 || stringIndex >= STRING_COUNT) {
    throw new RangeError(`String index must be between 0 and ${STRING_COUNT - 1}.`);
  }

  if (!Number.isInteger(fret) || fret < 0 || fret > FRET_COUNT) {
    throw new RangeError(`Fret must be between 0 and ${FRET_COUNT}.`);
  }

  const midi = STANDARD_TUNING[stringIndex].openMidi + fret;
  return {
    stringIndex,
    fret,
    midi,
    pitchClass: normalizePitchClass(midi)
  };
}

export function buildFretboard() {
  return STANDARD_TUNING.map((string) =>
    Array.from({ length: FRET_COUNT + 1 }, (_, fret) => getFretPosition(string.index, fret))
  );
}
