export class AppTabs {
  constructor({ onToolChange }) {
    this.tabs = [...document.querySelectorAll("[role='tab'][data-tool]")];
    this.workspaces = new Map(
      this.tabs.map((tab) => [tab.dataset.tool, document.querySelector(`#${tab.getAttribute("aria-controls")}`)])
    );
    this.shell = document.querySelector(".app-shell");
    this.skipLink = document.querySelector("#skip-to-content");

    this.tabs.forEach((tab) => {
      tab.addEventListener("click", () => onToolChange(tab.dataset.tool));
      tab.addEventListener("keydown", (event) => {
        const currentIndex = this.tabs.indexOf(tab);
        let nextIndex = null;
        if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % this.tabs.length;
        if (event.key === "ArrowLeft") {
          nextIndex = (currentIndex - 1 + this.tabs.length) % this.tabs.length;
        }
        if (event.key === "Home") nextIndex = 0;
        if (event.key === "End") nextIndex = this.tabs.length - 1;
        if (nextIndex === null) return;

        event.preventDefault();
        const nextTab = this.tabs[nextIndex];
        nextTab.focus();
        onToolChange(nextTab.dataset.tool);
      });
    });
  }

  render(activeTool) {
    this.shell.dataset.activeTool = activeTool;
    this.tabs.forEach((tab) => {
      const active = tab.dataset.tool === activeTool;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      this.workspaces.get(tab.dataset.tool).hidden = !active;
    });

    const circleActive = activeTool === "circle";
    this.skipLink.href = circleActive ? "#circle-scroll" : "#fretboard-scroll";
    this.skipLink.textContent = circleActive ? "Skip to Circle of Fifths" : "Skip to fretboard";
  }
}
