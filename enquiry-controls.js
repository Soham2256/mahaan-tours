const cityChoices = [
  "Ahmedabad, India", "Agra, India", "Alappuzha, India", "Amritsar, India", "Bagdogra, India",
  "Bengaluru, India", "Bhuj, India", "Chandigarh, India", "Chennai, India",
  "Darjeeling, India", "Delhi, India", "Dwarka, India", "Gandhinagar, India", "Gangtok, India", "Goa, India", "Hyderabad, India",
  "Jaipur, India", "Jaisalmer, India", "Jodhpur, India", "Kochi, India",
  "Kolkata, India", "Leh, India", "Lucknow, India", "Manali, India",
  "Mumbai, India", "Munnar, India", "New Jalpaiguri, India", "Pune, India", "Rajkot, India",
  "Rishikesh, India", "Shimla, India", "Somnath, India", "Srinagar, India",
  "Surat, India", "Udaipur, India", "Vadodara, India", "Varanasi, India",
  "Bangkok, Thailand", "Colombo, Sri Lanka", "Denpasar, Bali", "Doha, Qatar",
  "Dubai, UAE", "Galle, Sri Lanka", "Hanoi, Vietnam", "Ho Chi Minh City, Vietnam", "Hoi An, Vietnam", "Hong Kong", "Istanbul, Türkiye",
  "Kathmandu, Nepal", "Kuala Lumpur, Malaysia", "London, United Kingdom",
  "Kandy, Sri Lanka", "Kyoto, Japan", "Malé, Maldives", "Negombo, Sri Lanka", "Osaka, Japan", "Paris, France", "Phuket, Thailand", "Rome, Italy",
  "Singapore", "Tokyo, Japan", "Ubud, Bali",
];
const destinationRegions = [
  "Bali, Indonesia", "Gujarat, India", "Himachal Pradesh, India", "Kashmir, India",
  "Kerala, India", "Kutch, India", "Ladakh, India", "Rajasthan, India",
  "Japan", "Sikkim, India", "Sri Lanka", "Thailand", "Vietnam",
];

for (const type of ["cities", "destinations"]) {
  const fields = document.querySelectorAll(`[data-destination-list="${type}"]`);
  if (!fields.length) continue;
  const list = document.createElement("datalist");
  list.id = "enquiry-" + type;
  const choices = type === "cities" ? cityChoices : cityChoices.concat(destinationRegions);
  list.append(...choices.slice().sort().map((choice) => new Option(choice, choice)));
  document.body.append(list);
  for (const field of fields) field.setAttribute("list", list.id);
}

for (const count of document.querySelectorAll("[data-count-max]")) {
  const options = Array.from({ length: Number(count.dataset.countMax) }, (_, i) => {
    const value = String(i + 1);
    return new Option(value, value);
  });
  count.append(...options);
}

const calendarFields = [...document.querySelectorAll("[data-calendar]")];
if (calendarFields.length) setUpCalendar(calendarFields);

function setUpCalendar(fields) {
  const dateFormatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  const monthFormatter = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });
  const today = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  const currentMonth = `${today.getFullYear()}-${pad(today.getMonth() + 1)}`;
  const currentDate = currentMonth + "-" + pad(today.getDate());
  const checkIn = fields.find((input) => input.name === "Check-in");
  const checkOut = fields.find((input) => input.name === "Check-out");
  const calendarEntries = new Map();
  const dialog = document.createElement("dialog");
  dialog.className = "enquiry-calendar";
  dialog.setAttribute("aria-labelledby", "calendar-heading");
  dialog.innerHTML = `
    <div class="calendar-top">
      <h2 id="calendar-heading">Choose a date</h2>
      <button type="button" data-calendar-close>Close</button>
    </div>
    <div class="calendar-navigation">
      <button type="button" data-previous-month aria-label="Previous month">‹</button>
      <select aria-label="Month" data-calendar-month></select>
      <select aria-label="Year" data-calendar-year></select>
      <button type="button" data-next-month aria-label="Next month">›</button>
    </div>
    <div class="calendar-week" aria-hidden="true">
      <span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span>
    </div>
    <div class="calendar-choices"></div>
    <button type="button" class="calendar-clear">Clear selection</button>`;

  for (const input of fields) input.min = input.getAttribute("type") === "month" ? currentMonth : currentDate;
  if (checkIn && checkOut) {
    checkIn.addEventListener("input", updateCheckOut);
    updateCheckOut();
  }
  if (typeof dialog.showModal !== "function") {
    // Keep the browser's own picker on browsers without native dialogs.
    for (const input of fields) {
      input.addEventListener("keydown", (event) => {
        if (event.key !== "Tab" && event.key !== "Escape") event.preventDefault();
        if (event.key === "Enter" || event.key === " ") input.showPicker?.();
      });
      input.addEventListener("paste", (event) => event.preventDefault());
    }
    return;
  }

  document.body.append(dialog);
  const heading = dialog.querySelector("h2");
  const choices = dialog.querySelector(".calendar-choices");
  const weekdayLabels = dialog.querySelector(".calendar-week");
  const closeButton = dialog.querySelector("[data-calendar-close]");
  const monthSelect = dialog.querySelector("[data-calendar-month]");
  const yearSelect = dialog.querySelector("[data-calendar-year]");
  const previous = dialog.querySelector("[data-previous-month]");
  const next = dialog.querySelector("[data-next-month]");
  const clear = dialog.querySelector(".calendar-clear");
  const monthNames = Array.from({ length: 12 }, (_, i) => monthFormatter.format(new Date(Date.UTC(2026, i, 1))));
  monthSelect.append(...monthNames.map((name, index) => new Option(name, String(index + 1))));

  let field;
  let viewYear;
  let viewMonth;
  let monthOnly;

  function updateCheckOut() {
    const earliest = new Date(`${checkIn.value || currentDate}T00:00:00Z`);
    if (checkIn.value) earliest.setUTCDate(earliest.getUTCDate() + 1);
    checkOut.min = earliest.toISOString().slice(0, 10);
    if (!checkOut.value || checkOut.value >= checkOut.min) return;

    checkOut.value = "";
    checkOut.dispatchEvent(new Event("input", { bubbles: true }));
    const entry = calendarEntries.get(checkOut);
    if (entry) showCalendarError(entry, "Check-in changed. Choose a new check-out date.");
  }

  function renderChoices() {
    const prefix = viewYear + "-" + pad(viewMonth);
    const firstMonth = field.input.min.slice(0, 7);
    const firstYear = Number(firstMonth.slice(0, 4));
    const firstMonthNumber = Number(firstMonth.slice(5, 7));
    const lastListedYear = Math.max(today.getFullYear() + 5, viewYear + 1);
    yearSelect.replaceChildren(...Array.from({ length: lastListedYear - firstYear + 1 }, (_, i) => {
      const year = String(firstYear + i);
      return new Option(year, year);
    }));
    yearSelect.value = String(viewYear);
    monthSelect.value = String(viewMonth);
    for (const option of monthSelect.options) {
      option.disabled = viewYear === firstYear && Number(option.value) < firstMonthNumber;
    }
    previous.disabled = prefix <= firstMonth;

    const buttons = [];
    const firstDay = new Date(Date.UTC(viewYear, viewMonth - 1, 1));
    const blankDays = monthOnly ? 0 : (firstDay.getUTCDay() + 6) % 7;
    for (let i = 0; i < blankDays; i++) buttons.push(document.createElement("span"));
    const count = monthOnly ? 12 : new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
    for (let i = 1; i <= count; i++) {
      const value = monthOnly ? viewYear + "-" + pad(i) : prefix + "-" + pad(i);
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = monthOnly ? monthNames[i - 1].slice(0, 3) : String(i);
      button.dataset.value = value;
      button.setAttribute("aria-label", monthOnly ? monthNames[i - 1] + " " + viewYear : dateFormatter.format(new Date(value)));
      button.setAttribute("aria-pressed", String(value === field.input.value));
      button.disabled = value < field.input.min;
      button.tabIndex = -1;
      buttons.push(button);
    }
    choices.replaceChildren(...buttons);
    const initial = choices.querySelector('[aria-pressed="true"]:enabled') || choices.querySelector("button:enabled");
    if (initial) initial.tabIndex = 0;
  }

  function moveMonth(offset) {
    const month = new Date(Date.UTC(viewYear, viewMonth - 1 + offset, 1));
    viewYear = month.getUTCFullYear();
    viewMonth = month.getUTCMonth() + 1;
    renderChoices();
    if (offset < 0 && previous.disabled) monthSelect.focus();
  }

  function updateButton(entry) {
    const { input, trigger, label } = entry;
    const isMonth = input.getAttribute("type") === "month";
    let value = input.value;
    if (value) {
      value = isMonth
        ? monthNames[Number(value.slice(5, 7)) - 1] + " " + value.slice(0, 4)
        : dateFormatter.format(new Date(value));
    }
    const caption = value || (isMonth ? "Choose a month" : "Choose a date");
    trigger.textContent = caption;
    trigger.setAttribute("aria-label", label + " · " + caption);
  }

  function showCalendarError(entry, message) {
    entry.error.textContent = message;
    entry.error.hidden = false;
    entry.trigger.setAttribute("aria-invalid", "true");
  }

  function focusChoice(button) {
    if (!button) return;
    const previousChoice = choices.querySelector('[tabindex="0"]');
    if (previousChoice) previousChoice.tabIndex = -1;
    button.tabIndex = 0;
    button.focus();
  }

  function selectValue(value) {
    field.input.value = value;
    field.input.dispatchEvent(new Event("input", { bubbles: true }));
    dialog.close();
  }

  for (const input of fields) {
    const label = input.labels[0];
    const trigger = document.createElement("button");
    const error = document.createElement("p");
    const entry = { input, trigger, label: label.textContent, error };
    calendarEntries.set(input, entry);
    trigger.id = input.id + "-picker";
    trigger.type = "button";
    trigger.className = "calendar-trigger";
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("data-calendar-trigger", "");
    error.id = input.id + "-error";
    error.className = "calendar-error";
    error.setAttribute("role", "alert");
    error.hidden = true;
    trigger.setAttribute("aria-describedby", error.id);
    input.after(trigger, error);
    label.htmlFor = trigger.id;
    input.hidden = true;
    updateButton(entry);

    input.addEventListener("input", () => {
      updateButton(entry);
      error.hidden = true;
      trigger.removeAttribute("aria-invalid");
    });
    input.addEventListener("invalid", (event) => {
      event.preventDefault();
      showCalendarError(entry, input.validity.valueMissing ? "Choose a date to continue." : input.validationMessage);
      if (!document.activeElement?.hasAttribute("data-calendar-trigger")) trigger.focus();
    });
    trigger.addEventListener("click", () => {
      field = entry;
      monthOnly = input.getAttribute("type") === "month";
      const date = input.value && input.value >= input.min ? input.value : input.min;
      viewYear = Number(date.slice(0, 4));
      viewMonth = Number(date.slice(5, 7));
      heading.textContent = entry.label;
      monthSelect.hidden = previous.hidden = next.hidden = weekdayLabels.hidden = monthOnly;
      choices.classList.toggle("calendar-months", monthOnly);
      clear.hidden = input.required || !input.value;
      renderChoices();
      dialog.showModal();
      choices.querySelector('[tabindex="0"]')?.focus();
    });
  }

  previous.addEventListener("click", () => moveMonth(-1));
  next.addEventListener("click", () => moveMonth(1));
  monthSelect.addEventListener("change", () => {
    viewMonth = Number(monthSelect.value);
    renderChoices();
  });
  yearSelect.addEventListener("change", () => {
    viewYear = Number(yearSelect.value);
    viewMonth = Math.max(viewMonth, viewYear === Number(field.input.min.slice(0, 4)) ? Number(field.input.min.slice(5, 7)) : 1);
    renderChoices();
  });
  choices.addEventListener("click", (event) => {
    const selection = event.target.closest("button[data-value]:enabled");
    if (selection) selectValue(selection.dataset.value);
  });
  choices.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: monthOnly ? -3 : -7, ArrowDown: monthOnly ? 3 : 7 }[event.key];
    const value = event.target.dataset.value;
    if (!step || !value) return;
    event.preventDefault();
    const date = new Date(`${value}${monthOnly ? "-01" : ""}T00:00:00Z`);
    if (monthOnly) date.setUTCMonth(date.getUTCMonth() + step);
    else date.setUTCDate(date.getUTCDate() + step);
    const nextValue = date.toISOString().slice(0, monthOnly ? 7 : 10);
    if (nextValue < field.input.min) return;

    const nextYear = date.getUTCFullYear();
    const nextMonth = date.getUTCMonth() + 1;
    if (nextYear !== viewYear || (!monthOnly && nextMonth !== viewMonth)) {
      viewYear = nextYear;
      viewMonth = nextMonth;
      renderChoices();
    }
    focusChoice(choices.querySelector(`[data-value="${nextValue}"]`));
  });
  clear.addEventListener("click", () => selectValue(""));
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => field.trigger.focus());
}
