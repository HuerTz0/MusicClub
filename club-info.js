/* Club details. Change the values in this file and every page updates.
   The pages also hold the same words, so they still read well without scripts.
   Whatever you change here, refresh the page to see it. */

const CLUB_INFO = {
  meeting: {
    day: "Thursday",
    days: "Thursdays",
    start: "7pm",
    end: "9pm",
    room: "Ackerman Student Union, Room 3508"
  },
  bandNight: {
    date: "Friday, November 20, 2026",
    start: "6:00pm",
    end: "11:30pm",
    room: "Kerckhoff Grand Salon"
  }
};

/* The words each marked part of a page shows, built from the values above. */
function clubInfoValues(info) {
  const meeting = info.meeting;
  const band = info.bandNight;
  const hours = (start, end) => start + "\u2013" + end;

  return {
    "meeting-day": meeting.day,
    "meeting-days": meeting.days,
    "meeting-start": meeting.start,
    "meeting-end": meeting.end,
    "meeting-hours": hours(meeting.start, meeting.end),
    "meeting-when": meeting.days + ", " + hours(meeting.start, meeting.end),
    "meeting-place": meeting.room,
    "bandnight-date": band.date,
    "bandnight-hours": hours(band.start, band.end),
    "bandnight-place": band.room
  };
}

/* Put those words into every element marked data-club="...". */
function applyClubInfo(info) {
  const values = clubInfoValues(info);

  document.querySelectorAll("[data-club]").forEach((element) => {
    const value = values[element.dataset.club];
    if (value) element.textContent = value;
  });
}

applyClubInfo(CLUB_INFO);
