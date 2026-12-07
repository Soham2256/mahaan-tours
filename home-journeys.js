const journeyGrid = document.querySelector("[data-journey-grid]");
const journeyCards = [...journeyGrid.querySelectorAll("[data-journey-card]")];
const filters = document.querySelector("[data-journey-controls]");
const regionButtons = [...filters.querySelectorAll("[data-region-filter]")];
const styleSelect = filters.querySelector("[data-style-filter]");
const filterStatus = document.querySelector("[data-filter-status]");
const showAll = document.querySelector("[data-show-all]");
let selectedRegion = "all";
let expanded = false;

function filterJourneys(announce = true) {
  const style = styleSelect.value;
  const filtered = selectedRegion !== "all" || style !== "all";
  let shown = 0;
  for (const card of journeyCards) {
    const matchesRegion = selectedRegion === "all" || card.dataset.region === selectedRegion;
    const matchesStyle = style === "all" || card.dataset.style === style;
    card.hidden = !(matchesRegion && matchesStyle && (filtered || expanded || card.hasAttribute("data-featured")));
    if (!card.hidden) shown += 1;
  }
  for (const button of regionButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.regionFilter === selectedRegion));
  }
  showAll.hidden = expanded && !filtered;
  if (announce) {
    filterStatus.textContent = shown
      ? `${shown} ${shown === 1 ? "journey" : "journeys"}`
      : "No journeys match. Try another region or travel style.";
  }
}

filters.hidden = false;
filterJourneys(false);
for (const button of regionButtons) {
  button.addEventListener("click", () => {
    selectedRegion = button.dataset.regionFilter;
    if (selectedRegion === "all") expanded = true;
    filterJourneys();
  });
}
styleSelect.addEventListener("change", () => filterJourneys());
showAll.addEventListener("click", () => {
  expanded = true;
  selectedRegion = "all";
  styleSelect.value = "all";
  filterJourneys();
  regionButtons[0].focus();
});

const preview = document.querySelector("[data-journey-preview]");
if (typeof preview.showModal === "function") {
  for (const card of journeyCards) {
    const button = card.querySelector("[data-preview-journey]");
    const photo = card.querySelector(".home-journey-image");
    button.hidden = false;
    const openPreview = () => {
      const link = card.querySelector("h3 a");
      const sourceImage = photo.querySelector("img");
      const image = preview.querySelector("[data-preview-image]");
      const duration = card.querySelector("[data-journey-duration]").textContent;
      preview.querySelector("[data-preview-region]").textContent =
        card.querySelector(".home-journey-meta span").textContent + " · " + duration;
      preview.querySelector("h2").textContent = link.textContent;
      image.src = sourceImage.getAttribute("src");
      image.alt = sourceImage.alt;
      preview.querySelector("[data-preview-summary]").textContent = card.querySelector("[data-journey-summary]").textContent;
      preview.querySelector("[data-preview-route]").textContent = card.querySelector("[data-journey-route]").textContent;
      preview.querySelector("[data-preview-link]").href = link.href;
      preview.querySelector("[data-preview-dates]").href = link.href + "#departures";
      preview.showModal();
      preview.querySelector("[data-close-preview]").focus();
    };
    button.addEventListener("click", openPreview);
    photo.setAttribute("aria-haspopup", "dialog");
    photo.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openPreview();
    });
  }
  preview.querySelector("[data-close-preview]").addEventListener("click", () => preview.close());
}

const stories = document.querySelector("[data-story-carousel]");
const storySlides = [...stories.querySelectorAll("[data-story-slide]")];
const storyControls = stories.querySelector("[data-story-controls]");
const storyPosition = storyControls.querySelector("[data-story-position]");
let currentStory = 0;
storyControls.hidden = false;
storyControls.addEventListener("click", (event) => {
  const control = event.target.closest("[data-story-step]");
  if (!control) return;
  storySlides[currentStory].hidden = true;
  currentStory = (currentStory + Number(control.dataset.storyStep) + storySlides.length) % storySlides.length;
  storySlides[currentStory].hidden = false;
  storyPosition.textContent = `${currentStory + 1} of ${storySlides.length}`;
});

const tripStyle = document.querySelector("[data-enquiry]").elements.namedItem("Travel style");
for (const link of document.querySelectorAll("[data-plan-style]")) {
  link.addEventListener("click", () => { tripStyle.value = link.dataset.planStyle; });
}
