import {
  CIRCLE_POSITIONS,
  findCirclePosition
} from "../data/circle-of-fifths.js";
import {
  getRootNote,
  normalizePitchClass,
  rootIdFromSpelling,
  spellChordTone
} from "../data/note-spellings.js";
import { createChord } from "./chord-engine.js";

const SCALE_INTERVALS = Object.freeze({
  major: Object.freeze([0, 2, 4, 5, 7, 9, 11]),
  minor: Object.freeze([0, 2, 3, 5, 7, 8, 10])
});

const CHORD_QUALITIES = Object.freeze({
  major: Object.freeze(["maj", "min", "min", "maj", "maj", "min", "dim"]),
  minor: Object.freeze(["min", "dim", "maj", "min", "min", "maj", "maj"])
});

const ROMAN_NUMERALS = Object.freeze({
  major: Object.freeze(["I", "ii", "iii", "IV", "V", "vi", "vii°"]),
  minor: Object.freeze(["i", "ii°", "III", "iv", "v", "VI", "VII"])
});

const FUNCTIONS = Object.freeze([
  "tonic",
  "predominant",
  "tonic",
  "predominant",
  "dominant",
  "tonic",
  "dominant"
]);

function createScale(root, mode) {
  return SCALE_INTERVALS[mode].map((semitones, index) => ({
    degree: index + 1,
    semitones,
    pitchClass: normalizePitchClass(root.pitchClass + semitones),
    noteName: spellChordTone(root, index + 1, semitones)
  }));
}

function relativeKey(scale, mode) {
  const relativeTone = mode === "major" ? scale[5] : scale[2];
  return {
    id: rootIdFromSpelling(relativeTone.noteName),
    label: `${relativeTone.noteName} ${mode === "major" ? "minor" : "major"}`,
    mode: mode === "major" ? "minor" : "major"
  };
}

/**
 * Build a theory-correct major or natural-minor key and all seven diatonic
 * triads. The guitar catalog can still match theoretical roots by pitch class.
 */
export function createKey(keyId, mode = "major") {
  const normalizedMode = mode === "minor" ? "minor" : "major";
  const position = findCirclePosition(keyId, normalizedMode);
  const keyDefinition = position[normalizedMode];
  const tonic = getRootNote(keyDefinition.id);
  const scale = createScale(tonic, normalizedMode);
  const diatonicChords = scale.map((tone, index) => {
    const rootId = rootIdFromSpelling(tone.noteName);
    const qualityId = CHORD_QUALITIES[normalizedMode][index];
    return {
      degree: index + 1,
      romanNumeral: ROMAN_NUMERALS[normalizedMode][index],
      rootId,
      qualityId,
      function: FUNCTIONS[index],
      chord: createChord(rootId, qualityId)
    };
  });

  return {
    id: `${keyDefinition.id}:${normalizedMode}`,
    tonic,
    label: `${tonic.label} ${normalizedMode === "major" ? "Major" : "Minor"}`,
    mode: normalizedMode,
    signature: position.signature,
    scale,
    relativeKey: relativeKey(scale, normalizedMode),
    diatonicChords
  };
}

export function circleKeyOptions(mode) {
  const normalizedMode = mode === "minor" ? "minor" : "major";
  return CIRCLE_POSITIONS.map((position) => ({
    id: position[normalizedMode].id,
    label: position[normalizedMode].label.replace(/m$/, "")
  }));
}

export function chordForDegree(keyModel, degree) {
  return keyModel.diatonicChords.find((chord) => chord.degree === degree) ?? null;
}
