/* ==========================================================================
   EVENT CONFIGURATION — edit this file only. Everything on the site
   (names, dates, venues, hotel link, RSVP destination) comes from here.
   ========================================================================== */
window.EVENT = {
  // --- The guest of honor -------------------------------------------------
  honoreeName: "Benjamin",
  honoreeMiddleName: "Jacob",
  honoreeNickname: "Ben",
  honoreeFullName: "Benjamin Jacob",
  hebrewName: "",                     // add the Hebrew name here (shown under his name)
  hostNames: "James and Aviva Marer",

  // --- Dates ----------------------------------------------------------------
  // ISO date-time of the service; drives the countdown (EST, before DST starts).
  eventDateISO: "2027-03-13T10:30:00-05:00",
  displayDate: "Saturday, March 13, 2027",
  rsvpDeadline: "February 6, 2027",

  // --- Events (add/remove entries freely) -------------------------------
  // Each event gets its own yes/no question on the RSVP form, in this order.
  // `id` is what the Google Sheet script uses to file the answers.
  events: [
    {
      id: "service",
      rsvpQuestion: "Will you join us for the Bar Mitzvah service and Kiddush luncheon?",
      rsvpShort: "the service & Kiddush luncheon",
      rsvpLabel: "Service & Kiddush luncheon",
      title: "Bar Mitzvah Service",
      time: "10:30 AM",
      date: "Saturday, March 13, 2027",
      venue: "Indianapolis Hebrew Congregation",
      address: "6501 North Meridian Street, Indianapolis, Indiana",
      mapUrl: "https://maps.google.com/?q=Indianapolis+Hebrew+Congregation+6501+North+Meridian+Street+Indianapolis+IN",
      note: "Kiddush luncheon to follow",
      attire: "Shabbat attire",
    },
    {
      id: "party",
      rsvpQuestion: "Will you join us for the party?",
      rsvpShort: "the party",
      rsvpLabel: "Party",
      title: "Party",
      time: "6:30 – 10:00 PM",
      date: "Saturday, March 13, 2027",
      venue: "Combat Ops Entertainment",
      address: "4650 E Southport Road, Suites E/F, Indianapolis, Indiana",
      mapUrl: "https://maps.google.com/?q=4650+E+Southport+Road+Indianapolis+IN",
      note: "Get your game on as the celebration continues in honor of Ben!",
      attire: "Casual attire",
    },
  ],

  // --- Hotel room block ---------------------------------------------------
  hotel: {
    // Fill these in when the room block is set. Empty fields are hidden.
    name: "Drury Plaza Hotel Indianapolis Carmel",
    address: "9625 N Meridian St, Indianapolis, IN 46290",
    mapUrl: "https://maps.google.com/?q=Drury+Plaza+Hotel+Indianapolis+Carmel+9625+N+Meridian+St+Indianapolis+IN+46290",
    bookingUrl: "https://www.druryhotels.com/bookandstay/newreservation/?groupno=10201070",
    groupCode: "10201070",   // Drury group number; shown to guests
    rate: "",                // e.g. "$149 / night"
    cutoff: "",              // e.g. "February 10, 2027"
    note: "We've reserved a block of rooms at a special group rate for out-of-town guests. The button opens our group booking page, so the rate is applied for you.",
  },

  // --- Contact for questions ----------------------------------------------
  contactName: "James and Aviva Marer",
  contactEmail: "aviva.marer@gmail.com",
  contactPhone: "",          // optional

  // --- RSVP destination ---------------------------------------------------
  // Paste the Google Apps Script "Web app URL" here (see README.md).
  // While empty, the form runs in preview mode and nothing is saved.
  rsvpEndpoint: "https://script.google.com/macros/s/AKfycbwmR-2B5-Ja_oEdUK_7YqsQIon1yOVfCH2WxWoEWggm_9EGFKMWBtT54yyaUoMzFGgd/exec",

  // Dietary options shown as checkboxes for every guest.
  dietaryOptions: [
    "Vegetarian", "Vegan", "Gluten-free", "Dairy-free",
    "Kosher meal", "Nut allergy", "Shellfish allergy",
  ],
};
