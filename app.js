(() => {
  "use strict";
  const E = window.EVENT;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  /* ---------------- Start ---------------- */
  // The site is open to anyone with the link (no passcode). Printed QR codes
  // still carry an old ?code=... parameter: drop it from the address bar.
  function init() {
    const params = new URLSearchParams(location.search);
    if (params.has("code")) {
      params.delete("code");
      const qs = params.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    }
    show();
  }

  function show() {
    $("#site").hidden = false;
    render();
    if (location.hash) {
      const t = document.getElementById(location.hash.slice(1));
      // Jump instantly (not the page's smooth scroll) once web fonts have
      // loaded, so late layout shifts can't leave guests short of the form.
      const jump = () => t && t.scrollIntoView({ behavior: "instant", block: "start" });
      if (t) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(jump, 50));
    }
  }

  /* ---------------- Render content from config ---------------- */
  const get = path => path.split(".").reduce((o, k) => (o == null ? o : o[k]), E);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function render() {
    document.title = `${E.honoreeFullName}'s Bar Mitzvah`;
    $$("[data-bind]").forEach(el => {
      const v = get(el.dataset.bind);
      el.textContent = v || "";
      if (!v) el.hidden = true;
    });
    $$("[data-needs]").forEach(el => { if (!get(el.dataset.needs)) el.hidden = true; });

    $("#event-cards").innerHTML = E.events.map(ev => `
      <article class="card">
        <h3>${esc(ev.title)}</h3>
        <p class="when">${esc(ev.date)} · ${esc(ev.time)}</p>
        <p class="venue">${esc(ev.venue)}</p>
        <p class="muted">${esc(ev.address)}</p>
        ${ev.note ? `<p>${esc(ev.note)}</p>` : ""}
        ${ev.attire ? `<p class="attire"><strong>Attire:</strong> ${esc(ev.attire)}</p>` : ""}
        ${ev.mapUrl ? `<a class="map" href="${esc(ev.mapUrl)}" target="_blank" rel="noopener">Get directions →</a>` : ""}
      </article>`).join("");

    // RSVP: one yes/no question per event (service & lunch first, then party).
    $("#event-questions").innerHTML = E.events.map((ev, i) => `
      <fieldset class="attending event-q" data-event="${esc(ev.id)}">
        <legend><span class="q-num">${i + 1}</span>${esc(ev.rsvpQuestion)}</legend>
        <p class="q-sub">${esc(ev.date)} · ${esc(ev.time)} · ${esc(ev.venue)}</p>
        <label class="pill"><input type="radio" name="rsvp-${esc(ev.id)}" value="Yes" /> <span>Joyfully accepts</span></label>
        <label class="pill"><input type="radio" name="rsvp-${esc(ev.id)}" value="No" /> <span>Regretfully declines</span></label>
      </fieldset>`).join("");

    // Hotel
    if (E.hotel.mapUrl) { $("#hotel-map").href = E.hotel.mapUrl; $("#hotel-map").hidden = false; }
    const link = $("#hotel-link");
    if (E.hotel.bookingUrl) $$(".hotel-book, #hotel-link").forEach(a => (a.href = E.hotel.bookingUrl));
    else { link.hidden = true; $("#hotel-pending").hidden = false; }

    // FAQ + contact
    $("#faq-attire").innerHTML = E.events.map(ev => `<strong>${esc(ev.title)}:</strong> ${esc(ev.attire)}`).join("<br>");
    const contact = `${esc(E.contactName)} — <a href="mailto:${esc(E.contactEmail)}">${esc(E.contactEmail)}</a>${E.contactPhone ? ` · <a href="tel:${esc(E.contactPhone)}">${esc(E.contactPhone)}</a>` : ""}`;
    $("#faq-contact").innerHTML = contact;
    const fc = $("#footer-contact");
    fc.href = `mailto:${E.contactEmail}`;
    fc.textContent = E.contactEmail;

    if (!E.rsvpEndpoint) $("#preview-note").hidden = false;

    startCountdown();
    initNav();
    initRsvp();
  }

  function startCountdown() {
    const target = new Date(E.eventDateISO).getTime();
    const el = $("#countdown");
    const tick = () => {
      const d = target - Date.now();
      if (d <= 0) { el.innerHTML = `<div><b>Mazel Tov!</b></div>`; return; }
      const parts = [["Days", 864e5], ["Hours", 36e5], ["Mins", 6e4]];
      let rem = d;
      el.innerHTML = parts.map(([l, ms]) => { const n = Math.floor(rem / ms); rem -= n * ms; return `<div><b>${n}</b><span>${l}</span></div>`; }).join("");
    };
    tick();
    setInterval(tick, 30000);
  }

  function initNav() {
    const btn = $(".nav-toggle"), links = $(".nav-links");
    btn.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      btn.setAttribute("aria-expanded", open);
    });
    $$(".nav-links a").forEach(a => a.addEventListener("click", () => links.classList.remove("open")));
  }

  /* ---------------- RSVP ---------------- */
  // Answer to each event question: { service: "Yes" | "No" | null, ... }
  function answers() {
    const out = {};
    E.events.forEach(ev => {
      const c = $(`input[name="rsvp-${ev.id}"]:checked`);
      out[ev.id] = c ? c.value : null;
    });
    return out;
  }
  const yesIds = () => Object.entries(answers()).filter(([, v]) => v === "Yes").map(([k]) => k);

  // Per-guest "Attending" checkboxes appear only when the household said yes
  // to more than one event, so a family can send some people to just one.
  function syncGuestEvents(guest, changedId) {
    const yes = yesIds();
    $(".g-events", guest).hidden = yes.length < 2;
    $$(".g-event-opts input", guest).forEach(cb => {
      const on = yes.includes(cb.value);
      cb.closest("label").hidden = !on;
      if (!on) cb.checked = false;
      else if (changedId === undefined || changedId === cb.value) cb.checked = true;
    });
  }

  function addGuest(prefillName = "") {
    const node = $("#guest-tpl").content.firstElementChild.cloneNode(true);
    $(".diet-opts", node).innerHTML = E.dietaryOptions.map(o =>
      `<label class="check"><input type="checkbox" value="${esc(o)}" /> ${esc(o)}</label>`).join("");
    $(".g-event-opts", node).innerHTML = E.events.map(ev =>
      `<label class="check"><input type="checkbox" value="${esc(ev.id)}" /> ${esc(ev.rsvpLabel || ev.title)}</label>`).join("");
    syncGuestEvents(node);
    $(".g-name", node).value = prefillName;
    $(".remove-guest", node).addEventListener("click", () => { node.remove(); renumber(); });
    $("#guests").appendChild(node);
    renumber();
    return node;
  }
  function renumber() {
    $$(".guest").forEach((g, i) => ($(".guest-num", g).textContent = `Guest ${i + 1}`));
  }

  function initRsvp() {
    const form = $("#rsvp-form");
    addGuest();

    form.addEventListener("change", e => {
      if (e.target.name === "hotel") $("#hotel-inline").hidden = !(E.hotel.bookingUrl && e.target.value === "Yes, at the group hotel");
      const ge = e.target.closest(".g-events"); if (ge) ge.classList.remove("invalid");
      if (e.target.name && e.target.name.startsWith("rsvp-")) {
        const id = e.target.name.slice(5);
        e.target.closest(".event-q").classList.remove("invalid");
        $("#attending-yes").hidden = yesIds().length === 0;
        $$(".guest").forEach(g => syncGuestEvents(g, id));
        showError("");
      }
    });
    $("#add-guest").addEventListener("click", () => $(".g-name", addGuest()).focus());
    $("#rsvp-again").addEventListener("click", () => {
      $("#rsvp-thanks").hidden = true;
      form.hidden = false;
      form.scrollIntoView();
    });
    form.addEventListener("input", e => e.target.classList.remove("invalid"));
    form.addEventListener("submit", onSubmit);
  }

  function collect(form) {
    const fd = new FormData(form);
    const responses = answers();
    const yes = yesIds();
    const allAnswered = Object.values(responses).every(Boolean);
    const attending = yes.length ? "Yes" : allAnswered ? "No" : null;
    const guests = yes.length ? $$(".guest").map(g => ({
      name: $(".g-name", g).value.trim(),
      age: $(".g-age", g).value,
      // One "yes" event: everyone goes to it. Several: use each guest's ticks.
      events: yes.length === 1 ? yes.slice() : $$(".g-event-opts input:checked", g).map(i => i.value),
      dietary: $$(".diet-opts input:checked", g).map(i => i.value),
      allergies: $(".g-allergy", g).value.trim(),
    })) : [];
    const count = label => guests.filter(g => g.age.startsWith(label)).length;
    const guestCounts = {};
    E.events.forEach(ev => (guestCounts[ev.id] = guests.filter(g => g.events.includes(ev.id)).length));
    return {
      submittedAt: new Date().toISOString(),
      partyName: (fd.get("partyName") || "").trim(),
      email: (fd.get("email") || "").trim().toLowerCase(),
      phone: (fd.get("phone") || "").trim(),
      attending,              // "Yes" if coming to anything
      responses,              // { service: "Yes", party: "No" }
      guestCounts,            // { service: 3, party: 2 }
      events: E.events.filter(ev => yes.includes(ev.id)).map(ev => ev.title).join(", "),
      totalGuests: guests.length,
      adults: count("Adult"),
      teens: count("Teen"),
      children: count("Child"),
      hotel: fd.get("hotel") || "",
      song: (fd.get("song") || "").trim(),
      message: (fd.get("message") || "").trim(),
      guests,
      website: fd.get("website") || "", // honeypot
    };
  }

  function validate(form, data) {
    $$(".invalid", form).forEach(el => el.classList.remove("invalid"));
    const bad = [];
    const flag = el => { el.classList.add("invalid"); bad.push(el); };
    if (!data.partyName) flag(form.partyName);
    if (!/^\S+@\S+\.\S+$/.test(data.email)) flag(form.email);
    const unanswered = $$(".event-q").filter(fs => !data.responses[fs.dataset.event]);
    unanswered.forEach(flag);
    if (data.attending === "Yes") {
      $$(".guest .g-name").forEach(i => { if (!i.value.trim()) flag(i); });
      $$(".guest").forEach(g => { if (!$(".g-events", g).hidden && !$$(".g-event-opts input:checked", g).length) flag($(".g-events", g)); });
      if (!data.guests.length) bad.push($("#add-guest"));
    }
    if (bad.length) {
      const msg = unanswered.length
        ? `Please answer ${E.events.length === 2 ? "both questions" : "each question"} about attending.`
        : $$(".g-events.invalid").length
          ? "Please tick at least one event for each guest."
          : "Please fill in the highlighted fields.";
      showError(msg);
      bad[0].scrollIntoView({ block: "center" });
      if (bad[0].focus) bad[0].focus();
      return false;
    }
    return true;
  }
  function showError(msg) { const e = $("#rsvp-error"); e.textContent = msg; e.hidden = !msg; }

  async function onSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const data = collect(form);
    if (!validate(form, data)) return;
    showError("");
    if (data.website) return thanks(data); // bot — pretend success

    const btn = $("#rsvp-submit");
    btn.disabled = true;
    btn.textContent = "Sending…";
    try {
      if (E.rsvpEndpoint) {
        // text/plain avoids a CORS preflight, which Apps Script can't answer.
        await fetch(E.rsvpEndpoint, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(data),
        });
      } else {
        console.info("[preview] RSVP payload", data);
        await new Promise(r => setTimeout(r, 600));
      }
      thanks(data);
    } catch (err) {
      showError(`Something went wrong sending your RSVP. Please try again, or email ${E.contactEmail}.`);
    } finally {
      btn.disabled = false;
      btn.textContent = "Send RSVP";
    }
  }

  function thanks(data) {
    $("#rsvp-form").hidden = true;
    const box = $("#rsvp-thanks");
    if (data.attending === "Yes") {
      const plural = n => `${n} guest${n === 1 ? "" : "s"}`;
      const parts = E.events.filter(ev => data.guestCounts[ev.id]).map(ev => `${plural(data.guestCounts[ev.id])} for ${ev.rsvpShort}`);
      $("#thanks-title").textContent = "Mazel tov — see you there!";
      $("#thanks-body").textContent = `We've got ${parts.join(" and ")}. ` +
        (E.hotel.bookingUrl ? "Coming from out of town? Book your hotel room at our group rate." : "");
      $("#thanks-hotel").hidden = !E.hotel.bookingUrl;
    } else {
      $("#thanks-hotel").hidden = true;
      $("#thanks-title").textContent = "We'll miss you!";
      $("#thanks-body").textContent = `Thank you for letting us know. ${E.honoreeNickname || E.honoreeName} appreciates your good wishes.`;
    }
    box.hidden = false;
    box.scrollIntoView({ block: "center" });
  }

  init();
})();
