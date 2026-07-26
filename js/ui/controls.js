import { CHORD_QUALITIES } from "../data/chord-formulas.js";
import { ROOT_NOTES } from "../data/note-spellings.js";

function option(value, label) {
  const element = document.createElement("option");
  element.value = value;
  element.textContent = label;
  return element;
}

export class ControlsView {
  constructor({
    onChordChange,
    onPrevious,
    onNext,
    onLabelModeChange,
    onCatalogModeChange,
    onToggleControls,
    onToggleNeckView,
    onPlayVoicing
  }) {
    this.elements = {
      panel: document.querySelector(".control-panel"),
      panelBody: document.querySelector("#control-panel-body"),
      toggleControls: document.querySelector("#toggle-controls"),
      root: document.querySelector("#root-select"),
      quality: document.querySelector("#quality-select"),
      previous: document.querySelector("#previous-voicing"),
      next: document.querySelector("#next-voicing"),
      chordName: document.querySelector("#chord-name"),
      count: document.querySelector("#variation-count"),
      shapeSummary: document.querySelector("#shape-summary"),
      notes: document.querySelector("#chord-notes"),
      intervals: document.querySelector("#chord-intervals"),
      labelMode: document.querySelector("#label-mode"),
      catalogMode: document.querySelector("#catalog-mode"),
      beginnerCount: document.querySelector("#beginner-count"),
      intermediateCount: document.querySelector("#intermediate-count"),
      allCount: document.querySelector("#all-count"),
      playVoicing: document.querySelector("#play-voicing"),
      fretboardTitle: document.querySelector("#fretboard-title"),
      toggleNeckView: document.querySelector("#toggle-neck-view"),
      neckViewIcon: document.querySelector("#neck-view-icon"),
      neckViewLabel: document.querySelector("#neck-view-label"),
      liveStatus: document.querySelector("#live-status")
    };

    ROOT_NOTES.forEach((root) => this.elements.root.append(option(root.id, root.label)));
    const coreQualities = document.createElement("optgroup");
    coreQualities.label = "Core chords";
    const jazzQualities = document.createElement("optgroup");
    jazzQualities.label = "Jazz essentials";
    CHORD_QUALITIES.forEach((quality) => {
      const group = quality.category === "jazz" ? jazzQualities : coreQualities;
      group.append(option(quality.id, quality.label));
    });
    this.elements.quality.append(coreQualities, jazzQualities);

    const emitChordChange = () =>
      onChordChange(this.elements.root.value, this.elements.quality.value);

    this.elements.root.addEventListener("change", emitChordChange);
    this.elements.quality.addEventListener("change", emitChordChange);
    this.elements.previous.addEventListener("click", onPrevious);
    this.elements.next.addEventListener("click", onNext);
    this.elements.toggleControls.addEventListener("click", onToggleControls);
    this.elements.toggleNeckView.addEventListener("click", onToggleNeckView);
    this.elements.playVoicing.addEventListener("click", onPlayVoicing);

    this.elements.labelMode.addEventListener("click", (event) => {
      const button = event.target.closest("[data-label-mode]");
      if (button) onLabelModeChange(button.dataset.labelMode);
    });

    this.elements.catalogMode.addEventListener("click", (event) => {
      const button = event.target.closest("[data-catalog-mode]");
      if (button) onCatalogModeChange(button.dataset.catalogMode);
    });
  }

  render(state) {
    const {
      chord,
      voicings,
      allVoicings,
      activeVoicingIndex,
      labelMode,
      catalogMode,
      controlsCollapsed,
      viewMode
    } = state;
    const voicing = voicings[activeVoicingIndex];
    const hasVoicings = voicings.length > 0;
    const beginnerCount = state.beginnerVoicings.length;
    const intermediateCount = state.intermediateVoicings.length;

    this.elements.root.value = chord.root.id;
    this.elements.quality.value = chord.quality.id;
    this.elements.chordName.textContent = chord.longName;
    this.elements.count.textContent = hasVoicings
      ? `${activeVoicingIndex + 1} / ${voicings.length}`
      : "0 / 0";
    this.elements.shapeSummary.textContent = voicing
      ? `${voicing.family} · ${voicing.inversion}`
      : "No playable shapes";
    this.elements.notes.textContent = chord.tones.map((tone) => tone.noteName).join(" · ");
    this.elements.intervals.textContent = chord.tones
      .map((tone) => tone.intervalFormula)
      .join(" · ");
    this.elements.previous.disabled = !hasVoicings;
    this.elements.next.disabled = !hasVoicings;
    this.elements.playVoicing.disabled = !hasVoicings;
    this.elements.beginnerCount.textContent = String(beginnerCount);
    this.elements.intermediateCount.textContent = String(intermediateCount);
    this.elements.allCount.textContent = String(allVoicings.length);
    this.elements.fretboardTitle.textContent = `${catalogMode} guitar chord voicings`;

    this.elements.panel.classList.toggle("is-collapsed", controlsCollapsed);
    this.elements.panelBody.hidden = controlsCollapsed;
    this.elements.toggleControls.setAttribute("aria-expanded", String(!controlsCollapsed));
    this.elements.toggleControls.setAttribute(
      "aria-label",
      controlsCollapsed ? "Expand chord controls" : "Collapse chord controls"
    );

    this.elements.labelMode.querySelectorAll("[data-label-mode]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.labelMode === labelMode));
    });

    this.elements.catalogMode.querySelectorAll("[data-catalog-mode]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.catalogMode === catalogMode));
    });

    const fullNeck = viewMode === "full";
    this.elements.toggleNeckView.setAttribute("aria-pressed", String(fullNeck));
    this.elements.toggleNeckView.setAttribute(
      "aria-label",
      fullNeck ? "Return to close-up fretboard view" : "Fit the full 22-fret neck on screen"
    );
    this.elements.toggleNeckView.title = fullNeck ? "Close-up view" : "Show full neck";
    this.elements.neckViewIcon.textContent = fullNeck ? "⤡" : "⤢";
    this.elements.neckViewLabel.textContent = fullNeck ? "Close up" : "Full neck";
  }

  announce(state) {
    const voicing = state.voicings[state.activeVoicingIndex];
    if (!voicing) {
      this.elements.liveStatus.textContent = `No playable ${state.chord.longName} voicings found.`;
      return;
    }

    this.elements.liveStatus.textContent =
      `${state.chord.longName}. ${state.catalogMode} catalog, fingering ` +
      `${state.activeVoicingIndex + 1} of ${state.voicings.length}. ` +
      `${voicing.family}, ${voicing.inversion}.`;
  }

  announceMessage(message) {
    this.elements.liveStatus.textContent = message;
  }
}
