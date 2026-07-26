const SHARP_ORDER = Object.freeze(["F♯", "C♯", "G♯", "D♯", "A♯", "E♯", "B♯"]);
const FLAT_ORDER = Object.freeze(["B♭", "E♭", "A♭", "D♭", "G♭", "C♭", "F♭"]);

function signature(count, accidental) {
  const order = accidental === "sharp" ? SHARP_ORDER : FLAT_ORDER;
  return Object.freeze({
    count,
    accidental: count === 0 ? "natural" : accidental,
    notes: Object.freeze(order.slice(0, count))
  });
}

/**
 * Clockwise circle positions. The fifth, sixth, and seventh positions retain
 * the common enharmonic labels while choosing one practical spelling for the
 * generated scale and chords.
 */
export const CIRCLE_POSITIONS = Object.freeze([
  {
    major: { id: "C", label: "C" },
    minor: { id: "A", label: "Am" },
    signature: signature(0, "sharp")
  },
  {
    major: { id: "G", label: "G" },
    minor: { id: "E", label: "Em" },
    signature: signature(1, "sharp")
  },
  {
    major: { id: "D", label: "D" },
    minor: { id: "B", label: "Bm" },
    signature: signature(2, "sharp")
  },
  {
    major: { id: "A", label: "A" },
    minor: { id: "F-sharp", label: "F♯m" },
    signature: signature(3, "sharp")
  },
  {
    major: { id: "E", label: "E" },
    minor: { id: "C-sharp", label: "C♯m" },
    signature: signature(4, "sharp")
  },
  {
    major: { id: "B", label: "B", alternateLabel: "C♭" },
    minor: { id: "G-sharp", label: "G♯m", alternateLabel: "A♭m" },
    signature: signature(5, "sharp")
  },
  {
    major: { id: "F-sharp", label: "F♯", alternateLabel: "G♭" },
    minor: { id: "D-sharp", label: "D♯m", alternateLabel: "E♭m" },
    signature: signature(6, "sharp")
  },
  {
    major: { id: "D-flat", label: "D♭", alternateLabel: "C♯" },
    minor: { id: "B-flat", label: "B♭m", alternateLabel: "A♯m" },
    signature: signature(5, "flat")
  },
  {
    major: { id: "A-flat", label: "A♭" },
    minor: { id: "F", label: "Fm" },
    signature: signature(4, "flat")
  },
  {
    major: { id: "E-flat", label: "E♭" },
    minor: { id: "C", label: "Cm" },
    signature: signature(3, "flat")
  },
  {
    major: { id: "B-flat", label: "B♭" },
    minor: { id: "G", label: "Gm" },
    signature: signature(2, "flat")
  },
  {
    major: { id: "F", label: "F" },
    minor: { id: "D", label: "Dm" },
    signature: signature(1, "flat")
  }
]);

export const PROGRESSION_PRESETS = Object.freeze({
  major: Object.freeze([
    { id: "pop", label: "Pop", degrees: Object.freeze([1, 5, 6, 4]) },
    { id: "doo-wop", label: "Doo-wop", degrees: Object.freeze([1, 6, 4, 5]) },
    { id: "jazz", label: "Jazz cadence", degrees: Object.freeze([2, 5, 1]) },
    { id: "circle", label: "Circle", degrees: Object.freeze([6, 2, 5, 1]) }
  ]),
  minor: Object.freeze([
    { id: "minor-pop", label: "Minor pop", degrees: Object.freeze([1, 6, 3, 7]) },
    { id: "minor-home", label: "Home cadence", degrees: Object.freeze([1, 4, 5, 1]) },
    { id: "minor-descent", label: "Descending", degrees: Object.freeze([1, 7, 6, 7]) }
  ])
});

export function findCirclePosition(keyId, mode) {
  return (
    CIRCLE_POSITIONS.find((position) => position[mode].id === keyId) ??
    CIRCLE_POSITIONS[0]
  );
}

export function keySignatureLabel(signatureData) {
  if (signatureData.count === 0) return "No sharps or flats";
  const glyph = signatureData.accidental === "sharp" ? "♯" : "♭";
  const noun = signatureData.count === 1 ? "accidental" : "accidentals";
  return `${signatureData.count}${glyph} · ${signatureData.count} ${noun}`;
}
