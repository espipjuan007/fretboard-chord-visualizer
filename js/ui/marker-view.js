export function getMarkerLabel(position, labelMode) {
  if (!position) return "";
  if (labelMode === "interval") return position.intervalShort;
  if (labelMode === "finger") return position.finger;
  return position.noteName;
}

export function createMarker({
  coordinate,
  owners,
  voicings,
  activeVoicingIndex,
  labelMode,
  onSelect
}) {
  const activeOwner = owners.includes(activeVoicingIndex);
  const activeVoicing = voicings[activeVoicingIndex];
  const activePosition = activeOwner
    ? activeVoicing.positions.find(
        (position) =>
          position.stringIndex === coordinate.stringIndex && position.fret === coordinate.fret
      )
    : null;
  const representative =
    activePosition ??
    voicings[owners[0]].positions.find(
      (position) =>
        position.stringIndex === coordinate.stringIndex && position.fret === coordinate.fret
    );

  const marker = document.createElement("button");
  marker.type = "button";
  marker.className = `marker${activeOwner ? " is-active" : ""}`;
  marker.dataset.string = String(coordinate.stringIndex);
  marker.dataset.fret = String(coordinate.fret);

  const visibleLabel = activeOwner ? getMarkerLabel(activePosition, labelMode) : "";
  marker.append(document.createTextNode(visibleLabel));

  const ownerDescription =
    owners.length === 1 ? "one fingering" : `${owners.length} overlapping fingerings`;
  const activeDescription = activeOwner ? `, selected label ${visibleLabel}` : "";
  marker.setAttribute(
    "aria-label",
    `${representative.noteName}, string ${6 - coordinate.stringIndex}, fret ${coordinate.fret}, ${ownerDescription}${activeDescription}`
  );
  marker.setAttribute("aria-pressed", String(activeOwner));

  marker.addEventListener("click", () => onSelect(owners, representative));
  return marker;
}
