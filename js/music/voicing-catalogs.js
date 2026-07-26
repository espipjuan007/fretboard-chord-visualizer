import { getCanonicalVoicings } from "./canonical-voicings.js";
import { getRequiredChordTones } from "./chord-engine.js";
import { generateVoicings } from "./voicing-generator.js";

const INTERMEDIATE_TRIAD_STRING_SETS = new Set(["2,3,4", "3,4,5"]);
const DROP3_STRING_SETS = new Set(["0,2,3,4", "1,3,4,5"]);
const NECK_REGION_SIZE = 3;
const SEVENTH_REGION_SIZE = 4;

const JAZZ_DROP3_ROOT_FORMS = Object.freeze({
  maj7: Object.freeze({
    offsets: Object.freeze([0, null, 1, 1, 0, null]),
    fingers: Object.freeze(["1", null, "3", "4", "2", null]),
    barre: false
  }),
  "7": Object.freeze({
    offsets: Object.freeze([0, null, 0, 1, 0, null]),
    fingers: Object.freeze(["2", null, "1", "3", "1", null]),
    barre: true
  }),
  min7: Object.freeze({
    offsets: Object.freeze([0, null, 0, 0, 0, null]),
    fingers: Object.freeze(["2", null, "1", "1", "1", null]),
    barre: true
  })
});

const CAGED_FORMS = Object.freeze([
  {
    name: "C",
    rootPitchClass: 0,
    maj: (fret) => [null, fret + 3, fret + 2, fret, fret + 1, fret],
    // Partial C form: the difficult first-string third is intentionally omitted.
    min: (fret) => [null, fret + 3, fret + 1, fret, fret + 1, null]
  },
  {
    name: "A",
    rootPitchClass: 9,
    maj: (fret) => [null, fret, fret + 2, fret + 2, fret + 2, fret],
    min: (fret) => [null, fret, fret + 2, fret + 2, fret + 1, fret]
  },
  {
    name: "G",
    rootPitchClass: 7,
    // Partial G forms omit the difficult first-string root.
    maj: (fret) => [fret + 3, fret + 2, fret, fret, fret, null],
    min: (fret) => [fret + 3, fret + 1, fret, fret, null, null]
  },
  {
    name: "E",
    rootPitchClass: 4,
    maj: (fret) => [fret, fret + 2, fret + 2, fret + 1, fret, fret],
    min: (fret) => [fret, fret + 2, fret + 2, fret, fret, fret]
  },
  {
    name: "D",
    rootPitchClass: 2,
    maj: (fret) => [null, null, fret, fret + 2, fret + 3, fret + 2],
    min: (fret) => [null, null, fret, fret + 2, fret + 3, fret + 1]
  }
]);

function shapeKey(frets) {
  return frets.map((fret) => (fret === null ? "x" : fret)).join("-");
}

function uniqueVoicings(voicings) {
  const seen = new Set();
  return voicings.filter((voicing) => {
    if (seen.has(voicing.key)) return false;
    seen.add(voicing.key);
    return true;
  });
}

function isEasyMovableTriad(chord, voicing) {
  if (chord.tones.length !== 3 || voicing.positions.length !== 3) return false;
  if (voicing.positions.some((position) => position.fret === 0)) return false;
  if (voicing.usesThumb || voicing.fingerCount > 3) return false;
  if (voicing.maxFret - voicing.minFret > 2) return false;

  const stringSet = voicing.positions
    .map((position) => position.stringIndex)
    .sort((a, b) => a - b)
    .join(",");
  return INTERMEDIATE_TRIAD_STRING_SETS.has(stringSet);
}

function isCompactSeventh(chord, voicing) {
  if (getRequiredChordTones(chord).length !== 4 || voicing.positions.length !== 4) {
    return false;
  }
  if (voicing.positions.some((position) => position.fret === 0)) return false;
  if (voicing.usesThumb || voicing.fingerCount > 4) return false;
  if (voicing.maxFret - voicing.minFret > 3) return false;

  const strings = voicing.positions
    .map((position) => position.stringIndex)
    .sort((a, b) => a - b);
  return strings.every((stringIndex, index) =>
    index === 0 ? true : stringIndex === strings[index - 1] + 1
  );
}

function isDropThreeSeventh(chord, voicing) {
  if (getRequiredChordTones(chord).length !== 4 || voicing.positions.length !== 4) {
    return false;
  }
  if (voicing.positions.some((position) => position.fret === 0)) return false;
  if (voicing.usesThumb || voicing.fingerCount > 4) return false;
  if (voicing.maxFret - voicing.minFret > 3) return false;

  const stringSet = voicing.positions
    .map((position) => position.stringIndex)
    .sort((a, b) => a - b)
    .join(",");
  return DROP3_STRING_SETS.has(stringSet);
}

function selectAcrossNeck(voicings, regionSize) {
  const regions = new Map();

  voicings.forEach((voicing) => {
    const region = Math.floor((voicing.minFret - 1) / regionSize);
    const current = regions.get(region);
    if (
      !current ||
      voicing.easeScore < current.easeScore ||
      (voicing.easeScore === current.easeScore && voicing.key < current.key)
    ) {
      regions.set(region, voicing);
    }
  });

  return [...regions.values()].sort(
    (a, b) => a.minFret - b.minFret || a.easeScore - b.easeScore
  );
}

function selectCagedVoicings(chord, availableVoicings) {
  const quality = chord.quality.id;
  if (quality !== "maj" && quality !== "min") return [];

  return CAGED_FORMS.map((form) => {
    const startingFret =
      (chord.root.pitchClass - form.rootPitchClass + 12) % 12;
    const expectedKey = shapeKey(form[quality](startingFret));
    const voicing = availableVoicings.find((candidate) => candidate.key === expectedKey);
    if (!voicing) return null;

    return {
      ...voicing,
      family: `${form.name}-form CAGED`,
      learningTier: "beginner"
    };
  })
    .filter(Boolean)
    .sort((a, b) => a.minFret - b.minFret || a.maxFret - b.maxFret);
}

/**
 * Keep one easy movable triad per three-fret region. This provides useful
 * coverage down the neck without flooding learners with near-duplicates.
 */
function selectTriadsAcrossNeck(chord, generatedVoicings) {
  return selectAcrossNeck(
    generatedVoicings.filter((voicing) => isEasyMovableTriad(chord, voicing)),
    NECK_REGION_SIZE
  );
}

function selectSeventhsAcrossNeck(chord, generatedVoicings) {
  return uniqueVoicings([
    ...selectAcrossNeck(
      generatedVoicings.filter((voicing) => isCompactSeventh(chord, voicing)),
      SEVENTH_REGION_SIZE
    ),
    ...selectAcrossNeck(
      generatedVoicings.filter((voicing) => isDropThreeSeventh(chord, voicing)),
      SEVENTH_REGION_SIZE
    )
  ]).sort((a, b) => a.minFret - b.minFret || a.easeScore - b.easeScore);
}

function selectJazzEssentials(chord, generatedVoicings) {
  if (chord.quality.category !== "jazz") return [];

  return generatedVoicings
    .filter(
      (voicing) =>
        isCompactSeventh(chord, voicing) ||
        isDropThreeSeventh(chord, voicing)
    )
    .sort(
      (a, b) =>
        a.inversionOrder - b.inversionOrder ||
        a.easeScore - b.easeScore ||
        a.minFret - b.minFret
    )
    .slice(0, 5)
    .map((voicing) => ({
      ...voicing,
      family: isDropThreeSeventh(chord, voicing)
        ? "Essential jazz drop 3"
        : "Essential jazz voicing",
      learningTier: "beginner"
    }));
}

/**
 * The staple sixth-string-root jazz grip is a drop-3 voicing: bass note,
 * skipped fifth string, then three adjacent upper voices. It was previously
 * excluded by the contiguous-string intermediate filter even though it was
 * valid in the full generated catalog.
 */
function selectJazzDropThreeRoot(chord, availableVoicings) {
  const form = JAZZ_DROP3_ROOT_FORMS[chord.quality.id];
  if (!form) return [];

  let rootFret = (chord.root.pitchClass - 4 + 12) % 12;
  // Keep the E-root form movable and fully fretted instead of turning it into
  // a special open-string variation.
  if (rootFret === 0) rootFret = 12;

  const frets = form.offsets.map((offset) =>
    offset === null ? null : rootFret + offset
  );
  const candidate = availableVoicings.find(
    (voicing) => voicing.key === shapeKey(frets)
  );
  if (!candidate) return [];

  const positions = candidate.positions.map((position) => ({
    ...position,
    finger: form.fingers[position.stringIndex]
  }));
  const fingerCount = new Set(positions.map((position) => position.finger)).size;

  return [
    {
      ...candidate,
      family: "Jazz drop 3",
      learningTier: "intermediate",
      positions,
      fingerCount,
      barres: form.barre ? [rootFret] : [],
      source: "Berklee drop-3 pattern; fingering cross-checked with published jazz diagrams"
    }
  ];
}

function compareIntermediate(a, b) {
  const aBeginner = a.learningTier === "beginner" ? 0 : 1;
  const bBeginner = b.learningTier === "beginner" ? 0 : 1;
  return (
    aBeginner - bBeginner ||
    a.minFret - b.minFret ||
    (a.canonicalRank ?? Number.MAX_SAFE_INTEGER) -
      (b.canonicalRank ?? Number.MAX_SAFE_INTEGER) ||
    a.easeScore - b.easeScore
  );
}

/**
 * Builds progressive learning catalogs:
 * - Beginner: five explicit CAGED forms for major/minor, or validated common
 *   chord-book positions for qualities without a conventional five-form set.
 * - Intermediate: Beginner + canonical alternatives, movable upper-string
 *   triads, and compact seventh voicings.
 * - All: every validated canonical and generated voicing.
 */
export function buildVoicingCatalogs(chord) {
  const canonicalVoicings = getCanonicalVoicings(chord);
  const canonicalKeys = new Set(canonicalVoicings.map((voicing) => voicing.key));
  const generatedVoicings = generateVoicings(chord).filter(
    (voicing) => !canonicalKeys.has(voicing.key)
  );

  const cagedVoicings = selectCagedVoicings(chord, [
    ...canonicalVoicings,
    ...generatedVoicings
  ]);
  const jazzEssentials = selectJazzEssentials(chord, generatedVoicings);
  // Major/minor use the five explicit CAGED forms. Other qualities use the
  // validated common chord-book positions as their beginner vocabulary.
  const beginnerVoicings =
    cagedVoicings.length > 0
      ? cagedVoicings
      : canonicalVoicings.length > 0
        ? canonicalVoicings
        : jazzEssentials;

  const movableTriads = selectTriadsAcrossNeck(chord, generatedVoicings).map(
    (voicing) => ({
      ...voicing,
      family: "Movable triad",
      learningTier: "intermediate"
    })
  );
  const compactSevenths = selectSeventhsAcrossNeck(chord, generatedVoicings).map(
    (voicing) => ({
      ...voicing,
      family: isDropThreeSeventh(chord, voicing)
        ? "Jazz drop 3 inversion"
        : "Common 7th voicing",
      learningTier: "intermediate"
    })
  );
  const jazzDropThree = selectJazzDropThreeRoot(chord, [
    ...canonicalVoicings,
    ...generatedVoicings
  ]);
  const intermediateVoicings = uniqueVoicings([
    ...beginnerVoicings,
    ...canonicalVoicings,
    ...jazzDropThree,
    ...movableTriads,
    ...compactSevenths
  ]).sort(compareIntermediate);

  return {
    beginnerVoicings,
    intermediateVoicings,
    allVoicings: [...canonicalVoicings, ...generatedVoicings]
  };
}
