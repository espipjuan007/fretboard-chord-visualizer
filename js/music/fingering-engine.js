/**
 * Assign a practical finger number to each fretted note. Notes at the same fret
 * on adjacent strings may share a finger as a barre.
 */
export function assignFingers(positions) {
  const fretted = positions
    .filter((position) => position.fret > 0)
    .sort((a, b) => a.fret - b.fret || a.stringIndex - b.stringIndex);

  if (fretted.length === 0) {
    return { valid: true, fingerCount: 0, assignments: new Map(), usesThumb: false };
  }

  const buildGroups = (notes) => {
    const groups = [];
    const positionByString = new Map(
      positions
        .filter((position) => position.fret >= 0)
        .map((position) => [position.stringIndex, position])
    );
    const notesByFret = new Map();

    for (const note of notes) {
      const fretNotes = notesByFret.get(note.fret) ?? [];
      fretNotes.push(note);
      notesByFret.set(note.fret, fretNotes);
    }

    for (const fretNotes of notesByFret.values()) {
      const firstString = fretNotes[0].stringIndex;
      const lastString = fretNotes.at(-1).stringIndex;
      const canBarreAcrossSpan =
        fretNotes.length > 1 &&
        Array.from({ length: lastString - firstString + 1 }, (_, offset) => {
          const covered = positionByString.get(firstString + offset);
          return covered && covered.fret >= fretNotes[0].fret;
        }).every(Boolean);

      if (canBarreAcrossSpan) {
        groups.push(fretNotes);
        continue;
      }

      for (const note of fretNotes) {
        const previousGroup = groups.at(-1);
        const previousNote = previousGroup?.at(-1);
        const continuesPartialBarre =
          previousNote &&
          previousNote.fret === note.fret &&
          previousNote.stringIndex + 1 === note.stringIndex;

        if (continuesPartialBarre) {
          previousGroup.push(note);
        } else {
          groups.push([note]);
        }
      }
    }

    return groups;
  };

  let usesThumb = false;
  let notesForFingers = fretted;
  let groups = buildGroups(notesForFingers);

  if (groups.length > 4) {
    const lowEGroup = groups.find(
      (group) => group.length === 1 && group[0].stringIndex === 0
    );

    if (!lowEGroup) {
      return { valid: false, fingerCount: groups.length, assignments: new Map(), usesThumb: false };
    }

    usesThumb = true;
    notesForFingers = fretted.filter((position) => position !== lowEGroup[0]);
    groups = buildGroups(notesForFingers);
  }

  if (groups.length > 4) {
    return { valid: false, fingerCount: groups.length, assignments: new Map(), usesThumb };
  }

  const assignments = new Map();
  groups.forEach((group, groupIndex) => {
    const finger = String(groupIndex + 1);
    group.forEach((position) => assignments.set(`${position.stringIndex}:${position.fret}`, finger));
  });

  if (usesThumb) {
    const thumbNote = fretted.find(
      (position) => position.stringIndex === 0 && !assignments.has(`0:${position.fret}`)
    );
    if (thumbNote) assignments.set(`0:${thumbNote.fret}`, "T");
  }

  return {
    valid: true,
    fingerCount: groups.length,
    assignments,
    usesThumb
  };
}
