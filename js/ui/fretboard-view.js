import { FRET_COUNT, STANDARD_TUNING } from "../music/fretboard-model.js";
import { createMarker } from "./marker-view.js";

const SINGLE_INLAYS = new Set([3, 5, 7, 9, 15, 17, 19, 21]);
const HORIZONTAL_NECK_QUERY =
  "(min-width: 64rem), (orientation: landscape) and (min-width: 35rem)";

export class FretboardView {
  constructor({ element, cardElement, scrollElement, onMarkerSelect }) {
    this.element = element;
    this.cardElement = cardElement;
    this.scrollElement = scrollElement;
    this.onMarkerSelect = onMarkerSelect;
    this.cells = new Map();
    this.statusElements = [];
    this.viewMode = "close";
    this.activeVoicing = null;
    this.orientationMedia = window.matchMedia(HORIZONTAL_NECK_QUERY);
    this.orientationMedia.addEventListener("change", () => {
      this.updateOrientationLabel();
      if (this.viewMode === "close" && this.activeVoicing) {
        requestAnimationFrame(() =>
          this.scrollVoicingIntoView(this.activeVoicing, "auto")
        );
      }
    });
    this.build();
    this.updateOrientationLabel();
  }

  updateOrientationLabel() {
    const orientation = this.orientationMedia.matches ? "Horizontal" : "Vertical";
    this.scrollElement.setAttribute(
      "aria-label",
      `${orientation} scrollable 22-fret guitar fretboard`
    );
  }

  build() {
    const fragment = document.createDocumentFragment();
    const stringHead = document.createElement("div");
    stringHead.className = "string-head";
    stringHead.setAttribute("role", "row");
    stringHead.setAttribute("aria-label", "Nut and active string states");

    STANDARD_TUNING.forEach((string) => {
      const status = document.createElement("div");
      status.className = "string-status";
      status.style.setProperty("--string-width", `${string.gauge}px`);
      status.setAttribute("role", "columnheader");
      status.setAttribute("aria-label", `${string.name}${string.octave} string`);

      const name = document.createElement("span");
      name.className = "string-status__name";
      name.textContent = `${string.name}${string.octave}`;

      const state = document.createElement("span");
      state.className = "string-status__state";
      state.dataset.state = "fretted";
      state.setAttribute("aria-hidden", "true");

      status.append(name, state);
      stringHead.append(status);
      this.statusElements.push({ status, state, string });
    });

    fragment.append(stringHead);

    for (let fret = 1; fret <= FRET_COUNT; fret += 1) {
      const row = document.createElement("div");
      row.className = "fret-row";
      row.dataset.fret = String(fret);
      row.setAttribute("role", "row");
      row.setAttribute("aria-label", `Fret ${fret}`);

      const fretNumber = document.createElement("span");
      fretNumber.className = "fret-number";
      fretNumber.textContent = String(fret);
      fretNumber.setAttribute("aria-hidden", "true");
      row.append(fretNumber);

      STANDARD_TUNING.forEach((string) => {
        const cell = document.createElement("div");
        cell.className = "fret-cell";
        cell.style.setProperty("--string-width", `${string.gauge}px`);
        cell.setAttribute("role", "gridcell");
        cell.setAttribute("aria-label", `${string.name}${string.octave} string, fret ${fret}`);
        row.append(cell);
        this.cells.set(`${string.index}:${fret}`, cell);
      });

      if (SINGLE_INLAYS.has(fret) || fret === 12) {
        const inlay = document.createElement("span");
        inlay.className = `fret-inlay${fret === 12 ? " fret-inlay--double" : ""}`;
        inlay.setAttribute("aria-hidden", "true");
        row.append(inlay);
      }

      fragment.append(row);
    }

    this.element.replaceChildren(fragment);
  }

  render(state) {
    const { voicings, activeVoicingIndex, labelMode, viewMode } = state;
    const activeVoicing = voicings[activeVoicingIndex];
    const viewModeChanged = viewMode !== this.viewMode;

    this.activeVoicing = activeVoicing;
    this.viewMode = viewMode;
    this.element.classList.toggle("is-full-neck", viewMode === "full");
    this.cardElement.classList.toggle("is-full-neck", viewMode === "full");
    if (viewModeChanged && viewMode === "full") {
      this.scrollElement.scrollTop = 0;
      this.scrollElement.scrollLeft = 0;
    }

    this.renderStringStates(activeVoicing);
    this.element.querySelectorAll(".marker").forEach((marker) => marker.remove());

    if (!activeVoicing || voicings.length === 0) {
      return;
    }

    const coordinates = new Map();
    voicings.forEach((voicing, voicingIndex) => {
      voicing.positions
        .filter((position) => position.fret > 0)
        .forEach((position) => {
          const key = `${position.stringIndex}:${position.fret}`;
          const entry = coordinates.get(key) ?? {
            coordinate: { stringIndex: position.stringIndex, fret: position.fret },
            owners: []
          };
          entry.owners.push(voicingIndex);
          coordinates.set(key, entry);
        });
    });

    coordinates.forEach(({ coordinate, owners }, key) => {
      const cell = this.cells.get(key);
      if (!cell) return;

      cell.append(
        createMarker({
          coordinate,
          owners,
          voicings,
          activeVoicingIndex,
          labelMode,
          onSelect: this.onMarkerSelect
        })
      );
    });
  }

  renderStringStates(activeVoicing) {
    this.statusElements.forEach(({ status, state, string }, stringIndex) => {
      const stringState = activeVoicing?.stringStates[stringIndex] ?? "muted";
      const symbol = stringState === "open" ? "O" : stringState === "muted" ? "X" : "";
      state.dataset.state = stringState;
      state.textContent = symbol;
      status.setAttribute(
        "aria-label",
        `${string.name}${string.octave} string, ${
          stringState === "open" ? "played open" : stringState === "muted" ? "muted" : "fretted"
        }`
      );
    });
  }

  scrollVoicingIntoView(voicing, behavior = "smooth") {
    if (!voicing) return;
    const fretted = voicing.positions.filter((position) => position.fret > 0);

    if (fretted.length === 0) {
      this.scrollElement.scrollTo({ top: 0, left: 0, behavior });
      return;
    }

    const minFret = Math.min(...fretted.map((position) => position.fret));
    const maxFret = Math.max(...fretted.map((position) => position.fret));
    const centerFret = Math.round((minFret + maxFret) / 2);
    const row = this.element.querySelector(`[data-fret="${centerFret}"]`);
    if (!row) return;

    if (this.orientationMedia.matches) {
      const targetLeft =
        row.offsetLeft - this.scrollElement.clientWidth / 2 + row.offsetWidth / 2;
      this.scrollElement.scrollTo({
        top: 0,
        left: Math.max(0, targetLeft),
        behavior
      });
      return;
    }

    const targetTop =
      row.offsetTop - this.scrollElement.clientHeight / 2 + row.offsetHeight / 2;
    this.scrollElement.scrollTo({
      top: Math.max(0, targetTop),
      left: 0,
      behavior
    });
  }
}
