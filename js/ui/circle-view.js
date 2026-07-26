import {
  CIRCLE_POSITIONS,
  PROGRESSION_PRESETS,
  keySignatureLabel
} from "../data/circle-of-fifths.js";
import { circleKeyOptions, chordForDegree } from "../music/key-engine.js";

const FUNCTION_LABELS = Object.freeze({
  tonic: "Tonic",
  predominant: "Predominant",
  dominant: "Dominant"
});

function option(value, label) {
  const element = document.createElement("option");
  element.value = value;
  element.textContent = label;
  return element;
}

function polarPoint(radius, angleDegrees) {
  const angle = ((angleDegrees - 90) * Math.PI) / 180;
  return {
    x: 200 + radius * Math.cos(angle),
    y: 200 + radius * Math.sin(angle)
  };
}

function sectorPath(innerRadius, outerRadius, startAngle, endAngle) {
  const outerStart = polarPoint(outerRadius, startAngle);
  const outerEnd = polarPoint(outerRadius, endAngle);
  const innerEnd = polarPoint(innerRadius, endAngle);
  const innerStart = polarPoint(innerRadius, startAngle);
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 0 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 0 0 ${innerStart.x} ${innerStart.y}`,
    "Z"
  ].join(" ");
}

function signatureBadge(signature) {
  if (signature.count === 0) return "0";
  return `${signature.count}${signature.accidental === "sharp" ? "♯" : "♭"}`;
}

export class CircleView {
  constructor({
    onToggleControls,
    onKeyChange,
    onChordPreview,
    onAddDegree,
    onViewOnFretboard,
    onLoadPreset,
    onPlayProgression,
    onStopProgression,
    onRemoveDegree,
    onClearProgression,
    onTempoChange,
    onLoopChange,
    onHearScale
  }) {
    this.callbacks = {
      onKeyChange,
      onChordPreview,
      onAddDegree,
      onViewOnFretboard,
      onLoadPreset
    };
    this.elements = {
      panel: document.querySelector(".circle-control-panel"),
      panelBody: document.querySelector("#circle-control-panel-body"),
      toggleControls: document.querySelector("#toggle-circle-controls"),
      keyName: document.querySelector("#circle-key-name"),
      keySignature: document.querySelector("#circle-key-signature"),
      keySelect: document.querySelector("#circle-key-select"),
      mode: document.querySelector("#circle-mode"),
      hearScale: document.querySelector("#hear-scale"),
      rings: document.querySelector("#circle-rings"),
      keyButtons: document.querySelector("#circle-key-buttons"),
      centerKey: document.querySelector("#circle-center-key"),
      centerMode: document.querySelector("#circle-center-mode"),
      centerSignature: document.querySelector("#circle-center-signature"),
      selectedChordTitle: document.querySelector("#selected-chord-title"),
      selectedChordNotes: document.querySelector("#selected-chord-notes"),
      viewOnFretboard: document.querySelector("#view-on-fretboard"),
      chordGroups: document.querySelector("#chord-groups"),
      presets: document.querySelector("#progression-presets"),
      tray: document.querySelector("#progression-tray"),
      progressionCount: document.querySelector("#progression-count"),
      playProgression: document.querySelector("#play-progression"),
      stopProgression: document.querySelector("#stop-progression"),
      removeDegree: document.querySelector("#remove-progression-chord"),
      clearProgression: document.querySelector("#clear-progression"),
      tempo: document.querySelector("#progression-tempo"),
      tempoOutput: document.querySelector("#tempo-output"),
      loop: document.querySelector("#progression-loop")
    };
    this.renderedMode = null;

    this.buildWheel();
    this.bindEvents({
      onToggleControls,
      onPlayProgression,
      onStopProgression,
      onRemoveDegree,
      onClearProgression,
      onTempoChange,
      onLoopChange,
      onHearScale
    });
  }

  buildWheel() {
    const svgNamespace = "http://www.w3.org/2000/svg";
    const ringFragment = document.createDocumentFragment();
    const buttonFragment = document.createDocumentFragment();

    CIRCLE_POSITIONS.forEach((position, index) => {
      const startAngle = index * 30 - 15;
      const endAngle = index * 30 + 15;
      [
        { mode: "major", inner: 142, outer: 194 },
        { mode: "minor", inner: 92, outer: 140 }
      ].forEach(({ mode, inner, outer }) => {
        const path = document.createElementNS(svgNamespace, "path");
        path.setAttribute("d", sectorPath(inner, outer, startAngle, endAngle));
        path.setAttribute("class", `circle-sector circle-sector--${mode}`);
        path.dataset.circleIndex = String(index);
        path.dataset.circleMode = mode;
        ringFragment.append(path);

        const key = position[mode];
        const button = document.createElement("button");
        button.type = "button";
        button.className = `circle-key-button circle-key-button--${mode}`;
        button.style.setProperty("--key-angle", `${index * 30}deg`);
        button.dataset.circleIndex = String(index);
        button.dataset.circleMode = mode;
        button.dataset.keyId = key.id;
        button.setAttribute(
          "aria-label",
          `${key.label.replace(/m$/, " minor")}, ${keySignatureLabel(position.signature)}`
        );

        const label = document.createElement("strong");
        label.textContent = key.label;
        const detail = document.createElement("small");
        detail.textContent =
          key.alternateLabel ?? (mode === "major" ? signatureBadge(position.signature) : "relative");
        button.append(label, detail);
        buttonFragment.append(button);
      });
    });

    this.elements.rings.replaceChildren(ringFragment);
    this.elements.keyButtons.replaceChildren(buttonFragment);
  }

  bindEvents({
    onToggleControls,
    onPlayProgression,
    onStopProgression,
    onRemoveDegree,
    onClearProgression,
    onTempoChange,
    onLoopChange,
    onHearScale
  }) {
    this.elements.toggleControls.addEventListener("click", onToggleControls);
    this.elements.keySelect.addEventListener("change", () =>
      this.callbacks.onKeyChange(
        this.elements.keySelect.value,
        this.elements.mode.querySelector("[aria-pressed='true']").dataset.circleMode
      )
    );
    this.elements.mode.addEventListener("click", (event) => {
      const button = event.target.closest("[data-circle-mode]");
      if (button) this.callbacks.onKeyChange(this.elements.keySelect.value, button.dataset.circleMode);
    });
    this.elements.keyButtons.addEventListener("click", (event) => {
      const button = event.target.closest("[data-key-id]");
      if (button) {
        this.callbacks.onKeyChange(button.dataset.keyId, button.dataset.circleMode);
      }
    });
    this.elements.chordGroups.addEventListener("click", (event) => {
      const preview = event.target.closest("[data-preview-degree]");
      const add = event.target.closest("[data-add-degree]");
      if (add) this.callbacks.onAddDegree(Number(add.dataset.addDegree));
      else if (preview) this.callbacks.onChordPreview(Number(preview.dataset.previewDegree));
    });
    this.elements.presets.addEventListener("click", (event) => {
      const button = event.target.closest("[data-preset-id]");
      if (button) this.callbacks.onLoadPreset(button.dataset.presetId);
    });
    this.elements.viewOnFretboard.addEventListener("click", this.callbacks.onViewOnFretboard);
    this.elements.playProgression.addEventListener("click", onPlayProgression);
    this.elements.stopProgression.addEventListener("click", onStopProgression);
    this.elements.removeDegree.addEventListener("click", onRemoveDegree);
    this.elements.clearProgression.addEventListener("click", onClearProgression);
    this.elements.tempo.addEventListener("input", () =>
      onTempoChange(Number(this.elements.tempo.value))
    );
    this.elements.loop.addEventListener("change", () => onLoopChange(this.elements.loop.checked));
    this.elements.hearScale.addEventListener("click", onHearScale);
  }

  renderKeyOptions(keyModel) {
    if (this.renderedMode === keyModel.mode) return;
    this.renderedMode = keyModel.mode;
    const fragment = document.createDocumentFragment();
    circleKeyOptions(keyModel.mode).forEach((key) => fragment.append(option(key.id, key.label)));
    this.elements.keySelect.replaceChildren(fragment);
  }

  renderWheel(keyModel) {
    const selectedIndex = CIRCLE_POSITIONS.findIndex(
      (position) => position[keyModel.mode].id === keyModel.tonic.id
    );
    const previousIndex = (selectedIndex - 1 + CIRCLE_POSITIONS.length) % CIRCLE_POSITIONS.length;
    const nextIndex = (selectedIndex + 1) % CIRCLE_POSITIONS.length;

    [...this.elements.keyButtons.children, ...this.elements.rings.children].forEach((element) => {
      const index = Number(element.dataset.circleIndex);
      const mode = element.dataset.circleMode;
      const selected = index === selectedIndex && mode === keyModel.mode;
      const relative = index === selectedIndex && mode !== keyModel.mode;
      const neighbor =
        mode === keyModel.mode && (index === previousIndex || index === nextIndex);
      element.classList.toggle("is-selected", selected);
      element.classList.toggle("is-relative", relative);
      element.classList.toggle("is-neighbor", neighbor);
      if (element.matches("button")) {
        element.setAttribute("aria-pressed", String(selected));
      }
    });
  }

  renderChordGroups(keyModel, selectedDegree) {
    const fragment = document.createDocumentFragment();
    ["tonic", "predominant", "dominant"].forEach((functionName) => {
      const group = document.createElement("section");
      group.className = "chord-function-group";
      group.dataset.function = functionName;

      const heading = document.createElement("h4");
      heading.textContent = FUNCTION_LABELS[functionName];
      const items = document.createElement("div");
      items.className = "chord-function-group__items";

      keyModel.diatonicChords
        .filter((item) => item.function === functionName)
        .forEach((item) => {
          const wrapper = document.createElement("div");
          wrapper.className = "chord-tile-wrap";

          const button = document.createElement("button");
          button.type = "button";
          button.className = `chord-tile${item.degree === selectedDegree ? " is-selected" : ""}`;
          button.dataset.function = item.function;
          button.dataset.previewDegree = String(item.degree);
          button.setAttribute("aria-pressed", String(item.degree === selectedDegree));
          button.setAttribute(
            "aria-label",
            `Hear ${item.romanNumeral}, ${item.chord.longName}, ${FUNCTION_LABELS[item.function]} function`
          );

          const numeral = document.createElement("span");
          numeral.textContent = `${item.romanNumeral} · ${FUNCTION_LABELS[item.function]}`;
          const name = document.createElement("strong");
          name.textContent = item.chord.name;
          button.append(numeral, name);

          const add = document.createElement("button");
          add.type = "button";
          add.className = "add-chord-button";
          add.dataset.addDegree = String(item.degree);
          add.setAttribute("aria-label", `Add ${item.chord.longName} to progression`);
          add.textContent = "+";
          wrapper.append(button, add);
          items.append(wrapper);
        });

      group.append(heading, items);
      fragment.append(group);
    });
    this.elements.chordGroups.replaceChildren(fragment);
  }

  renderPresets(keyModel) {
    const fragment = document.createDocumentFragment();
    PROGRESSION_PRESETS[keyModel.mode].forEach((preset) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "preset-button";
      button.dataset.presetId = preset.id;
      const numerals = preset.degrees
        .map((degree) => chordForDegree(keyModel, degree).romanNumeral)
        .join("–");
      button.append(document.createTextNode(preset.label));
      const detail = document.createElement("small");
      detail.textContent = numerals;
      button.append(detail);
      fragment.append(button);
    });
    this.elements.presets.replaceChildren(fragment);
  }

  renderTray(keyModel, circleState) {
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < 8; index += 1) {
      const degree = circleState.progressionDegrees[index];
      const item = degree ? chordForDegree(keyModel, degree) : null;
      const slot = document.createElement("div");
      slot.className =
        `progression-slot${item ? " is-filled" : ""}` +
        `${circleState.playingStep === index ? " is-playing" : ""}`;
      if (item) {
        const numeral = document.createElement("strong");
        numeral.textContent = item.romanNumeral;
        const name = document.createElement("small");
        name.textContent = item.chord.name;
        slot.append(numeral, name);
      } else {
        slot.textContent = String(index + 1);
      }
      fragment.append(slot);
    }
    this.elements.tray.replaceChildren(fragment);
  }

  render(state) {
    const { circleKeyModel: keyModel, circle: circleState } = state;
    const selectedChord =
      chordForDegree(keyModel, circleState.selectedDegree) ?? keyModel.diatonicChords[0];
    const signatureText = keySignatureLabel(keyModel.signature);

    this.renderKeyOptions(keyModel);
    this.elements.keySelect.value = keyModel.tonic.id;
    this.elements.keyName.textContent = keyModel.label;
    this.elements.keySignature.textContent =
      `${signatureText} · Relative ${keyModel.relativeKey.label}`;
    this.elements.centerKey.textContent = keyModel.tonic.label;
    this.elements.centerMode.textContent = keyModel.mode === "major" ? "Major" : "Minor";
    this.elements.centerSignature.textContent =
      keyModel.signature.count === 0 ? "Natural" : signatureBadge(keyModel.signature);

    this.elements.mode.querySelectorAll("[data-circle-mode]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.circleMode === keyModel.mode));
    });
    this.elements.selectedChordTitle.textContent =
      `${selectedChord.romanNumeral} · ${selectedChord.chord.longName}`;
    this.elements.selectedChordNotes.textContent = selectedChord.chord.tones
      .map((tone) => tone.noteName)
      .join(" · ");
    this.elements.viewOnFretboard.textContent = `View ${selectedChord.chord.name} on fretboard`;

    this.renderWheel(keyModel);
    this.renderChordGroups(keyModel, selectedChord.degree);
    this.renderPresets(keyModel);
    this.renderTray(keyModel, circleState);

    this.elements.progressionCount.textContent =
      `${circleState.progressionDegrees.length} / 8`;
    this.elements.tempo.value = String(circleState.tempo);
    this.elements.tempoOutput.value = `${circleState.tempo} BPM`;
    this.elements.tempoOutput.textContent = `${circleState.tempo} BPM`;
    this.elements.loop.checked = circleState.loop;
    this.elements.playProgression.disabled =
      circleState.progressionDegrees.length === 0 || circleState.isPlaying;
    this.elements.stopProgression.disabled = !circleState.isPlaying;
    this.elements.removeDegree.disabled =
      circleState.progressionDegrees.length === 0 || circleState.isPlaying;
    this.elements.clearProgression.disabled =
      circleState.progressionDegrees.length === 0 || circleState.isPlaying;

    this.elements.panel.classList.toggle("is-collapsed", circleState.controlsCollapsed);
    this.elements.panelBody.hidden = circleState.controlsCollapsed;
    this.elements.toggleControls.setAttribute(
      "aria-expanded",
      String(!circleState.controlsCollapsed)
    );
    this.elements.toggleControls.setAttribute(
      "aria-label",
      circleState.controlsCollapsed
        ? "Expand Circle of Fifths controls"
        : "Collapse Circle of Fifths controls"
    );
  }
}
