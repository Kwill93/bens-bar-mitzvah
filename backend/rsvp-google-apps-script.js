/**
 * Bar Mitzvah RSVP collector — Google Apps Script
 * ------------------------------------------------
 * Paste this whole file into Extensions → Apps Script of the RSVP Google
 * Sheet, run `setup` once, then deploy it as a Web app (Execute as: Me,
 * Who has access: Anyone). Copy the Web app URL into `rsvpEndpoint` in
 * config.js. Full steps in README.md.
 *
 * Updating an existing deployment: paste the new code, Save, run `setup`,
 * then Deploy → Manage deployments → ✏️ → Version: New version → Deploy.
 * The Web app URL stays the same.
 *
 * Tabs:
 *   RSVPs   — one row per household (re-submitting with the same email
 *             replaces their earlier row, so the sheet is always current)
 *   Guests  — one row per person: name, age group, which events, dietary
 *             needs, allergies (hand this tab to the caterers)
 *   Summary — live head-counts and dietary totals, split by event
 */

// Optional: get an email each time an RSVP arrives. Leave "" to disable.
const NOTIFY_EMAIL = "aviva.marer@gmail.com";

// The site asks one yes/no question per event. ids match config.js.
const EVENTS = [
  { id: "service", label: "Service & luncheon" },
  { id: "party", label: "Party" },
];

// New columns are only ever added at the END, so rows already in the
// sheet stay lined up after an update.
const RSVP_HEADERS = [
  "Submitted", "Party name", "Email", "Phone", "Attending", "Events",
  "Total guests", "Adults", "Teens", "Children", "Hotel", "Song request",
  "Guest names", "Dietary needs", "Allergies", "Message",
  // Q–T: two-question RSVP
  "Service & luncheon", "Party", "Service & luncheon guests", "Party guests",
];
const GUEST_HEADERS = [
  "Submitted", "Party email", "Party name", "Guest name", "Age group", "Dietary needs", "Allergies", "Events",
  // I–J: which events this guest is coming to
  "Service & luncheon", "Party",
];
const DIETARY = ["Vegetarian", "Vegan", "Gluten-free", "Dairy-free", "Kosher meal", "Nut allergy", "Shellfish allergy"];

// Column letters used by the Summary formulas.
const RSVP_ANSWER_COL = { service: "Q", party: "R" };
const RSVP_GUESTS_COL = { service: "S", party: "T" };
const GUEST_EVENT_COL = { service: "I", party: "J" };

function setup() {
  const ss = SpreadsheetApp.getActive();
  const rsvps = sheet_(ss, "RSVPs", RSVP_HEADERS);
  const guests = sheet_(ss, "Guests", GUEST_HEADERS);
  const sum = ss.getSheetByName("Summary") || ss.insertSheet("Summary", 0);
  sum.clear();

  const per = f => EVENTS.map(ev => f(ev.id));
  const rows = [
    ["Head-count", ...EVENTS.map(ev => ev.label)],
    ["Households coming", ...per(id => `=COUNTIF(RSVPs!${RSVP_ANSWER_COL[id]}2:${RSVP_ANSWER_COL[id]},"Yes")`)],
    ["Households not coming", ...per(id => `=COUNTIF(RSVPs!${RSVP_ANSWER_COL[id]}2:${RSVP_ANSWER_COL[id]},"No")`)],
    ["Guests coming", ...per(id => `=SUM(RSVPs!${RSVP_GUESTS_COL[id]}2:${RSVP_GUESTS_COL[id]})`)],
    ["  Adults", ...per(id => `=COUNTIFS(Guests!${GUEST_EVENT_COL[id]}2:${GUEST_EVENT_COL[id]},"Yes",Guests!E2:E,"Adult")`)],
    ["  Teens", ...per(id => `=COUNTIFS(Guests!${GUEST_EVENT_COL[id]}2:${GUEST_EVENT_COL[id]},"Yes",Guests!E2:E,"Teen*")`)],
    ["  Children", ...per(id => `=COUNTIFS(Guests!${GUEST_EVENT_COL[id]}2:${GUEST_EVENT_COL[id]},"Yes",Guests!E2:E,"Child*")`)],
    ["", "", ""],
    ["Dietary needs", ...EVENTS.map(ev => ev.label)],
  ];
  DIETARY.forEach(d => rows.push(["  " + d, ...per(id =>
    `=COUNTIFS(Guests!${GUEST_EVENT_COL[id]}2:${GUEST_EVENT_COL[id]},"Yes",Guests!F2:F,"*${d}*")`)]));
  rows.push(["  Guests with allergy notes", ...per(id =>
    `=COUNTIFS(Guests!${GUEST_EVENT_COL[id]}2:${GUEST_EVENT_COL[id]},"Yes",Guests!G2:G,"?*")`)]);
  const dietHeaderRow = 9;
  rows.push(["", "", ""]);
  rows.push(["Overall", "", ""]);
  const overallRow = rows.length;
  rows.push(["Households responded", "=COUNTA(RSVPs!C2:C)", ""]);
  rows.push(["Households declined everything", '=COUNTIF(RSVPs!E2:E,"No")', ""]);
  rows.push(["Staying at group hotel", '=COUNTIF(RSVPs!K2:K,"Yes, at the group hotel")', ""]);

  sum.getRange(1, 1, rows.length, 3).setValues(rows);
  [1, dietHeaderRow, overallRow].forEach(r => sum.getRange(r, 1, 1, 3).setFontWeight("bold"));
  sum.setColumnWidth(1, 260);
  sum.setColumnWidths(2, 2, 170);
  [rsvps, guests].forEach(s => s.autoResizeColumns(1, s.getLastColumn()));
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.website) return ok_(); // honeypot tripped — ignore bots
    const ss = SpreadsheetApp.getActive();
    const rsvps = sheet_(ss, "RSVPs", RSVP_HEADERS);
    const guests = sheet_(ss, "Guests", GUEST_HEADERS);
    const email = String(d.email || "").toLowerCase();
    const when = new Date();
    const list = d.guests || [];
    const responses = d.responses || {};
    const counts = d.guestCounts || {};

    // Replace any earlier response from the same email.
    deleteWhere_(rsvps, 3, email);
    deleteWhere_(guests, 2, email);

    rsvps.appendRow([
      when, d.partyName, email, d.phone, d.attending, d.events,
      d.totalGuests || 0, d.adults || 0, d.teens || 0, d.children || 0,
      d.hotel, d.song,
      list.map(g => g.name).join(", "),
      list.filter(g => g.dietary && g.dietary.length).map(g => `${g.name}: ${g.dietary.join(", ")}`).join("; "),
      list.filter(g => g.allergies).map(g => `${g.name}: ${g.allergies}`).join("; "),
      d.message,
      ...EVENTS.map(ev => responses[ev.id] || ""),
      ...EVENTS.map(ev => counts[ev.id] || 0),
    ]);
    list.forEach(g => {
      const evs = g.events || [];
      guests.appendRow([
        when, email, d.partyName, g.name, g.age, (g.dietary || []).join(", "), g.allergies,
        EVENTS.filter(ev => evs.includes(ev.id)).map(ev => ev.label).join(", "),
        ...EVENTS.map(ev => (evs.includes(ev.id) ? "Yes" : "No")),
      ]);
    });

    if (NOTIFY_EMAIL) {
      const status = d.attending === "Yes"
        ? EVENTS.map(ev => `${ev.label}: ${responses[ev.id] === "Yes" ? counts[ev.id] || 0 : "no"}`).join(" · ")
        : "declined";
      const lines = [
        `${d.partyName} (${email}${d.phone ? ", " + d.phone : ""})`,
        "",
        ...EVENTS.map(ev => `${ev.label}: ${responses[ev.id] || "—"}${responses[ev.id] === "Yes" ? ` (${counts[ev.id] || 0} guests)` : ""}`),
        "",
        ...list.map(g => `• ${g.name} — ${g.age}; ${EVENTS.filter(ev => (g.events || []).includes(ev.id)).map(ev => ev.label).join(" + ") || "—"}` +
          `${g.dietary && g.dietary.length ? "; " + g.dietary.join(", ") : ""}${g.allergies ? "; allergies: " + g.allergies : ""}`),
        d.hotel ? `\nHotel: ${d.hotel}` : "",
        d.song ? `Song request: ${d.song}` : "",
        d.message ? `\nMessage: ${d.message}` : "",
        `\nFull details: ${ss.getUrl()}`,
      ];
      MailApp.sendEmail(NOTIFY_EMAIL, `RSVP: ${d.partyName} — ${status}`, lines.filter(l => l !== "").join("\n"));
    }
    return ok_();
  } finally {
    lock.releaseLock();
  }
}

// Visiting the web-app URL in a browser just confirms it's live.
function doGet() {
  return ContentService.createTextOutput("RSVP endpoint is running.");
}

// Get (or create) a tab and make sure its header row is current. Headers
// only ever grow at the end, so rewriting row 1 never shifts existing data.
function sheet_(ss, name, headers) {
  let s = ss.getSheetByName(name);
  if (!s) s = ss.insertSheet(name);
  if (s.getLastRow() === 0) s.appendRow(headers);
  else if (s.getLastColumn() < headers.length || s.getRange(1, headers.length).getValue() !== headers[headers.length - 1]) {
    s.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  s.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  s.setFrozenRows(1);
  return s;
}

function deleteWhere_(s, col, value) {
  if (!value || s.getLastRow() < 2) return;
  const vals = s.getRange(2, col, s.getLastRow() - 1, 1).getValues();
  for (let i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][0]).toLowerCase() === value) s.deleteRow(i + 2);
  }
}

function ok_() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
