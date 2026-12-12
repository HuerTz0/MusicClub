/* Music Club at UCLA — month calendar that reads events.ics */

/* The club's Google Calendar. The page reads it through the Google Calendar
   API, which allows reads from a browser. That needs a key. Until one is set,
   or if a request fails, the page uses events.ics, which a scheduled GitHub
   job keeps in step with the same calendar. */
const GOOGLE_CALENDAR_ID =
  "4fa1cdfc95d7feb9c3016033fec14e8fbeb4ec8844f94a7bf2f35c4afabc73ca@group.calendar.google.com";

/* Paste the API key from Google Cloud here. The key is public once the site is
   live, so restrict it to your website addresses and to the Calendar API. The
   calendar must also be public, or the key cannot read it. */
const GOOGLE_API_KEY = "";

const SAVED_ICS_URL = "events.ics";
const CLUB_TIME_ZONE = "America/Los_Angeles";

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
const DAY_CODES = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

let events = [];
let view = new Date();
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

/* ---------- Reading the .ics file ---------- */

function unescapeText(value) {
  return value
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

/* Club times are shown in Los Angeles time, not the visitor's time zone. */
function toClubClock(instant) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CLUB_TIME_ZONE, hour12: false,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  }).formatToParts(instant);

  const p = {};
  for (const part of parts) p[part.type] = part.value;

  return new Date(
    Number(p.year), Number(p.month) - 1, Number(p.day),
    Number(p.hour) % 24, Number(p.minute), Number(p.second)
  );
}

function parseDateValue(value) {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value.trim());
  if (!match) return null;
  const [, y, mo, d, h, mi, s, utc] = match;
  const year = Number(y);
  const month = Number(mo) - 1;
  const day = Number(d);

  if (h === undefined) {
    return { date: new Date(year, month, day), allDay: true };
  }

  const date = utc
    ? toClubClock(new Date(Date.UTC(year, month, day, Number(h), Number(mi), Number(s || 0))))
    : new Date(year, month, day, Number(h), Number(mi), Number(s || 0));

  return { date, allDay: false };
}

function parseRule(value) {
  const parts = {};
  for (const chunk of value.split(";")) {
    const eq = chunk.indexOf("=");
    if (eq > 0) parts[chunk.slice(0, eq).toUpperCase()] = chunk.slice(eq + 1);
  }

  let byday = null;
  if (parts.BYDAY) {
    byday = parts.BYDAY.split(",")
      .map((code) => DAY_CODES[code.trim().slice(-2).toUpperCase()])
      .filter((n) => n !== undefined);
  }

  const until = parts.UNTIL ? parseDateValue(parts.UNTIL) : null;

  return {
    freq: (parts.FREQ || "").toUpperCase(),
    interval: parts.INTERVAL ? Math.max(1, Number(parts.INTERVAL)) : 1,
    count: parts.COUNT ? Number(parts.COUNT) : null,
    until: until ? (until.allDay ? addDays(until.date, 1) : until.date) : null,
    byday
  };
}

function parseICS(text) {
  const lines = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const result = [];
  let current = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current && current.DTSTART && current.SUMMARY) {
        const start = parseDateValue(current.DTSTART.value);
        const end = current.DTEND ? parseDateValue(current.DTEND.value) : start;
        if (start) {
          result.push({
            summary: unescapeText(current.SUMMARY.value),
            description: current.DESCRIPTION ? unescapeText(current.DESCRIPTION.value) : "",
            location: current.LOCATION ? unescapeText(current.LOCATION.value) : "",
            start: start.date,
            end: end ? end.date : start.date,
            allDay: start.allDay,
            rule: current.RRULE ? parseRule(current.RRULE.value) : null
          });
        }
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const name = line.slice(0, colon).split(";")[0].toUpperCase();
    current[name] = { value: line.slice(colon + 1) };
  }

  return result;
}

/* ---------- Repeat rules ---------- */

function matchesRule(day, start, rule) {
  const diffDays = Math.round((day - startOfDay(start)) / 86400000);
  if (diffDays < 0) return false;

  switch (rule.freq) {
    case "DAILY":
      return diffDays % rule.interval === 0;

    case "WEEKLY": {
      const weeks = Math.floor(diffDays / 7);
      if (weeks % rule.interval !== 0) return false;
      const allowed = rule.byday && rule.byday.length ? rule.byday : [start.getDay()];
      return allowed.includes(day.getDay());
    }

    case "MONTHLY": {
      if (day.getDate() !== start.getDate()) return false;
      const months = (day.getFullYear() - start.getFullYear()) * 12 + (day.getMonth() - start.getMonth());
      return months % rule.interval === 0;
    }

    default:
      return diffDays === 0;
  }
}

function expand(event, from, to) {
  const duration = Math.max(0, event.end - event.start);

  if (!event.rule) {
    return event.start <= to && event.end >= from ? [event] : [];
  }

  const found = [];
  let cursor = startOfDay(event.start);
  const last = startOfDay(to);
  let count = 0;
  let guard = 0;

  while (cursor <= last && guard++ < 5000) {
    if (event.rule.until && cursor > event.rule.until) break;

    if (matchesRule(cursor, event.start, event.rule)) {
      count++;
      if (event.rule.count && count > event.rule.count) break;

      const start = new Date(cursor);
      start.setHours(event.start.getHours(), event.start.getMinutes(), 0, 0);
      const end = new Date(start.getTime() + duration);

      if (start <= to && end >= from) {
        found.push({ ...event, start, end, allDay: event.allDay });
      }
    }
    cursor = addDays(cursor, 1);
  }

  return found;
}

function eventsBetween(from, to) {
  const result = [];
  for (const event of events) {
    result.push(...expand(event, from, to));
  }
  return result.sort((a, b) => a.start - b.start);
}

function eventsOnDay(day) {
  const from = startOfDay(day);
  const to = new Date(from.getTime() + 86399999);
  return eventsBetween(from, to);
}

/* ---------- Loading ---------- */

function fetchCalendar(url) {
  return fetch(url, { cache: "no-store" }).then((response) => {
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.text();
  });
}

/* A date such as 2026-11-20, treated as a day in the club's own time zone. */
function dateFromYmd(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/* Turn one Google Calendar API event into the shape this page draws. */
function eventFromApi(item) {
  if (!item || !item.start || (!item.start.dateTime && !item.start.date)) return null;

  const allDay = !item.start.dateTime;
  const start = allDay
    ? dateFromYmd(item.start.date)
    : toClubClock(new Date(item.start.dateTime));

  const rawEnd = item.end && (item.end.dateTime || item.end.date);
  let end;
  if (!rawEnd) {
    end = start;
  } else if (allDay) {
    /* The API gives the day after the last day, so step back one day. */
    end = new Date(dateFromYmd(item.end.date).getTime() - 86400000);
  } else {
    end = toClubClock(new Date(item.end.dateTime));
  }

  return {
    summary: item.summary || "Event",
    description: item.description || "",
    location: item.location || "",
    start,
    end,
    allDay,
    rule: null
  };
}

/* Live events from the club's Google Calendar, two years either side of today. */
function fetchGoogleEvents() {
  if (!GOOGLE_API_KEY) {
    return Promise.reject(new Error("No Google Calendar API key set."));
  }

  const from = new Date();
  from.setFullYear(from.getFullYear() - 2);
  const to = new Date();
  to.setFullYear(to.getFullYear() + 2);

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

/* Try the live calendar first, then the saved copy. */
function loadFromBestSource() {
  return fetchGoogleEvents().catch(() =>
    fetchCalendar(SAVED_ICS_URL).then(parseICS)
  );
}

function loadEvents() {
  if (!els.status) return;
  els.status.textContent = "Loading events…";
  els.status.hidden = false;

  loadFromBestSource()
    .then((list) => {
      events = list;
      els.status.hidden = true;
      render();
    })
    .catch((error) => {
      els.status.hidden = false;
      els.status.className = "cal-status cal-status-error";
      els.status.innerHTML =
        "Could not load the calendar (" + error.message + "). " +
        "If you run this site, check the Google Calendar API key in " +
        "<code>calendar.js</code>, or serve the folder with " +
        "<code>python3 -m http.server</code> so <code>events.ics</code> can load.";
      render();
    });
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
      `<li class="cal-empty">No events in the next year yet. New events go in <code>events.ics</code>.</li>`;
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
