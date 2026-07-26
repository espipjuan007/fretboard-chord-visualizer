import { AudioEngine } from "./audio/audio-engine.js";
import { PROGRESSION_PRESETS } from "./data/circle-of-fifths.js";
import { ROOT_NOTES } from "./data/note-spellings.js";
import { createChord } from "./music/chord-engine.js";
import { chordForDegree, createKey } from "./music/key-engine.js";
import { buildVoicingCatalogs } from "./music/voicing-catalogs.js";
import { createStore } from "./state.js";
import { AppTabs } from "./ui/app-tabs.js";
import { CircleView } from "./ui/circle-view.js";
import { ControlsView } from "./ui/controls.js";
import { FretboardView } from "./ui/fretboard-view.js";

const STORAGE_KEY = "fretboard-harmony-preferences-v1";
const compactViewport = window.matchMedia(
  "(max-width: 42.99rem), (max-height: 35rem)"
).matches;

function readPreferences() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function savePreferences(state) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        activeTool: state.activeTool,
        circleKeyId: state.circleKeyModel.tonic.id,
        circleMode: state.circleKeyModel.mode,
        tempo: state.circle.tempo,
        loop: state.circle.loop
      })
    );
  } catch {
    // The app remains fully usable when private browsing blocks persistence.
  }
}

function visibleCatalog(catalogs, catalogMode) {
  if (catalogMode === "all") return catalogs.allVoicings;
  if (catalogMode === "intermediate") return catalogs.intermediateVoicings;
  return catalogs.beginnerVoicings;
}

function clampTempo(value) {
  return Math.max(60, Math.min(160, Number(value) || 92));
}

function pickerRootForChord(chord) {
  if (ROOT_NOTES.some((root) => root.id === chord.root.id)) return chord.root.id;
  return (
    ROOT_NOTES.find((root) => root.pitchClass === chord.root.pitchClass)?.id ??
    "C"
  );
}

const preferences = readPreferences();
const initialChord = createChord("C", "maj");
const initialCatalogs = buildVoicingCatalogs(initialChord);
const initialCircleKey = createKey(
  preferences.circleKeyId ?? "C",
  preferences.circleMode ?? "major"
);
const hashTool =
  location.hash === "#circle"
    ? "circle"
    : location.hash === "#fretboard"
      ? "fretboard"
      : null;
const initialTool =
  hashTool ?? (preferences.activeTool === "circle" ? "circle" : "fretboard");

const store = createStore({
  activeTool: initialTool,
  root: initialChord.root.id,
  quality: initialChord.quality.id,
  chord: initialChord,
  ...initialCatalogs,
  voicings: initialCatalogs.beginnerVoicings,
  activeVoicingIndex: 0,
  labelMode: "finger",
  catalogMode: "beginner",
  controlsCollapsed: compactViewport,
  viewMode: "close",
  circleKeyModel: initialCircleKey,
  circle: {
    keyId: initialCircleKey.tonic.id,
    mode: initialCircleKey.mode,
    selectedDegree: 1,
    progressionDegrees: [],
    tempo: clampTempo(preferences.tempo),
    loop: Boolean(preferences.loop),
    controlsCollapsed: compactViewport,
    isPlaying: false,
    playingStep: -1
  }
});

const audio = new AudioEngine();
const auditionVoicingCache = new Map();

let fretboardView;
let circleView;
let controlsView;
let tabsView;

function stopAudio() {
  audio.stop();
  const state = store.getState();
  if (state.circle.isPlaying || state.circle.playingStep >= 0) {
    store.setState({
      circle: {
        ...state.circle,
        isPlaying: false,
        playingStep: -1
      }
    });
  }
}

function announceAudioFailure() {
  controlsView.announceMessage(
    "Audio is unavailable in this browser. Chord diagrams remain available."
  );
}

function getAuditionVoicing(chord) {
  const cacheKey = `${chord.root.pitchClass}:${chord.quality.id}`;
  if (auditionVoicingCache.has(cacheKey)) return auditionVoicingCache.get(cacheKey);

  const catalogs = buildVoicingCatalogs(chord);
  const voicing =
    catalogs.beginnerVoicings[0] ??
    catalogs.intermediateVoicings[0] ??
    catalogs.allVoicings[0] ??
    null;
  auditionVoicingCache.set(cacheKey, voicing);
  return voicing;
}

function playChord(chord) {
  const voicing = getAuditionVoicing(chord);
  const played = voicing ? audio.playVoicing(voicing.positions) : false;
  if (!played) announceAudioFailure();
  return played;
}

function selectVoicing(index, { announce = true, scroll = true, closeUp = false } = {}) {
  const state = store.getState();
  const count = state.voicings.length;
  if (count === 0) return;

  const normalizedIndex = ((index % count) + count) % count;
  store.setState({
    activeVoicingIndex: normalizedIndex,
    ...(closeUp ? { viewMode: "close" } : {})
  });

  const updatedState = store.getState();
  if (announce) controlsView.announce(updatedState);
  if (scroll || closeUp) {
    requestAnimationFrame(() =>
      fretboardView.scrollVoicingIntoView(updatedState.voicings[normalizedIndex])
    );
  }
}

function setFretboardChord(root, quality, { announce = true } = {}) {
  const chord = createChord(root, quality);
  const catalogs = buildVoicingCatalogs(chord);
  const currentMode = store.getState().catalogMode;
  const voicings = visibleCatalog(catalogs, currentMode);

  store.setState({
    root,
    quality,
    chord,
    ...catalogs,
    voicings,
    activeVoicingIndex: 0
  });
  if (announce) controlsView.announce(store.getState());
  if (store.getState().viewMode === "close") {
    requestAnimationFrame(() => fretboardView.scrollVoicingIntoView(voicings[0]));
  }
}

controlsView = new ControlsView({
  onChordChange(root, quality) {
    stopAudio();
    setFretboardChord(root, quality);
  },

  onPrevious() {
    selectVoicing(store.getState().activeVoicingIndex - 1);
  },

  onNext() {
    selectVoicing(store.getState().activeVoicingIndex + 1);
  },

  onLabelModeChange(labelMode) {
    store.setState({ labelMode });
  },

  onCatalogModeChange(catalogMode) {
    const state = store.getState();
    if (catalogMode === state.catalogMode) return;

    const activeKey = state.voicings[state.activeVoicingIndex]?.key;
    const voicings = visibleCatalog(state, catalogMode);
    const preservedIndex = voicings.findIndex((voicing) => voicing.key === activeKey);

    store.setState({
      catalogMode,
      voicings,
      activeVoicingIndex: preservedIndex >= 0 ? preservedIndex : 0
    });
    controlsView.announce(store.getState());
  },

  onToggleControls() {
    store.setState((state) => ({ controlsCollapsed: !state.controlsCollapsed }));
  },

  onToggleNeckView() {
    const nextViewMode = store.getState().viewMode === "full" ? "close" : "full";
    store.setState({
      viewMode: nextViewMode,
      ...(nextViewMode === "full" ? { controlsCollapsed: true } : {})
    });

    if (nextViewMode === "close") {
      const state = store.getState();
      requestAnimationFrame(() =>
        fretboardView.scrollVoicingIntoView(state.voicings[state.activeVoicingIndex])
      );
    }
  },

  onPlayVoicing() {
    const state = store.getState();
    const voicing = state.voicings[state.activeVoicingIndex];
    if (voicing && !audio.playVoicing(voicing.positions)) announceAudioFailure();
  }
});

fretboardView = new FretboardView({
  element: document.querySelector("#fretboard"),
  cardElement: document.querySelector("#fretboard-card"),
  scrollElement: document.querySelector("#fretboard-scroll"),
  onMarkerSelect(owners, position) {
    const activeIndex = store.getState().activeVoicingIndex;
    const activeOwnerPosition = owners.indexOf(activeIndex);
    const nextOwner =
      activeOwnerPosition >= 0
        ? owners[(activeOwnerPosition + 1) % owners.length]
        : owners[0];

    selectVoicing(nextOwner, { scroll: false, closeUp: true });
    if (position && !audio.playNote(position.midi)) announceAudioFailure();
  }
});

circleView = new CircleView({
  onToggleControls() {
    const state = store.getState();
    store.setState({
      circle: {
        ...state.circle,
        controlsCollapsed: !state.circle.controlsCollapsed
      }
    });
  },

  onKeyChange(keyId, mode) {
    stopAudio();
    const keyModel = createKey(keyId, mode);
    const state = store.getState();
    store.setState({
      circleKeyModel: keyModel,
      circle: {
        ...state.circle,
        keyId: keyModel.tonic.id,
        mode: keyModel.mode,
        selectedDegree: 1,
        isPlaying: false,
        playingStep: -1
      }
    });
    controlsView.announceMessage(
      `${keyModel.label}. ${keyModel.diatonicChords.length} diatonic chords shown.`
    );
  },

  onChordPreview(degree) {
    stopAudio();
    const state = store.getState();
    const selectedChord = chordForDegree(state.circleKeyModel, degree);
    store.setState({
      circle: {
        ...state.circle,
        selectedDegree: degree
      }
    });
    if (selectedChord) {
      playChord(selectedChord.chord);
      controlsView.announceMessage(
        `${selectedChord.romanNumeral}, ${selectedChord.chord.longName}, ${selectedChord.function} function.`
      );
    }
  },

  onAddDegree(degree) {
    stopAudio();
    const state = store.getState();
    if (state.circle.progressionDegrees.length >= 8) {
      controlsView.announceMessage("The progression tray is full.");
      return;
    }
    const item = chordForDegree(state.circleKeyModel, degree);
    store.setState({
      circle: {
        ...state.circle,
        selectedDegree: degree,
        progressionDegrees: [...state.circle.progressionDegrees, degree]
      }
    });
    if (item) {
      playChord(item.chord);
      controlsView.announceMessage(`${item.chord.longName} added to the progression.`);
    }
  },

  onViewOnFretboard() {
    stopAudio();
    const state = store.getState();
    const item = chordForDegree(state.circleKeyModel, state.circle.selectedDegree);
    if (!item) return;
    const root = pickerRootForChord(item.chord);
    setFretboardChord(root, item.qualityId, { announce: false });
    store.setState({ activeTool: "fretboard" });
    const updated = store.getState();
    controlsView.announce(updated);
  },

  onLoadPreset(presetId) {
    stopAudio();
    const state = store.getState();
    const preset = PROGRESSION_PRESETS[state.circleKeyModel.mode].find(
      (candidate) => candidate.id === presetId
    );
    if (!preset) return;
    store.setState({
      circle: {
        ...state.circle,
        progressionDegrees: [...preset.degrees],
        selectedDegree: preset.degrees[0],
        isPlaying: false,
        playingStep: -1
      }
    });
    controlsView.announceMessage(`${preset.label} progression loaded.`);
  },

  onPlayProgression() {
    const state = store.getState();
    const voicings = state.circle.progressionDegrees
      .map((degree) => chordForDegree(state.circleKeyModel, degree))
      .map((item) => (item ? getAuditionVoicing(item.chord) : null))
      .filter(Boolean);
    if (voicings.length === 0) return;

    store.setState({
      circle: {
        ...state.circle,
        isPlaying: true,
        playingStep: -1
      }
    });
    const started = audio.playProgression(voicings, {
      tempo: state.circle.tempo,
      beatsPerChord: 2,
      loop: state.circle.loop,
      onStep(playingStep) {
        const current = store.getState();
        store.setState({
          circle: {
            ...current.circle,
            playingStep
          }
        });
      },
      onComplete() {
        const current = store.getState();
        store.setState({
          circle: {
            ...current.circle,
            isPlaying: false,
            playingStep: -1
          }
        });
      }
    });
    if (!started) {
      stopAudio();
      announceAudioFailure();
    }
  },

  onStopProgression: stopAudio,

  onRemoveDegree() {
    stopAudio();
    const state = store.getState();
    store.setState({
      circle: {
        ...state.circle,
        progressionDegrees: state.circle.progressionDegrees.slice(0, -1)
      }
    });
  },

  onClearProgression() {
    stopAudio();
    const state = store.getState();
    store.setState({
      circle: {
        ...state.circle,
        progressionDegrees: []
      }
    });
  },

  onTempoChange(tempo) {
    stopAudio();
    const state = store.getState();
    store.setState({
      circle: {
        ...state.circle,
        tempo: clampTempo(tempo)
      }
    });
  },

  onLoopChange(loop) {
    stopAudio();
    const state = store.getState();
    store.setState({
      circle: {
        ...state.circle,
        loop
      }
    });
  },

  onHearScale() {
    stopAudio();
    const keyModel = store.getState().circleKeyModel;
    const baseMidi = 48 + keyModel.tonic.pitchClass;
    const midis = [
      ...keyModel.scale.map((tone) => baseMidi + tone.semitones),
      baseMidi + 12
    ];
    if (!audio.playScale(midis)) announceAudioFailure();
  }
});

tabsView = new AppTabs({
  onToolChange(activeTool) {
    if (activeTool === store.getState().activeTool) return;
    stopAudio();
    store.setState({ activeTool });
    if (activeTool === "fretboard") {
      const state = store.getState();
      requestAnimationFrame(() =>
        fretboardView.scrollVoicingIntoView(
          state.voicings[state.activeVoicingIndex],
          "auto"
        )
      );
    }
  }
});

store.subscribe((state) => {
  const desiredHash = state.activeTool === "circle" ? "#circle" : "#fretboard";
  if (location.hash !== desiredHash) {
    history.replaceState(null, "", desiredHash);
  }
  tabsView.render(state.activeTool);
  controlsView.render(state);
  fretboardView.render(state);
  circleView.render(state);
  savePreferences(state);
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopAudio();
});

const initialState = store.getState();
tabsView.render(initialState.activeTool);
controlsView.render(initialState);
fretboardView.render(initialState);
circleView.render(initialState);
controlsView.announce(initialState);
requestAnimationFrame(() =>
  fretboardView.scrollVoicingIntoView(initialState.voicings[0], "auto")
);
