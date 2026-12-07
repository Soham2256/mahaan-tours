const menu = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-nav");
const header = document.querySelector(".way-header");
const narrow = matchMedia("(max-width: 900px)");
const serviceMenu = document.querySelector("[data-service-menu]");

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  navigation.hidden = narrow.matches && !open;
  if (!open && serviceMenu) serviceMenu.open = false;
}

function syncMenu() {
  menu.hidden = !narrow.matches;
  setMenu(false);
}

menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
narrow.addEventListener("change", syncMenu);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
  if (serviceMenu?.open && serviceMenu.contains(document.activeElement)) {
    serviceMenu.open = false;
    serviceMenu.querySelector("summary").focus();
  } else if (menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", (event) => {
  if (narrow.matches && !header.contains(event.target)) setMenu(false);
  else if (serviceMenu?.open && !serviceMenu.contains(event.target)) serviceMenu.open = false;
});
header.addEventListener("click", (event) => {
  if (narrow.matches && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) && event.target.closest("a[href]")) setMenu(false);
});
syncMenu();

function syncHeader() {
  header.classList.toggle("is-scrolled", scrollY > 80);
}
addEventListener("scroll", syncHeader, { passive: true });
syncHeader();

const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");
const film = document.querySelector("[data-ambient-film]");
if (film && !calmMotion.matches && !narrow.matches && !navigator.connection?.saveData) {
  const stopFilm = () => {
    film.pause();
    film.classList.remove("is-playing");
  };
  const honorMotionPreference = () => {
    if (calmMotion.matches || narrow.matches) stopFilm();
  };
  calmMotion.addEventListener("change", honorMotionPreference);
  narrow.addEventListener("change", honorMotionPreference);
  film.addEventListener("playing", () => {
    if (calmMotion.matches || narrow.matches) stopFilm();
    else film.classList.add("is-playing");
  }, { once: true });
  film.addEventListener("ended", async () => {
    const still = document.querySelector("[data-film-still]");
    still.src = "assets/jaipur-still.webp";
    try {
      await still.decode();
      film.classList.remove("is-playing");
    } catch {
      // Keep the final frame on screen if the matching still cannot load.
    }
  }, { once: true });
  const startFilm = () => {
    if (calmMotion.matches || narrow.matches) return;
    film.src = film.dataset.ambientFilm;
    film.play().catch(stopFilm);
  };
  if ("IntersectionObserver" in window) {
    const filmObserver = new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      startFilm();
    }, { threshold: 0.35 });
    filmObserver.observe(film);
  } else {
    startFilm();
  }
}

if (!calmMotion.matches && "IntersectionObserver" in window) {
  const arrivals = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("has-arrived");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.1 });
  document.querySelectorAll(".tour-cover, .tour-experience figure, .photo-rail-list, .home-landscape")
    .forEach((photo) => {
      photo.classList.add("motion-image");
      arrivals.observe(photo);
    });
  document.querySelectorAll(
    ".home-chapter-heading, .photo-rail-heading, .card-copy, .guide-grid > article, .tour-days > li, .journey-facts > div, .departure-picker, .enquiry, .booking-introduction, .contact-page address"
  ).forEach((section) => {
    section.classList.add("motion-copy");
    arrivals.observe(section);
  });
}

const photoGalleries = document.querySelectorAll("[data-photo-rail]");
if (photoGalleries.length) {
  const viewer = document.createElement("dialog");
  viewer.className = "photo-viewer";
  viewer.setAttribute("aria-label", "Destination photography");
  viewer.innerHTML = `
    <button type="button" class="photo-viewer-close" aria-label="Close photo viewer">×</button>
    <div class="photo-viewer-frame"><img alt=""></div>
    <p class="sr-only" role="status"></p>
    <div class="photo-viewer-controls">
      <button type="button" data-photo-step="-1" aria-label="Previous photo">←</button>
      <button type="button" data-photo-step="1" aria-label="Next photo">→</button>
    </div>`;

  const canOpenViewer = typeof viewer.showModal === "function";
  const photo = viewer.querySelector("img");
  const status = viewer.querySelector('[role="status"]');
  const frame = viewer.querySelector(".photo-viewer-frame");
  const closeViewer = viewer.querySelector(".photo-viewer-close");
  let activePhotos = [];
  let photoIndex = 0;
  let touchOrigin;
  let pendingAnimation;

  function showPhoto(index, animate = true) {
    photoIndex = (index + activePhotos.length) % activePhotos.length;
    const item = activePhotos[photoIndex];
    photo.src = item.href;
    photo.alt = item.querySelector("img").alt;
    status.textContent = `Photo ${photoIndex + 1} of ${activePhotos.length}. ${photo.alt}`;
    pendingAnimation = photo.decode();
    if (!animate || calmMotion.matches) {
      pendingAnimation.catch(() => {});
      return;
    }
    const decoded = pendingAnimation;
    decoded.then(() => {
      if (pendingAnimation !== decoded || !viewer.open || calmMotion.matches) return;
      frame.animate([
        { opacity: .72, transform: "scale(.992)" },
        { opacity: 1, transform: "scale(1)" },
      ], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
    }).catch(() => {});
  }

  if (canOpenViewer) {
    document.body.append(viewer);
    closeViewer.addEventListener("click", () => viewer.close());
    viewer.addEventListener("click", (event) => {
      if (event.target !== viewer) return;
      const { left, right, top, bottom } = viewer.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) viewer.close();
    });
    for (const arrow of viewer.querySelectorAll("[data-photo-step]")) {
      arrow.addEventListener("click", () => showPhoto(photoIndex + Number(arrow.dataset.photoStep)));
    }
    viewer.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      showPhoto(photoIndex + (event.key === "ArrowLeft" ? -1 : 1));
    });
    frame.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "touch" && event.isPrimary) touchOrigin = [event.clientX, event.clientY];
    });
    frame.addEventListener("pointercancel", () => { touchOrigin = undefined; });
    frame.addEventListener("pointerup", (event) => {
      if (!touchOrigin || event.pointerType !== "touch" || !event.isPrimary) return;
      const dx = event.clientX - touchOrigin[0];
      const dy = event.clientY - touchOrigin[1];
      touchOrigin = undefined;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) showPhoto(photoIndex + (dx < 0 ? 1 : -1));
    });
  }

  for (const gallery of photoGalleries) {
    const rail = gallery.querySelector(".photo-rail-list");
    const items = [...rail.querySelectorAll("[data-photo]")];
    const controls = gallery.querySelector(".photo-rail-controls");
    const [previous, next] = controls.querySelectorAll("button");

    function syncRail() {
      const end = rail.scrollWidth - rail.clientWidth;
      controls.hidden = end <= 2;
      previous.disabled = rail.scrollLeft <= 2;
      next.disabled = rail.scrollLeft >= end - 2;
    }

    for (const button of [previous, next]) {
      button.addEventListener("click", () => {
        const first = items[0].getBoundingClientRect();
        const second = items[1].getBoundingClientRect();
        rail.scrollBy({ left: (second.left - first.left) * Number(button.dataset.railStep), behavior: calmMotion.matches ? "instant" : "smooth" });
      });
    }
    rail.addEventListener("scroll", syncRail, { passive: true });
    if (typeof ResizeObserver === "function") new ResizeObserver(syncRail).observe(rail);
    else addEventListener("resize", syncRail, { passive: true });
    syncRail();

    if (!canOpenViewer) continue;
    for (const [index, item] of items.entries()) {
      item.setAttribute("aria-haspopup", "dialog");
      item.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        activePhotos = items;
        showPhoto(index, false);
        viewer.showModal();
        closeViewer.focus();
      });
    }
  }
}

const journeyNavigation = document.querySelector(".journey-nav");
if (journeyNavigation) {
  const chapters = [...journeyNavigation.querySelectorAll("a")].map((link) => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  }));
  const stops = [...document.querySelectorAll(".tour-days > li")];
  const dayLinks = new Map([...document.querySelectorAll(".day-index a")].map((link) => [link.hash.slice(1), link]));
  let currentChapter;
  let currentStop;
  let scheduled = false;

  function syncItinerary() {
    const readingLine = Math.min(innerHeight * 0.32, 240);
    const chapter = chapters.findLast(({ section }) => section.getBoundingClientRect().top <= readingLine)?.link;
    const stop = stops.find((day) => {
      const bounds = day.getBoundingClientRect();
      return bounds.top <= readingLine && bounds.bottom > readingLine;
    });
    if (chapter !== currentChapter) {
      currentChapter?.removeAttribute("aria-current");
      chapter?.setAttribute("aria-current", "location");
      currentChapter = chapter;
    }
    if (stop !== currentStop) {
      currentStop?.removeAttribute("data-current-stop");
      stop?.setAttribute("data-current-stop", "");
      dayLinks.get(currentStop?.id)?.removeAttribute("aria-current");
      dayLinks.get(stop?.id)?.setAttribute("aria-current", "location");
      currentStop = stop;
    }
    scheduled = false;
  }

  function scheduleItinerary() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(syncItinerary);
  }

  addEventListener("scroll", scheduleItinerary, { passive: true });
  addEventListener("resize", scheduleItinerary, { passive: true });
  scheduleItinerary();
}

const routes = new Map([
  ["dwarka-somnath", ["Gujarat Temple Circuit", "Southern Travels"]],
  ["kutch", ["Kutch Rann Utsav & Dholavira", "Mount Rangers"]],
  ["rajasthan", ["Rajasthan Forts & Desert Circuit", "Travel Space Holidays"]],
  ["kerala", ["Kerala Hills & Backwaters", "Green Earth Trails"]],
  ["kashmir", ["Kashmir New Year Group Trip", "TravelCoffee"]],
  ["ladakh", ["Leh to Leh Ladakh Bike Expedition", "Ladakh Bikers"]],
  ["varanasi", ["Lucknow, Ayodhya & Varanasi", "Magic Tours of India"]],
  ["goa", ["North & South Goa Group Tour", "The Budget Yatra"]],
  ["singapore", ["Singapore & Sentosa from Kochi", "Alisha Tours & Travels"]],
  ["dubai", ["Dubai Creek, City & Desert", "Star Tours"]],
  ["thailand", ["Bangkok, Pattaya & Phuket", "SALA Private Journeys"]],
  ["bali", ["Bali in Depth: Ubud & South Bali", "Amani Journeys"]],
  ["himachal", ["Shimla, Kullu & Manali by Rail", "Mount Rangers"]],
  ["sikkim", ["Gangtok & Darjeeling Hill Circuit", "Travel Space Holidays"]],
  ["golden-triangle", ["Delhi, Agra & Jaipur Golden Triangle", "G Adventures"]],
  ["vietnam", ["Classic Vietnam: Hanoi to Ho Chi Minh City", "G Adventures"]],
  ["sri-lanka", ["Sri Lanka Express: Tea Hills to Galle", "G Adventures"]],
  ["japan", ["Japan Express: Osaka to Tokyo", "G Adventures"]],
]);
const query = new URLSearchParams(location.search);
const enquiry = document.querySelector("[data-enquiry]");
const departureForm = document.querySelector("[data-departure-form]");

function todayInIndia() {
  const indiaDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  });
  const dateParts = Object.fromEntries(indiaDate.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
}

if (departureForm) {
  const dates = departureForm.elements.namedItem("departure");
  const today = todayInIndia();
  for (const option of [...dates.options]) {
    const cutoff = option.dataset.enquireBy || option.value;
    if (cutoff && cutoff < today) option.remove();
  }
  if (dates.options.length === 1) {
    departureForm.hidden = true;
    const picker = departureForm.parentElement;
    picker.querySelector("h3").textContent = "No upcoming dates listed";
    picker.querySelector(".departures-empty").hidden = false;
  }
}

if (enquiry) {
  const fields = enquiry.elements;
  const destination = fields.namedItem("Destination");
  const topic = fields.namedItem("Topic");
  const [route] = routes.get(query.get("route")) || [];
  const [requestedTour, operator] = routes.get(query.get("topic")) || [];
  if (destination && route) destination.value = route;
  if (topic && requestedTour) topic.value = requestedTour;
  const preferredDeparture = fields.namedItem("Preferred departure");
  const publishedBy = fields.namedItem("Tour operator");
  const date = query.get("departure") ?? "";
  if (operator && preferredDeparture && publishedBy && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= todayInIndia()) {
    preferredDeparture.value = date;
    if (preferredDeparture.value) {
      publishedBy.value = operator;
      for (const field of [preferredDeparture, publishedBy]) {
        field.disabled = false;
        field.closest("label").hidden = false;
      }
    }
  }

  const draft = enquiry.querySelector(".draft");
  const status = enquiry.querySelector(".form-status");
  const requiredText = [...enquiry.querySelectorAll('input[required]:not([type]), input[type="text"][required], textarea[required]')];
  enquiry.addEventListener("input", (event) => {
    if (requiredText.includes(event.target)) event.target.setCustomValidity("");
    if (draft.hidden || event.target === draft) return;
    draft.hidden = true;
    draft.value = "";
    status.textContent = "Open a new email draft to include your changes.";
  });
  enquiry.addEventListener("submit", (event) => {
    event.preventDefault();
    for (const field of requiredText) field.setCustomValidity(field.value.trim() ? "" : "Fill in this field to continue.");
    if (!enquiry.reportValidity()) return;
    const values = [...new FormData(enquiry)]
      .filter(([, value]) => value.trim())
      .map(([label, value]) => label + ": " + value.trim());
    const body = ["Hello Mahaan Tours,", "", ...values].join("\r\n");
    draft.value = body;
    draft.hidden = false;
    status.textContent = "Your draft is ready. If your email app didn’t open, copy it below and email info@mahaantours.com.";
    const subject = encodeURIComponent(enquiry.dataset.enquiry + (topic?.value ? " — " + topic.value : ""));
    location.href = "mailto:info@mahaantours.com?subject=" + subject + "&body=" + encodeURIComponent(body);
  });
  enquiry.querySelector('button[type="submit"]').disabled = false;
}
