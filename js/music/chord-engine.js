import { getChordQuality } from "../data/chord-formulas.js";
import { getRootNote, normalizePitchClass, spellChordTone } from "../data/note-spellings.js";

/**
 * @typedef {Object} ChordTone
 * @property {number} pitchClass
 * @property {string} noteName
 * @property {number} degree
 * @property {string} intervalShort
 * @property {string} intervalFormula
 * @property {string} intervalName
 */

export function createChord(rootId, qualityId) {
  const root = getRootNote(rootId);
  const quality = getChordQuality(qualityId);
  const tones = quality.intervals.map((interval) => ({
    pitchClass: normalizePitchClass(root.pitchClass + interval.semitones),
    noteName: spellChordTone(root, interval.degree, interval.semitones),
    degree: interval.degree,
    intervalShort: interval.short,
    intervalFormula: interval.formula,
    intervalName: interval.name,
    optional: Boolean(interval.optional)
  }));

  return {
    root,
    quality,
    name: `${root.label}${quality.symbol}`,
    longName: `${root.label} ${quality.label}`,
    tones,
    pitchClasses: new Set(tones.map((tone) => tone.pitchClass))
  };
}

export function getRequiredChordTones(chord) {
  return chord.tones.filter((tone) => !tone.optional);
}

export function findChordTone(chord, pitchClass) {
  return chord.tones.find((tone) => tone.pitchClass === normalizePitchClass(pitchClass)) ?? null;
}

export function getInversionName(chord, bassPitchClass) {
  const toneIndex = chord.tones.findIndex(
    (tone) => tone.pitchClass === normalizePitchClass(bassPitchClass)
  );

  if (toneIndex <= 0) return "Root position";

  const ordinal = ["Root", "1st", "2nd", "3rd", "4th", "5th"][toneIndex] ?? `${toneIndex}th`;
  return `${ordinal} inversion`;
}
