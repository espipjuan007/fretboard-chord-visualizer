import test from "node:test";
import assert from "node:assert/strict";

import { createChord } from "../js/music/chord-engine.js";
import { getCanonicalVoicings } from "../js/music/canonical-voicings.js";
import { assignFingers } from "../js/music/fingering-engine.js";
import { buildVoicingCatalogs } from "../js/music/voicing-catalogs.js";
import {
  VOICING_RULES,
  generateVoicings
} from "../js/music/voicing-generator.js";

test("C major includes the familiar open-position shape", () => {
  const voicings = generateVoicings(createChord("C", "maj"));
  const openC = voicings.find((voicing) => voicing.key === "x-3-2-0-1-0");

  assert.ok(openC);
  assert.equal(voicings[0].key, openC.key);
  assert.equal(openC.inversion, "Root position");
  assert.deepEqual(openC.stringStates, ["muted", "fretted", "fretted", "open", "fretted", "open"]);
});

test("the common catalog uses canonical editor-curated positions", () => {
  const commonVoicings = getCanonicalVoicings(createChord("C", "maj"));

  assert.equal(commonVoicings.length, 4);
  assert.equal(commonVoicings[0].key, "x-3-2-0-1-0");
  assert.equal(commonVoicings[0].source, "Chords DB 0.5.1");
  assert.deepEqual(
    commonVoicings[0].positions.map((position) => position.finger),
    ["3", "2", "O", "1", "O"]
  );
});

test("independently verified beginner seventh shapes take priority", () => {
  const cMajor7 = getCanonicalVoicings(createChord("C", "maj7"))[0];
  const dMinor7 = getCanonicalVoicings(createChord("D", "min7"))[0];

  assert.equal(cMajor7.key, "x-3-2-0-0-0");
  assert.equal(cMajor7.source, "Fender Play");
  assert.deepEqual(
    cMajor7.positions.map((position) => position.finger),
    ["3", "2", "O", "O", "O"]
  );
  assert.equal(dMinor7.key, "x-x-0-2-1-1");
  assert.deepEqual(
    dMinor7.positions.map((position) => position.finger),
    ["O", "2", "1", "1"]
  );
});

test("canonical barre and seventh fingerings match published chord data", () => {
  const fMajor = getCanonicalVoicings(createChord("F", "maj"))[0];
  const b7 = getCanonicalVoicings(createChord("B", "7"))[0];
  const cSharpMajor = getCanonicalVoicings(createChord("C-sharp", "maj"))[0];

  assert.equal(fMajor.key, "1-3-3-2-1-1");
  assert.deepEqual(
    fMajor.positions.map((position) => position.finger),
    ["1", "3", "4", "2", "1", "1"]
  );
  assert.equal(b7.key, "x-2-1-2-0-2");
  assert.deepEqual(
    b7.positions.map((position) => position.finger),
    ["2", "1", "3", "O", "4"]
  );
  assert.equal(cSharpMajor.key, "x-4-6-6-6-4");
  assert.equal(cSharpMajor.family, "A-shape barre");
});

test("every core root and quality has validated canonical shapes", async () => {
  const { ROOT_NOTES } = await import("../js/data/note-spellings.js");
  const { CHORD_QUALITIES } = await import("../js/data/chord-formulas.js");

  ROOT_NOTES.forEach((root) => {
    CHORD_QUALITIES.forEach((quality) => {
      if (quality.category === "jazz") return;
      const shapes = getCanonicalVoicings(createChord(root.id, quality.id));
      assert.ok(shapes.length >= 2, `${root.id} ${quality.id} has canonical shapes`);
      shapes.forEach((shape) => {
        shape.positions
          .filter((position) => position.fret > 0)
          .forEach((position) => assert.match(position.finger, /^[1-4]$/));
      });
    });
  });
});

test("jazz-essential qualities receive playable progressive catalogs", () => {
  const jazzQualities = [
    "6",
    "min6",
    "minmaj7",
    "m7b5",
    "dim7",
    "9",
    "maj9",
    "min9",
    "69",
    "13",
    "7b9",
    "7sharp9"
  ];

  jazzQualities.forEach((quality) => {
    const chord = createChord("C", quality);
    const catalogs = buildVoicingCatalogs(chord);
    assert.ok(catalogs.beginnerVoicings.length > 0, `${quality} has essentials`);
    assert.ok(
      catalogs.intermediateVoicings.length >= catalogs.beginnerVoicings.length,
      `${quality} has intermediate grips`
    );
    catalogs.beginnerVoicings.forEach((voicing) => {
      const pitchClasses = new Set(
        voicing.positions.map((position) => position.pitchClass)
      );
      chord.tones
        .filter((tone) => !tone.optional)
        .forEach((tone) => assert.ok(pitchClasses.has(tone.pitchClass)));
      assert.ok(voicing.fingerCount <= 4);
    });
  });
});

test("the intermediate catalog spans the neck with standard and easy movable forms", () => {
  const catalogs = buildVoicingCatalogs(createChord("C", "maj"));

  assert.equal(catalogs.beginnerVoicings[0].key, "x-3-2-0-1-0");
  assert.ok(
    catalogs.intermediateVoicings.some((voicing) => voicing.family === "A-form CAGED")
  );
  assert.ok(
    catalogs.intermediateVoicings.some((voicing) => voicing.family === "E-form CAGED")
  );
  assert.ok(
    catalogs.intermediateVoicings.some(
      (voicing) => voicing.family === "Movable triad" && voicing.minFret >= 12
    )
  );
});

test("major and minor beginner catalogs contain all five CAGED forms", async () => {
  const { ROOT_NOTES } = await import("../js/data/note-spellings.js");
  const expectedForms = ["A", "C", "D", "E", "G"];

  ROOT_NOTES.forEach((root) => {
    ["maj", "min"].forEach((quality) => {
      const catalogs = buildVoicingCatalogs(createChord(root.id, quality));
      const forms = catalogs.beginnerVoicings
        .map((voicing) => voicing.family.replace("-form CAGED", ""))
        .sort();

      assert.deepEqual(forms, expectedForms, `${root.id} ${quality} has five CAGED forms`);
      catalogs.beginnerVoicings.forEach((voicing) => {
        assert.ok(voicing.fingerCount <= 4);
        assert.equal(voicing.usesThumb, false);
      });
    });
  });
});

test("intermediate movable triads remain compact and use the taught upper string sets", () => {
  const catalogs = buildVoicingCatalogs(createChord("A", "min"));
  const triads = catalogs.intermediateVoicings.filter(
    (voicing) => voicing.family === "Movable triad"
  );

  assert.ok(triads.length > 0);
  triads.forEach((voicing) => {
    const strings = voicing.positions
      .map((position) => position.stringIndex)
      .sort((a, b) => a - b)
      .join(",");
    assert.match(strings, /^(2,3,4|3,4,5)$/);
    assert.equal(voicing.positions.length, 3);
    assert.ok(voicing.fingerCount <= 3);
    assert.ok(voicing.maxFret - voicing.minFret <= 2);
    assert.equal(voicing.usesThumb, false);
  });
});

test("intermediate seventh catalogs add compact commonly used movable grips", () => {
  const catalogs = buildVoicingCatalogs(createChord("C", "7"));
  const sevenths = catalogs.intermediateVoicings.filter(
    (voicing) => voicing.family === "Common 7th voicing"
  );

  assert.ok(sevenths.length > 0);
  sevenths.forEach((voicing) => {
    assert.equal(voicing.positions.length, 4);
    assert.ok(voicing.maxFret - voicing.minFret <= 3);
    assert.equal(voicing.usesThumb, false);
  });
});

test("intermediate catalogs include standard sixth-string-root jazz drop-3 grips", () => {
  const expected = [
    {
      quality: "maj7",
      key: "3-x-4-4-3-x",
      fingers: ["1", "3", "4", "2"]
    },
    {
      quality: "7",
      key: "3-x-3-4-3-x",
      fingers: ["2", "1", "3", "1"]
    },
    {
      quality: "min7",
      key: "3-x-3-3-3-x",
      fingers: ["2", "1", "1", "1"]
    }
  ];

  expected.forEach(({ quality, key, fingers }) => {
    const catalogs = buildVoicingCatalogs(createChord("G", quality));
    const voicing = catalogs.intermediateVoicings.find(
      (candidate) => candidate.key === key
    );
    assert.ok(voicing, `${quality} should include ${key}`);
    assert.equal(voicing.family, "Jazz drop 3");
    assert.deepEqual(
      voicing.positions.map((position) => position.finger),
      fingers
    );
  });
});

test("valid all-open triads are retained", () => {
  const voicings = generateVoicings(createChord("E", "min"));
  const openTriad = voicings.find((voicing) => voicing.key === "x-x-x-0-0-0");

  assert.ok(openTriad);
  assert.equal(openTriad.fingerCount, 0);
  assert.deepEqual(openTriad.stringStates, ["muted", "muted", "muted", "open", "open", "open"]);
});

test("every generated shape obeys tone, span, and fingering constraints", () => {
  const chord = createChord("F", "7");
  const voicings = generateVoicings(chord);

  assert.ok(voicings.length > 0);
  voicings.forEach((voicing) => {
    const pitchClasses = new Set(voicing.positions.map((position) => position.pitchClass));
    chord.tones.forEach((tone) => assert.ok(pitchClasses.has(tone.pitchClass)));
    assert.ok(voicing.positions.length >= VOICING_RULES.minPlayedStrings);
    assert.ok(voicing.maxFret - voicing.minFret <= VOICING_RULES.maxFretSpan);
    assert.ok(voicing.fingerCount <= 4);
  });
});

test("generation is deduplicated and stable", () => {
  const chord = createChord("E-flat", "min7");
  const first = generateVoicings(chord);
  const second = generateVoicings(chord);
  const keys = first.map((voicing) => voicing.key);

  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual(keys, second.map((voicing) => voicing.key));
});

test("adjacent notes at one fret can share a barre", () => {
  const positions = [
    { stringIndex: 0, fret: 5 },
    { stringIndex: 1, fret: 5 },
    { stringIndex: 2, fret: 5 }
  ];
  const fingering = assignFingers(positions);

  assert.equal(fingering.valid, true);
  assert.equal(fingering.fingerCount, 1);
  assert.equal(fingering.assignments.get("0:5"), "1");
  assert.equal(fingering.assignments.get("2:5"), "1");
});

test("a barre may pass under strings fretted higher", () => {
  const positions = [
    { stringIndex: 1, fret: 3 },
    { stringIndex: 2, fret: 5 },
    { stringIndex: 3, fret: 3 },
    { stringIndex: 4, fret: 5 },
    { stringIndex: 5, fret: 3 }
  ];
  const fingering = assignFingers(positions);

  assert.equal(fingering.valid, true);
  assert.equal(fingering.assignments.get("1:3"), "1");
  assert.equal(fingering.assignments.get("3:3"), "1");
  assert.equal(fingering.assignments.get("5:3"), "1");
});

test("the thumb may cover an isolated low-E note when four fingers are occupied", () => {
  const positions = [
    { stringIndex: 1, fret: 1 },
    { stringIndex: 2, fret: 2 },
    { stringIndex: 0, fret: 3 },
    { stringIndex: 3, fret: 3 },
    { stringIndex: 4, fret: 4 }
  ];
  const fingering = assignFingers(positions);

  assert.equal(fingering.valid, true);
  assert.equal(fingering.usesThumb, true);
  assert.equal(fingering.assignments.get("0:3"), "T");
});
