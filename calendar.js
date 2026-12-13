/* Music Club at UCLA — month calendar, read from the Google Calendar API */

/* The club's Google Calendar. */
const GOOGLE_CALENDAR_ID =
  "4fa1cdfc95d7feb9c3016033fec14e8fbeb4ec8844f94a7bf2f35c4afabc73ca@group.calendar.google.com";

/* The key is not in this file. Copy config.example.js to config.js and paste
   your key there. Git ignores config.js, so the key stays out of the repo. On
   the live site the key is still visible in the page, so restrict it to your
   website addresses and to the Calendar API. The calendar must be public. */
const GOOGLE_API_KEY =
  (window.CLUB_CONFIG && window.CLUB_CONFIG.GOOGLE_API_KEY) || "";

const CLUB_TIME_ZONE = "America/Los_Angeles";
const YEARS_BACK = 2;
const YEARS_AHEAD = 2;

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const CLUB_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: CLUB_TIME_ZONE, hour12: false,
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit"
});

let events = [];
let view = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selected = startOfDay(new Date());

const els = {};

document.addEventListener("DOMContentLoaded", () => {
  els.title = document.getElementById("cal-title");
  els.grid = document.getElementById("cal-grid");
  els.detail = document.getElementById("cal-detail");
  els.upcoming = document.getElementById("upcoming-list");
  els.status = document.getElementById("cal-status");

  document.getElementById("cal-prev").addEventListener("click", () => changeMonth(-1));
  document.getElementById("cal-next").addEventListener("click", () => changeMonth(1));
  document.getElementById("cal-today").addEventListener("click", goToday);

  loadEvents();
});

/* ---------- Dates ---------- */

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function dayKey(date) {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

function formatTime(date) {
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function formatDay(date) {
  return date.toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric", year: "numeric"
  });
}

/* Club times are shown in Los Angeles time, not the visitor's time zone. */
function toClubClock(instant) {
  const parts = CLUB_FORMATTER.formatToParts(instant);

  const p = {};
  for (const part of parts) p[part.type] = part.value;

  return new Date(
    Number(p.year), Number(p.month) - 1, Number(p.day),
    Number(p.hour) % 24, Number(p.minute), Number(p.second)
  );
}

/* A date such as 2026-11-20, treated as a day in the club's own time zone. */
function dateFromYmd(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/* ---------- Reading the calendar ---------- */

/* Turn one API event into the shape this page draws. */
function eventFromApi(item) {
  if (!item || item.status === "cancelled") return null;
  if (!item.start || (!item.start.dateTime && !item.start.date)) return null;

  const allDay = !item.start.dateTime;
  const start = allDay
    ? dateFromYmd(item.start.date)
    : toClubClock(new Date(item.start.dateTime));

  let end = start;
  if (allDay) {
    /* The API gives the day after the last day, so end at the last moment of
       the last day. This keeps the event on its own days and no later day. */
    end = item.end && item.end.date
      ? new Date(dateFromYmd(item.end.date).getTime() - 1)
      : new Date(start.getTime() + 86399999);
  } else if (item.end && item.end.dateTime) {
    end = toClubClock(new Date(item.end.dateTime));
  }

  return {
    summary: item.summary || "Event",
    description: item.description || "",
    location: item.location || "",
    start,
    end,
    allDay
  };
}

function fetchGoogleEvents() {
  if (!GOOGLE_API_KEY) {
    return Promise.reject(new Error("no key"));
  }

  const from = new Date();
  from.setFullYear(from.getFullYear() - YEARS_BACK);
  const to = new Date();
  to.setFullYear(to.getFullYear() + YEARS_AHEAD);

  const params = new URLSearchParams({
    key: GOOGLE_API_KEY,
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "2500",
    timeMin: from.toISOString(),
    timeMax: to.toISOString()
  });

  const url = "https://www.googleapis.com/calendar/v3/calendars/" +
    encodeURIComponent(GOOGLE_CALENDAR_ID) + "/events?" + params.toString();

  return fetch(url, { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then((data) => (data.items || []).map(eventFromApi).filter(Boolean));
}

/* ---------- Loading ---------- */

function showStatus(message) {
  if (!els.status) return;
  els.status.innerHTML = message;
  els.status.hidden = false;
  els.status.className = "cal-status cal-status-error";
}

function loadEvents() {
  if (!els.status) return;
  els.status.textContent = "Loading events…";
  els.status.hidden = false;

  fetchGoogleEvents()
    .then((list) => {
      events = list;
      els.status.hidden = true;
      render();
    })
    .catch((error) => {
      if (error.message === "no key") {
        showStatus(
          "This calendar needs a Google Calendar API key. Copy " +
          "<code>config.example.js</code> to <code>config.js</code> and add " +
          "your key to show events."
        );
      } else {
        showStatus(
          "Could not load the calendar (" + escapeHTML(error.message) + "). " +
          "Check that the API key allows this site address, and that the club " +
          "calendar is set to public."
        );
      }
      render();
    });
}

/* ---------- Questions about the data ---------- */

function eventsBetween(from, to) {
  return events
    .filter((event) => event.start <= to && event.end > from)
    .sort((a, b) => a.start - b.start);
}

function eventsOnDay(day) {
  const from = startOfDay(day);
  /* Use the next midnight, so clock changes do not cut hour off the day. */
  const to = new Date(startOfDay(addDays(from, 1)).getTime() - 1);
  return eventsBetween(from, to);
}

/* ---------- Drawing ---------- */

function changeMonth(step) {
  view = new Date(view.getFullYear(), view.getMonth() + step, 1);
  selected = new Date(view.getFullYear(), view.getMonth(), 1);
  render();
}

function goToday() {
  const today = startOfDay(new Date());
  view = new Date(today.getFullYear(), today.getMonth(), 1);
  selected = today;
  render();
}

function render() {
  renderMonth();
  renderDetail();
  renderUpcoming();
}

function renderMonth() {
  if (!els.grid || !els.title) return;

  els.title.textContent = `${MONTH_NAMES[view.getMonth()]} ${view.getFullYear()}`;

  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const gridStart = addDays(first, -first.getDay());
  const today = startOfDay(new Date());

  const rows = [];
  for (let week = 0; week < 6; week++) {
    const cells = [];
    for (let day = 0; day < 7; day++) {
      const date = addDays(gridStart, week * 7 + day);
      const key = dayKey(date);
      const dayEvents = eventsOnDay(date);
      const classes = ["cal-day"];
      if (date.getMonth() !== view.getMonth()) classes.push("is-outside");
      if (date.getTime() === today.getTime()) classes.push("is-today");
      if (date.getTime() === selected.getTime()) classes.push("is-selected");

      const label = `${formatDay(date)}, ${dayEvents.length} event${dayEvents.length === 1 ? "" : "s"}`;

      const chips = dayEvents.slice(0, 3).map((event) => {
        const time = event.allDay ? "All day" : formatTime(event.start);
        return `<span class="chip"><span class="chip-time">${time}</span><span class="chip-title">${escapeHTML(event.summary)}</span></span>`;
      }).join("");

      const more = dayEvents.length > 3
        ? `<span class="chip-more">+${dayEvents.length - 3} more</span>`
        : "";

      cells.push(
        `<td class="${classes.join(" ")}">` +
          `<button type="button" class="cal-day-btn" data-date="${key}" aria-label="${escapeHTML(label)}">` +
            `<span class="cal-day-num">${date.getDate()}</span>` +
            `<span class="cal-chips">${chips}${more}</span>` +
          `</button>` +
        `</td>`
      );
    }
    rows.push(`<tr>${cells.join("")}</tr>`);
  }

  els.grid.innerHTML = rows.join("");

  els.grid.querySelectorAll(".cal-day-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const [y, m, d] = button.dataset.date.split("-").map(Number);
      selected = new Date(y, m - 1, d);
      render();
    });
  });
}

function renderDetail() {
  if (!els.detail) return;

  const dayEvents = eventsOnDay(selected);
  const heading = `<h3>${escapeHTML(formatDay(selected))}</h3>`;

  if (!dayEvents.length) {
    els.detail.innerHTML = heading + `<p class="cal-empty">No events on this day.</p>`;
    return;
  }

  const items = dayEvents.map((event) => {
    const time = event.allDay
      ? "All day"
      : `${formatTime(event.start)} – ${formatTime(event.end)}`;
    const place = event.location
      ? `<p class="cal-place">${escapeHTML(event.location)}</p>`
      : "";
    const note = event.description
      ? `<p class="cal-note">${escapeHTML(event.description)}</p>`
      : "";
    return `<li class="cal-event">
        <p class="cal-event-time">${time}</p>
        <p class="cal-event-title">${escapeHTML(event.summary)}</p>
        ${place}${note}
      </li>`;
  }).join("");

  els.detail.innerHTML = heading + `<ul class="cal-event-list">${items}</ul>`;
}

function renderUpcoming() {
  if (!els.upcoming) return;

  const from = startOfDay(new Date());
  const to = addDays(from, 365);
  const upcoming = eventsBetween(from, to).slice(0, 6);

  if (!upcoming.length) {
    els.upcoming.innerHTML =
      `<li class="cal-empty">No events in the next year.</li>`;
    return;
  }

  els.upcoming.innerHTML = upcoming.map((event) => {
    const time = event.allDay ? "All day" : formatTime(event.start);
    const place = event.location
      ? `<span class="cal-up-place">${escapeHTML(event.location)}</span>`
      : "";
    return `<li class="cal-up-item">
        <span class="cal-up-date">${event.start.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
        <span class="cal-up-main">
          <span class="cal-up-title">${escapeHTML(event.summary)}</span>
          <span class="cal-up-time">${time}</span>
          ${place}
        </span>
      </li>`;
  }).join("");
}

function escapeHTML(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
