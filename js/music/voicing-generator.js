import { FRET_COUNT, STRING_COUNT, getFretPosition } from "./fretboard-model.js";
import {
  findChordTone,
  getInversionName,
  getRequiredChordTones
} from "./chord-engine.js";
import { assignFingers } from "./fingering-engine.js";

const MAX_FRET_SPAN = 3;
const MIN_PLAYED_STRINGS = 3;
const MAX_INTERNAL_MUTED_STRINGS = 1;

function shapeKey(selectedFrets) {
  return selectedFrets.map((fret) => (fret === null ? "x" : fret)).join("-");
}

function internalMuteCount(selectedFrets) {
  const playedIndices = selectedFrets
    .map((fret, index) => (fret === null ? -1 : index))
    .filter((index) => index >= 0);

  if (playedIndices.length === 0) return 0;

  const start = Math.min(...playedIndices);
  const end = Math.max(...playedIndices);
  return selectedFrets.slice(start, end + 1).filter((fret) => fret === null).length;
}

function getFamily(chord, positions, inversion) {
  const hasOpenStrings = positions.some((position) => position.fret === 0);
  const highestFret = Math.max(...positions.map((position) => position.fret));

  if (hasOpenStrings && highestFret <= 4) {
    return inversion === "Root position" ? "Open position" : "Open inversion";
  }

  if (inversion !== "Root position") return "Compact inversion";

  const rootPositions = positions
    .filter((position) => position.intervalShort === "R")
    .sort((a, b) => a.midi - b.midi || a.stringIndex - b.stringIndex);

  if (rootPositions.length === 0) return "Position voicing";

  const rootString = rootPositions[0].stringIndex;
  const familyByRootString = ["E shape", "A shape", "D shape", "G shape", "C shape", "E shape"];
  return familyByRootString[rootString] ?? `${chord.root.label} shape`;
}

function compareVoicings(a, b) {
  return (
    a.easeScore - b.easeScore ||
    a.minFret - b.minFret ||
    a.inversionOrder - b.inversionOrder ||
    a.key.localeCompare(b.key)
  );
}

function makeVoicing(chord, selectedFrets, key) {
  const rawPositions = selectedFrets
    .map((fret, stringIndex) => {
      if (fret === null) return null;
      const fretPosition = getFretPosition(stringIndex, fret);
      const tone = findChordTone(chord, fretPosition.pitchClass);
      if (!tone) return null;
      return { ...fretPosition, ...tone };
    })
    .filter(Boolean);

  if (rawPositions.length < MIN_PLAYED_STRINGS) return null;

  const representedPitchClasses = new Set(rawPositions.map((position) => position.pitchClass));
  if (
    getRequiredChordTones(chord).some(
      (tone) => !representedPitchClasses.has(tone.pitchClass)
    )
  ) {
    return null;
  }

  const fretted = rawPositions.filter((position) => position.fret > 0);
  const frets = fretted.map((position) => position.fret);
  const minFret = frets.length ? Math.min(...frets) : 0;
  const maxFret = frets.length ? Math.max(...frets) : 0;
  if (maxFret - minFret > MAX_FRET_SPAN) return null;

  const mutedInside = internalMuteCount(selectedFrets);
  if (mutedInside > MAX_INTERNAL_MUTED_STRINGS) return null;

  const fingering = assignFingers(rawPositions);
  if (!fingering.valid) return null;

  const positions = rawPositions.map((position) => ({
    ...position,
    finger:
      position.fret === 0
        ? "O"
        : fingering.assignments.get(`${position.stringIndex}:${position.fret}`) ?? "?"
  }));

  const bass = positions.reduce((lowest, position) =>
    !lowest || position.midi < lowest.midi ? position : lowest
  );
  const inversion = getInversionName(chord, bass.pitchClass);
  const inversionOrder = Math.max(
    0,
    chord.tones.findIndex((tone) => tone.pitchClass === bass.pitchClass)
  );
  const mutedCount = selectedFrets.filter((fret) => fret === null).length;
  const openCount = selectedFrets.filter((fret) => fret === 0).length;
  const highOpenPenalty = openCount > 0 && minFret > 5 ? 12 + (minFret - 5) * 2 : 0;
  const sparsePenalty = (STRING_COUNT - positions.length) * 8;
  const family = getFamily(chord, positions, inversion);
  const score =
    (maxFret - minFret) * 10 +
    fingering.fingerCount * 3 +
    mutedCount * 2 +
    mutedInside * 5 +
    sparsePenalty +
    highOpenPenalty -
    Math.min(openCount, 2) +
    inversionOrder * 12;
  const easeScore =
    score +
    minFret * 0.65 +
    (fingering.usesThumb ? 6 : 0) -
    (family === "Open position" ? 14 : 0);

  return {
    id: "",
    key,
    family,
    inversion,
    inversionOrder,
    bassNote: bass.noteName,
    minFret,
    maxFret,
    score,
    easeScore,
    internalMutedCount: mutedInside,
    positions,
    stringStates: selectedFrets.map((fret) =>
      fret === null ? "muted" : fret === 0 ? "open" : "fretted"
    ),
    fingerCount: fingering.fingerCount,
    usesThumb: fingering.usesThumb
  };
}

function optionsForString(chord, stringIndex, startFret) {
  const options = [null];
  const openPosition = getFretPosition(stringIndex, 0);

  if (chord.pitchClasses.has(openPosition.pitchClass)) options.push(0);

  const endFret = Math.min(FRET_COUNT, startFret + MAX_FRET_SPAN);
  for (let fret = startFret; fret <= endFret; fret += 1) {
    const position = getFretPosition(stringIndex, fret);
    if (chord.pitchClasses.has(position.pitchClass)) options.push(fret);
  }

  return options;
}

/**
 * Generate every unique shape that passes the documented practical rules.
 * Windowing by the lowest fretted note keeps enumeration small and deterministic.
 */
export function generateVoicings(chord) {
  const voicingMap = new Map();

  for (let startFret = 1; startFret <= FRET_COUNT; startFret += 1) {
    const optionsByString = Array.from({ length: STRING_COUNT }, (_, stringIndex) =>
      optionsForString(chord, stringIndex, startFret)
    );
    const selectedFrets = Array(STRING_COUNT).fill(null);

    const visitString = (stringIndex, playedCount) => {
      if (stringIndex === STRING_COUNT) {
        if (playedCount < MIN_PLAYED_STRINGS) return;

        const fretted = selectedFrets.filter((fret) => typeof fret === "number" && fret > 0);
        const actualMinFret = fretted.length ? Math.min(...fretted) : 0;

        const isOpenOnlyShape = actualMinFret === 0 && startFret === 1;
        if (!isOpenOnlyShape && actualMinFret !== startFret) return;

        const key = shapeKey(selectedFrets);
        if (voicingMap.has(key)) return;

        const voicing = makeVoicing(chord, selectedFrets, key);
        if (voicing) voicingMap.set(key, voicing);
        return;
      }

      const remainingStrings = STRING_COUNT - stringIndex;
      if (playedCount + remainingStrings < MIN_PLAYED_STRINGS) return;

      for (const fret of optionsByString[stringIndex]) {
        selectedFrets[stringIndex] = fret;
        visitString(stringIndex + 1, playedCount + (fret === null ? 0 : 1));
      }
    };

    visitString(0, 0);
  }

  return [...voicingMap.values()].sort(compareVoicings).map((voicing, index) => ({
    ...voicing,
    id: `voicing-${index + 1}-${voicing.key}`
  }));
}

export const VOICING_RULES = Object.freeze({
  maxFretSpan: MAX_FRET_SPAN,
  minPlayedStrings: MIN_PLAYED_STRINGS,
  maxInternalMutedStrings: MAX_INTERNAL_MUTED_STRINGS
});
