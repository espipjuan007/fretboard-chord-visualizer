import { CANONICAL_CHORDS } from "../data/canonical-chords.js";
import { findChordTone, getInversionName } from "./chord-engine.js";
import { getFretPosition } from "./fretboard-model.js";

function shapeKey(frets) {
  return frets.map((fret) => (fret < 0 ? "x" : fret)).join("-");
}

const BEGINNER_OPEN_SHAPES = new Set([
  "maj:x-3-2-0-1-0",
  "maj:x-0-2-2-2-0",
  "maj:3-2-0-0-0-3",
  "maj:0-2-2-1-0-0",
  "maj:x-x-0-2-3-2",
  "min:x-0-2-2-1-0",
  "min:0-2-2-0-0-0",
  "min:x-x-0-2-3-1",
  "7:x-0-2-0-2-0",
  "7:x-2-1-2-0-2",
  "7:x-3-2-3-1-0",
  "7:x-x-0-2-1-2",
  "7:0-2-0-1-0-0",
  "7:3-2-0-0-0-1",
  "maj7:x-0-2-1-2-0",
  "maj7:x-3-2-0-0-0",
  "maj7:x-x-0-2-2-2",
  "maj7:0-2-1-1-0-0",
  "maj7:x-x-3-2-1-0",
  "maj7:3-2-0-0-0-2",
  "min7:x-0-2-0-1-0",
  "min7:x-x-0-2-1-1",
  "min7:0-2-0-0-0-0"
]);

// Small, independently cross-checked corrections to the imported catalog.
// These are prepended, then deduplicated against the source shapes below.
const VERIFIED_BEGINNER_SHAPES = Object.freeze({
  "0:maj7": [
    {
      frets: [-1, 3, 2, 0, 0, 0],
      fingers: [0, 3, 2, 0, 0, 0],
      barres: [],
      source: "Fender Play"
    }
  ],
  "2:min7": [
    {
      frets: [-1, -1, 0, 2, 1, 1],
      fingers: [0, 0, 0, 2, 1, 1],
      barres: [1],
      source: "Fender Play"
    }
  ]
});

const E_SHAPE_OFFSETS = Object.freeze({
  maj: [0, 2, 2, 1, 0, 0],
  min: [0, 2, 2, 0, 0, 0],
  "7": [0, 2, 0, 1, 0, 0],
  maj7: [0, 2, 1, 1, 0, 0],
  min7: [0, 2, 0, 0, 0, 0]
});

const A_SHAPE_OFFSETS = Object.freeze({
  maj: [0, 2, 2, 2, 0],
  min: [0, 2, 2, 1, 0],
  "7": [0, 2, 0, 2, 0],
  maj7: [0, 2, 1, 2, 0],
  min7: [0, 2, 0, 1, 0]
});

function matchesOffsets(frets, startString, offsets) {
  if (!offsets) return false;
  const rootFret = frets[startString];
  if (rootFret <= 0) return false;
  return offsets.every(
    (offset, index) => frets[startString + index] === rootFret + offset
  );
}

function commonFamily(chord, frets, barres) {
  const hasBarre = barres.length > 0;
  if (hasBarre && matchesOffsets(frets, 0, E_SHAPE_OFFSETS[chord.quality.id])) {
    return "E-shape barre";
  }
  if (hasBarre && matchesOffsets(frets, 1, A_SHAPE_OFFSETS[chord.quality.id])) {
    return "A-shape barre";
  }
  return null;
}

function familyName(chord, frets, positions, barres) {
  const standardFamily = commonFamily(chord, frets, barres);
  if (standardFamily) return standardFamily;
  const hasOpenString = positions.some((position) => position.fret === 0);
  const highestFret = Math.max(...positions.map((position) => position.fret));
  if (hasOpenString && highestFret <= 4) return "Open position";
  if (chord.quality.id === "dim") return "Common diminished shape";
  if (chord.quality.id === "aug") return "Common augmented shape";
  if (barres.length > 0) return "CAGED barre";
  if (hasOpenString) return "CAGED partial";
  return "Common compact shape";
}

function makeCanonicalVoicing(chord, shape, canonicalRank) {
  // Published A-shape diagrams are rooted on string 5 and mute string 6.
  // Some source entries add the chord's fifth on string 6; that is valid
  // harmony, but it creates an inversion that is less familiar to beginners.
  const isAShapeBarre =
    shape.barres.length > 0 &&
    matchesOffsets(shape.frets, 1, A_SHAPE_OFFSETS[chord.quality.id]);
  const normalizedShape = isAShapeBarre
    ? {
        ...shape,
        frets: [-1, ...shape.frets.slice(1)],
        fingers: [0, ...shape.fingers.slice(1)]
      }
    : shape;

  const hasMissingFinger = normalizedShape.frets.some(
    (fret, stringIndex) =>
      fret > 0 && ![1, 2, 3, 4].includes(normalizedShape.fingers[stringIndex])
  );
  if (hasMissingFinger) return null;

  const positions = normalizedShape.frets
    .map((fret, stringIndex) => {
      if (fret < 0) return null;

      const fretPosition = getFretPosition(stringIndex, fret);
      const tone = findChordTone(chord, fretPosition.pitchClass);
      if (!tone) return null;

      return {
        ...fretPosition,
        ...tone,
        finger:
          fret === 0 ? "O" : String(normalizedShape.fingers[stringIndex] || "?")
      };
    })
    .filter(Boolean);

  const playedStrings = normalizedShape.frets.filter((fret) => fret >= 0).length;
  if (positions.length !== playedStrings) return null;

  const representedPitchClasses = new Set(positions.map((position) => position.pitchClass));
  // Published seventh-chord grips commonly omit the fifth; retain root, third,
  // and seventh as the defining tones instead of rejecting those standard forms.
  const requiredTones =
    chord.tones.length >= 4
      ? chord.tones.filter((tone) => tone.degree !== 5)
      : chord.tones;
  if (requiredTones.some((tone) => !representedPitchClasses.has(tone.pitchClass))) return null;

  const fretted = positions.filter((position) => position.fret > 0);
  const frets = fretted.map((position) => position.fret);
  const minFret = frets.length ? Math.min(...frets) : 0;
  const maxFret = frets.length ? Math.max(...frets) : 0;
  const bass = positions.reduce((lowest, position) =>
    !lowest || position.midi < lowest.midi ? position : lowest
  );
  const inversion = getInversionName(chord, bass.pitchClass);
  const fingers = new Set(
    positions
      .filter((position) => position.fret > 0)
      .map((position) => position.finger)
  );
  const key = shapeKey(normalizedShape.frets);

  return {
    id: `canonical-${chord.root.pitchClass}-${chord.quality.id}-${canonicalRank}-${key}`,
    key,
    family: familyName(chord, normalizedShape.frets, positions, shape.barres),
    inversion,
    inversionOrder: Math.max(
      0,
      chord.tones.findIndex((tone) => tone.pitchClass === bass.pitchClass)
    ),
    bassNote: bass.noteName,
    minFret,
    maxFret,
    score: canonicalRank,
    easeScore: canonicalRank,
    internalMutedCount: 0,
    positions,
    stringStates: normalizedShape.frets.map((fret) =>
      fret < 0 ? "muted" : fret === 0 ? "open" : "fretted"
    ),
    fingerCount: fingers.size,
    usesThumb: false,
    barres: shape.barres,
    source: normalizedShape.source ?? "Chords DB 0.5.1",
    canonicalRank
  };
}

function commonPriority(chord, voicing) {
  if (BEGINNER_OPEN_SHAPES.has(`${chord.quality.id}:${voicing.key}`)) return 0;
  if (voicing.family === "E-shape barre" || voicing.family === "A-shape barre") return 1;
  if (voicing.positions.some((position) => position.fret === 0)) return 2;
  return 3;
}

/**
 * Returns independently verified beginner grips first, then Chords DB's
 * editor-curated positions with explicit finger numbers. Familiar open and
 * standard E/A barre shapes are ranked before compact/CAGED alternatives.
 */
export function getCanonicalVoicings(chord) {
  const catalogKey = `${chord.root.pitchClass}:${chord.quality.id}`;
  const sourceShapes = [
    ...(VERIFIED_BEGINNER_SHAPES[catalogKey] ?? []),
    ...(CANONICAL_CHORDS[catalogKey] ?? [])
  ];
  const seenShapes = new Set();
  const shapes = sourceShapes.filter((shape) => {
    const key = shapeKey(shape.frets);
    if (seenShapes.has(key)) return false;
    seenShapes.add(key);
    return true;
  });
  return shapes
    .map((shape, index) => makeCanonicalVoicing(chord, shape, index))
    .filter(Boolean)
    .sort(
      (a, b) =>
        commonPriority(chord, a) - commonPriority(chord, b) ||
        a.minFret - b.minFret ||
        a.canonicalRank - b.canonicalRank
    )
    .map((voicing, index) => ({
      ...voicing,
      learningTier:
        commonPriority(chord, voicing) === 0
          ? "beginner"
          : commonPriority(chord, voicing) === 1
            ? "intermediate"
            : "advanced",
      canonicalRank: index,
      score: index,
      easeScore: index
    }));
}
