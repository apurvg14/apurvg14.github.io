(function () {
  "use strict";

  // Availability, in US Eastern time. Offsets are fixed at -05:00 (EST); revisit before DST starts on 8 March 2027.
  var EMAIL = "apurvatwork@gmail.com";
  var SLOT_MIN = 20;
  var NOTICE_MIN = 120;
  var WINDOW = ["20:00", "23:00"];
  var DAYS = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"];
  var BUSY = [
    ["2026-12-02T21:30", "2026-12-02T23:00"],
    ["2026-12-04T22:00", "2026-12-04T23:00"],
  ];

  function et(s) { return new Date(s + ":00-05:00"); }

  var busy = BUSY.map(function (b) { return [et(b[0]), et(b[1])]; });
  var now = Date.now();
  var slots = [];
  DAYS.forEach(function (day) {
    var t = et(day + "T" + WINDOW[0]);
    var stop = et(day + "T" + WINDOW[1]);
    while (t.getTime() + SLOT_MIN * 60000 <= stop.getTime()) {
      var end = new Date(t.getTime() + SLOT_MIN * 60000);
      var clash = busy.some(function (b) { return t < b[1] && end > b[0]; });
      if (!clash && t.getTime() - now > NOTICE_MIN * 60000) slots.push({ start: t, end: end });
      t = end;
    }
  });

  var localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  var tz = localTz;
  var picked = null;
  var dayKey = null;

  var $ = function (id) { return document.getElementById(id); };
  var daysEl = $("bk-days");
  var slotsEl = $("bk-slots");
  var pickerEl = $("bk-picker");
  var formEl = $("bk-form");
  var emptyEl = $("bk-empty");

  function fmt(d, opts) {
    return new Intl.DateTimeFormat("en-US", Object.assign({ timeZone: tz }, opts)).format(d);
  }

  function key(d) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  }

  function tzLabel(zone) {
    var part = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "short" }).formatToParts(new Date()).find(function (p) { return p.type === "timeZoneName"; });
    return zone.replace(/_/g, " ") + (part ? " (" + part.value + ")" : "");
  }

  function renderTz() {
    $("bk-tz").textContent = tzLabel(tz);
    var btn = $("bk-tz-toggle");
    if (localTz === "America/New_York") { btn.hidden = true; return; }
    btn.textContent = tz === localTz ? "Show Eastern time" : "Show my time zone";
  }

  function groups() {
    var g = {};
    slots.forEach(function (s) { (g[key(s.start)] = g[key(s.start)] || []).push(s); });
    return g;
  }

  function renderDays() {
    var g = groups();
    var keys = Object.keys(g).sort();
    daysEl.textContent = "";
    if (!keys.length) {
      pickerEl.hidden = true;
      emptyEl.hidden = false;
      return;
    }
    if (!g[dayKey]) dayKey = keys[0];
    keys.forEach(function (k) {
      var first = g[k][0].start;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bk-day" + (k === dayKey ? " on" : "");
      b.setAttribute("aria-pressed", String(k === dayKey));
      b.innerHTML = "<span></span><strong></strong><small></small>";
      b.querySelector("span").textContent = fmt(first, { weekday: "short" });
      b.querySelector("strong").textContent = fmt(first, { month: "short", day: "numeric" });
      b.querySelector("small").textContent = g[k].length + (g[k].length === 1 ? " time" : " times");
      b.addEventListener("click", function () { dayKey = k; renderDays(); });
      daysEl.appendChild(b);
    });
    renderSlots(g[dayKey]);
  }

  function renderSlots(list) {
    slotsEl.textContent = "";
    $("bk-day-label").textContent = fmt(list[0].start, { weekday: "long", month: "long", day: "numeric" });
    list.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bk-slot";
      b.textContent = fmt(s.start, { hour: "numeric", minute: "2-digit" });
      b.addEventListener("click", function () { choose(s); });
      slotsEl.appendChild(b);
    });
  }

  function label(s, zone) {
    var o = { timeZone: zone, weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" };
    var e = { timeZone: zone, hour: "numeric", minute: "2-digit", timeZoneName: "short" };
    return new Intl.DateTimeFormat("en-US", o).format(s.start) + " to " + new Intl.DateTimeFormat("en-US", e).format(s.end);
  }

  function choose(s) {
    picked = s;
    $("bk-picked").textContent = label(s, tz);
    pickerEl.hidden = true;
    formEl.hidden = false;
    $("bk-name").focus();
  }

  function stamp(d) {
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }

  function fields() {
    return {
      name: $("bk-name").value.trim(),
      email: $("bk-email").value.trim(),
      note: $("bk-note").value.trim(),
    };
  }

  function valid(f) {
    return f.name && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email);
  }

  function details(f) {
    return [
      "20-minute call booked from apurvg14.github.io/book.html",
      "",
      "Name: " + f.name,
      "Email: " + f.email,
      "Time: " + label(picked, "America/New_York"),
      f.note ? "\nTopic: " + f.note : "",
    ].join("\n");
  }

  function update() {
    if (!picked) return;
    var f = fields();
    var ok = valid(f);
    var g = $("bk-google");
    var m = $("bk-mail");
    [g, m].forEach(function (a) { a.setAttribute("aria-disabled", String(!ok)); });
    $("bk-hint").hidden = ok;
    if (!ok) return;
    var title = "Apurv Gupta and " + f.name + ": 20-minute call";
    g.href = "https://calendar.google.com/calendar/render?action=TEMPLATE"
      + "&text=" + encodeURIComponent(title)
      + "&dates=" + stamp(picked.start) + "/" + stamp(picked.end)
      + "&details=" + encodeURIComponent(details(f))
      + "&add=" + encodeURIComponent(EMAIL);
    m.href = "mailto:" + EMAIL
      + "?subject=" + encodeURIComponent("20-minute call request: " + label(picked, "America/New_York"))
      + "&body=" + encodeURIComponent("Hi Apurv,\n\nI'd like to book a 20-minute call at this time:\n" + label(picked, "America/New_York") + "\n(" + label(picked, localTz) + " for me)\n\n" + details(f) + "\n");
  }

  ["bk-name", "bk-email", "bk-note"].forEach(function (id) { $(id).addEventListener("input", update); });
  ["bk-google", "bk-mail"].forEach(function (id) {
    $(id).addEventListener("click", function (e) {
      if ($(id).getAttribute("aria-disabled") === "true") {
        e.preventDefault();
        $("bk-hint").hidden = false;
      }
    });
  });

  $("bk-back").addEventListener("click", function () {
    formEl.hidden = true;
    pickerEl.hidden = false;
  });

  $("bk-tz-toggle").addEventListener("click", function () {
    tz = tz === localTz ? "America/New_York" : localTz;
    renderTz();
    renderDays();
    if (picked) $("bk-picked").textContent = label(picked, tz);
  });

  renderTz();
  renderDays();
  update();
})();
