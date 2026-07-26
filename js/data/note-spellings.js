const NATURAL_PITCH_CLASSES = Object.freeze({
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11
});

const LETTERS = Object.freeze(["C", "D", "E", "F", "G", "A", "B"]);

export const ROOT_NOTES = Object.freeze([
  { id: "C", label: "C", letter: "C", accidental: 0, pitchClass: 0 },
  { id: "C-sharp", label: "C♯", letter: "C", accidental: 1, pitchClass: 1 },
  { id: "D-flat", label: "D♭", letter: "D", accidental: -1, pitchClass: 1 },
  { id: "D", label: "D", letter: "D", accidental: 0, pitchClass: 2 },
  { id: "D-sharp", label: "D♯", letter: "D", accidental: 1, pitchClass: 3 },
  { id: "E-flat", label: "E♭", letter: "E", accidental: -1, pitchClass: 3 },
  { id: "E", label: "E", letter: "E", accidental: 0, pitchClass: 4 },
  { id: "F", label: "F", letter: "F", accidental: 0, pitchClass: 5 },
  { id: "F-sharp", label: "F♯", letter: "F", accidental: 1, pitchClass: 6 },
  { id: "G-flat", label: "G♭", letter: "G", accidental: -1, pitchClass: 6 },
  { id: "G", label: "G", letter: "G", accidental: 0, pitchClass: 7 },
  { id: "G-sharp", label: "G♯", letter: "G", accidental: 1, pitchClass: 8 },
  { id: "A-flat", label: "A♭", letter: "A", accidental: -1, pitchClass: 8 },
  { id: "A", label: "A", letter: "A", accidental: 0, pitchClass: 9 },
  { id: "A-sharp", label: "A♯", letter: "A", accidental: 1, pitchClass: 10 },
  { id: "B-flat", label: "B♭", letter: "B", accidental: -1, pitchClass: 10 },
  { id: "B", label: "B", letter: "B", accidental: 0, pitchClass: 11 }
]);

export function normalizePitchClass(value) {
  return ((value % 12) + 12) % 12;
}

export function getRootNote(id) {
  const listedRoot = ROOT_NOTES.find((root) => root.id === id);
  if (listedRoot) return listedRoot;

  // Harmony in keys such as F-sharp major legitimately produces roots such
  // as E-sharp. Keep the root picker concise, but allow the theory engine to
  // construct those spellings for Circle-of-Fifths chords.
  const theoreticalMatch = /^([A-G])-(sharp|flat)$/.exec(id);
  if (!theoreticalMatch) return ROOT_NOTES[0];

  const [, letter, accidentalName] = theoreticalMatch;
  const accidental = accidentalName === "sharp" ? 1 : -1;
  return {
    id,
    label: `${letter}${accidental > 0 ? "♯" : "♭"}`,
    letter,
    accidental,
    pitchClass: normalizePitchClass(NATURAL_PITCH_CLASSES[letter] + accidental)
  };
}

export function rootIdFromSpelling(noteName) {
  const match = /^([A-G])([♯♭]?)$/.exec(noteName);
  if (!match) return "C";

  const [, letter, accidental] = match;
  if (accidental === "♯") return `${letter}-sharp`;
  if (accidental === "♭") return `${letter}-flat`;
  return letter;
}

function accidentalGlyph(offset) {
  if (offset === 0) return "";
  const glyph = offset > 0 ? "♯" : "♭";
  return glyph.repeat(Math.abs(offset));
}

/**
 * Spell a chord tone using its intended diatonic degree rather than a global
 * sharp/flat preference. For example, C♯ major becomes C♯–E♯–G♯.
 */
export function spellChordTone(root, degree, semitones) {
  const rootLetterIndex = LETTERS.indexOf(root.letter);
  const targetLetter = LETTERS[(rootLetterIndex + degree - 1) % LETTERS.length];
  const targetPitchClass = normalizePitchClass(root.pitchClass + semitones);
  const naturalPitchClass = NATURAL_PITCH_CLASSES[targetLetter];

  let accidentalOffset = targetPitchClass - naturalPitchClass;
  if (accidentalOffset > 6) accidentalOffset -= 12;
  if (accidentalOffset < -6) accidentalOffset += 12;

  return `${targetLetter}${accidentalGlyph(accidentalOffset)}`;
}
