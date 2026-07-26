# Fretboard Chord Visualizer

A responsive, framework-free guitar chord and harmony explorer. Use the 22-fret neck to study
playable voicings, then switch to the interactive Circle of Fifths to hear keys, diatonic
chords, and common progressions.

## Run locally

```bash
npm run serve
```

The command prints two addresses. Use <http://localhost:4173> on the Mac and open the printed
`.local` address on an iPhone connected to the same Wi-Fi. On this Mac, the stable address is:

<http://juans-macbook-pro-2.local:4173>

Use that `.local` address—not the numeric `192.168.x.x` address—before choosing **Add to Home
Screen**. The Bonjour hostname stays the same when the router assigns the Mac a different IP.
The Mac must remain awake, connected to the same Wi-Fi, and running `npm run serve`.

The app has no runtime dependencies and uses native ES modules, so it must be viewed through
the local server rather than by double-clicking `index.html`.

## Publish with GitHub Pages

The included GitHub Actions workflow tests and publishes the app whenever `main` is pushed.
GitHub Pages provides a stable HTTPS address suitable for **Add to Home Screen** on iPhone.

1. Create a public GitHub repository named `fretboard-chord-visualizer`.
2. Push this project to the repository's `main` branch.
3. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Open the **Actions** tab and wait for **Deploy to GitHub Pages** to finish.

The live app is available at:

[https://espipjuan007.github.io/fretboard-chord-visualizer/](https://espipjuan007.github.io/fretboard-chord-visualizer/)

Every later push to `main` runs the tests and updates the published app automatically. All
browser assets use relative URLs, so the project works correctly at the repository subpath.

## Test

```bash
npm test
```

Tests use Node's built-in test runner and cover fretboard pitch math, chord spelling, inversion
classification, key signatures, diatonic harmony, audio scheduling, voicing constraints,
deduplication, barres, and thumb assignments.

## Interaction

- Change the root or quality to regenerate the catalog.
- The quality picker separates familiar **Core chords** from **Jazz essentials**, including
  6, minor 6, minor-major 7, half-diminished, diminished 7, 9ths, 6/9, dominant 13,
  and altered dominant 7♭9/7♯9 colors.
- **Beginner** contains verified open chords and recognizable C/A/G/E/D CAGED forms
  (using practical partial forms where the complete grip is unnecessarily difficult).
- **Intermediate** retains CAGED and adds other commonly played compact triad inversions,
  seventh voicings, movable jazz drop-3 grips, and validated chord-book positions.
- Choose **All** for the complete advanced catalog.
- Common shapes and finger numbers use the editor-curated Chords DB dataset, with
  beginner open-position corrections cross-checked against Fender's published lessons.
- Familiar open chords lead the catalog, followed by standard E-shape and A-shape barres;
  less familiar compact/CAGED positions come afterward.
- Use **Previous shape** and **Next shape** to move through canonical positions first.
- Tap a fret marker to select a shape that owns it. Repeated taps cycle overlapping shapes.
- Use **Full neck** to fit all 22 frets on screen. Tapping a marker returns to close-up view.
- Portrait mobile uses a vertical neck; landscape mobile and desktop automatically use a
  horizontal neck with left-to-right fret navigation.
- Collapse the control panel when you want the maximum possible fretboard space.
- Marker labels default to finger numbers and can switch to note names or intervals.
- `O` and `X` above the nut always describe the selected shape.
- Tap the play button in the chord summary to hear the selected voicing as a low-to-high strum.
- Tapping a fret marker also plays its individual pitch.

## Circle of Fifths

- Use the compact header tabs to switch tools without reducing the working area.
- The outer ring contains major keys; the inner ring contains their relative minor keys.
- Select any ring key to see its seven theory-correct diatonic triads, grouped by tonic,
  predominant, and dominant function.
- Tap a chord to hear it, or use its `+` button to add it to the eight-slot progression tray.
- Load a common progression preset, set its tempo, optionally loop it, and hear it played using
  validated guitar voicings.
- **View on fretboard** transfers the selected chord while preserving the current learning
  catalog.
- Audio uses a local Web Audio plucked-string model with acoustic-body resonances, warm EQ, and
  a short generated room response. It downloads no samples and starts only after an explicit
  tap or click.
- The active tool, Circle key, tempo, and loop setting are saved on the device.

## Generation rules

- Standard tuning: E2–A2–D3–G3–B3–E4.
- Frets: nut through fret 22.
- Generated shapes contain every chord tone; canonical seventh-chord grips may omit the fifth,
  matching standard guitar-chart practice.
- Extended jazz grips retain the root, quality-defining 3rd, 7th or 6th, and named extension.
  The unaltered 5th—and the 9th/11th in a 13th chord—may be omitted in standard guitar fashion.
- Imported shapes with a missing finger assignment, an incorrect chord tone, or a missing
  defining chord tone are rejected before reaching the interface.
- Three to six strings must sound.
- Fretted notes fit within four adjacent frets.
- At most one internal string may be muted.
- Up to four fingers are assigned, with adjacent same-fret notes treated as a barre.
- The thumb is permitted only for an isolated low-E fretted note.

The generator, theory model, state, and UI renderer are separate ES modules so additional
qualities, tunings, and filters can be added without rewriting the interface.

## Learning-level references

The progressive catalogs follow established teaching sequences rather than treating fret
position alone as difficulty:

- [Berklee Guitar Fundamentals](https://online.berklee.edu/courses/guitar-fundamentals)
  introduces open chords before movable upper-string triads, then fifth- and sixth-string-root
  barre chords.
- [Fender's beginner FAQ](https://www.fender.com/articles/setup/for-those-about-to-rock-10-beginner-faqs)
  describes barre shapes as movable through every key while noting their additional strength
  and stretching demands.
- [Applied Guitar Theory](https://appliedguitartheory.com/lessons/play-chord-progressions-by-position/)
  documents using E-, A-, and other CAGED-derived positions to move progressions along the neck.
- [Fender's CAGED introduction](https://www.fender.com/articles/scales/major-guitar-scales)
  defines the system around the five C, A, G, E, and D open-position forms.
- [Applied Guitar Theory's CAGED guide](https://appliedguitartheory.com/lessons/caged-guitar-theory-system/)
  documents movable forms and recommends omitting impractical notes from harder G-form grips.
- [Berklee's triad-inversion lesson](https://online.berklee.edu/takenote/guitar-chords-101-triad-inversions-up-the-fretboard/)
  teaches commonly used root-position and inverted triads across the upper string sets.
- [Berklee Guitar Chords 101](https://online.berklee.edu/courses/guitar-chords-101)
  defines drop-3 guitar voicings as a bottom string, a skipped string, and three adjacent
  upper strings.
- [Jazz Guitar Online's major-chord lesson](https://www.jazzguitar.be/blog/major-chords/)
  documents movable major-7 drop-3 voicings and their interval structures.

See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for the canonical chord-data license.

## Harmony references

- [Berklee's Circle of Fifths guide](https://online.berklee.edu/takenote/circle-of-fifths-the-key-to-unlocking-harmonic-understanding/)
  documents clockwise sharps, counterclockwise flats, key signatures, and relative minors.
- [Open Music Theory's harmonic-functions lesson](https://openmusictheory.github.io/harmonicFunctions.html)
  describes tonic, predominant, and dominant functional families.
- [Ableton Learning Music](https://learningmusic.ableton.com/advanced-topics/triads-in-every-key.html)
  demonstrates generating and hearing the diatonic triads in every key.
- [Berklee's common-progression guide](https://online.berklee.edu/takenote/common-chord-progressions-and-how-to-make-them-your-own/)
  supports the major-key progression presets used in the app.
