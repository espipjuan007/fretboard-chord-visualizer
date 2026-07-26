/**
 * Chord formulas use semitones for pitch matching and diatonic degrees for
 * theory-correct note spelling.
 */
export const CHORD_QUALITIES = Object.freeze([
  {
    id: "maj",
    label: "Major",
    symbol: "",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th" }
    ]
  },
  {
    id: "min",
    label: "Minor",
    symbol: "m",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 3, degree: 3, short: "♭3", formula: "♭3", name: "Minor 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th" }
    ]
  },
  {
    id: "7",
    label: "Dominant 7th",
    symbol: "7",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th" },
      { semitones: 10, degree: 7, short: "♭7", formula: "♭7", name: "Minor 7th" }
    ]
  },
  {
    id: "maj7",
    label: "Major 7th",
    symbol: "maj7",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th" },
      { semitones: 11, degree: 7, short: "7", formula: "7", name: "Major 7th" }
    ]
  },
  {
    id: "min7",
    label: "Minor 7th",
    symbol: "m7",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 3, degree: 3, short: "♭3", formula: "♭3", name: "Minor 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th" },
      { semitones: 10, degree: 7, short: "♭7", formula: "♭7", name: "Minor 7th" }
    ]
  },
  {
    id: "dim",
    label: "Diminished",
    symbol: "dim",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 3, degree: 3, short: "♭3", formula: "♭3", name: "Minor 3rd" },
      { semitones: 6, degree: 5, short: "♭5", formula: "♭5", name: "Diminished 5th" }
    ]
  },
  {
    id: "aug",
    label: "Augmented",
    symbol: "aug",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 8, degree: 5, short: "♯5", formula: "♯5", name: "Augmented 5th" }
    ]
  },
  {
    id: "6",
    category: "jazz",
    label: "Major 6",
    symbol: "6",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th" },
      { semitones: 9, degree: 6, short: "6", formula: "6", name: "Major 6th" }
    ]
  },
  {
    id: "min6",
    category: "jazz",
    label: "Minor 6",
    symbol: "m6",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 3, degree: 3, short: "♭3", formula: "♭3", name: "Minor 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th" },
      { semitones: 9, degree: 6, short: "6", formula: "6", name: "Major 6th" }
    ]
  },
  {
    id: "minmaj7",
    category: "jazz",
    label: "Minor Major 7",
    symbol: "m(maj7)",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 3, degree: 3, short: "♭3", formula: "♭3", name: "Minor 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th" },
      { semitones: 11, degree: 7, short: "7", formula: "7", name: "Major 7th" }
    ]
  },
  {
    id: "m7b5",
    category: "jazz",
    label: "Half-Diminished",
    symbol: "m7♭5",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 3, degree: 3, short: "♭3", formula: "♭3", name: "Minor 3rd" },
      { semitones: 6, degree: 5, short: "♭5", formula: "♭5", name: "Diminished 5th" },
      { semitones: 10, degree: 7, short: "♭7", formula: "♭7", name: "Minor 7th" }
    ]
  },
  {
    id: "dim7",
    category: "jazz",
    label: "Diminished 7",
    symbol: "dim7",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 3, degree: 3, short: "♭3", formula: "♭3", name: "Minor 3rd" },
      { semitones: 6, degree: 5, short: "♭5", formula: "♭5", name: "Diminished 5th" },
      { semitones: 9, degree: 7, short: "♭♭7", formula: "♭♭7", name: "Diminished 7th" }
    ]
  },
  {
    id: "9",
    category: "jazz",
    label: "Dominant 9",
    symbol: "9",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th", optional: true },
      { semitones: 10, degree: 7, short: "♭7", formula: "♭7", name: "Minor 7th" },
      { semitones: 14, degree: 9, short: "9", formula: "9", name: "Major 9th" }
    ]
  },
  {
    id: "maj9",
    category: "jazz",
    label: "Major 9",
    symbol: "maj9",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th", optional: true },
      { semitones: 11, degree: 7, short: "7", formula: "7", name: "Major 7th" },
      { semitones: 14, degree: 9, short: "9", formula: "9", name: "Major 9th" }
    ]
  },
  {
    id: "min9",
    category: "jazz",
    label: "Minor 9",
    symbol: "m9",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 3, degree: 3, short: "♭3", formula: "♭3", name: "Minor 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th", optional: true },
      { semitones: 10, degree: 7, short: "♭7", formula: "♭7", name: "Minor 7th" },
      { semitones: 14, degree: 9, short: "9", formula: "9", name: "Major 9th" }
    ]
  },
  {
    id: "69",
    category: "jazz",
    label: "Major 6/9",
    symbol: "6/9",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th", optional: true },
      { semitones: 9, degree: 6, short: "6", formula: "6", name: "Major 6th" },
      { semitones: 14, degree: 9, short: "9", formula: "9", name: "Major 9th" }
    ]
  },
  {
    id: "13",
    category: "jazz",
    label: "Dominant 13",
    symbol: "13",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th", optional: true },
      { semitones: 10, degree: 7, short: "♭7", formula: "♭7", name: "Minor 7th" },
      { semitones: 14, degree: 9, short: "9", formula: "9", name: "Major 9th", optional: true },
      { semitones: 17, degree: 11, short: "11", formula: "11", name: "Perfect 11th", optional: true },
      { semitones: 21, degree: 13, short: "13", formula: "13", name: "Major 13th" }
    ]
  },
  {
    id: "7b9",
    category: "jazz",
    label: "Dominant 7 flat 9",
    symbol: "7♭9",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th", optional: true },
      { semitones: 10, degree: 7, short: "♭7", formula: "♭7", name: "Minor 7th" },
      { semitones: 13, degree: 9, short: "♭9", formula: "♭9", name: "Minor 9th" }
    ]
  },
  {
    id: "7sharp9",
    category: "jazz",
    label: "Dominant 7 sharp 9",
    symbol: "7♯9",
    intervals: [
      { semitones: 0, degree: 1, short: "R", formula: "1", name: "Root" },
      { semitones: 4, degree: 3, short: "3", formula: "3", name: "Major 3rd" },
      { semitones: 7, degree: 5, short: "5", formula: "5", name: "Perfect 5th", optional: true },
      { semitones: 10, degree: 7, short: "♭7", formula: "♭7", name: "Minor 7th" },
      { semitones: 15, degree: 9, short: "♯9", formula: "♯9", name: "Augmented 9th" }
    ]
  }
]);

export function getChordQuality(id) {
  return CHORD_QUALITIES.find((quality) => quality.id === id) ?? CHORD_QUALITIES[0];
}
