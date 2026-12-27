const DAY = 864e5;

function draw() {
  const { member: m, bookings, lifts, visits } = store.get();
  $("#hello").textContent = m ? `Hello, ${m.name.split(/\s+/)[0]}.` : "My gym";

  if (m) {
    const p = PLANS[m.plan];
    const left = Math.max(0, Math.ceil((m.end - (m.frozenAt || Date.now())) / DAY));
    const today = visits.includes(dayKey(new Date()));
    $("#pass").innerHTML = `
      <div class="pass ${m.frozenAt ? "frozen" : ""}" style="--c:${p.color};--t:${p.text}">
        ${planDisc(m.plan)}
        <p class="display">${esc(m.name)}</p>
        <p><b>${p.name}</b>, ${m.frozenAt ? "frozen" : "until " + longDate(m.end)}<br>${m.ref}</p>
      </div>
      <p class="lead" style="margin-block:20px">${m.frozenAt ? `Frozen with ${left} days left. The days start again when you switch this off.` : `${left} days left.`}
        ${visits.length ? `${visits.length} ${visits.length === 1 ? "visit" : "visits"} so far.` : ""}</p>
      <div class="btn-row">
        <button class="btn" data-do="checkin" ${today || m.frozenAt ? "disabled" : ""}>${today ? "Checked in today" : "Check in"}</button>
        <a class="btn line" href="membership.html">Change plan</a>
        <label class="switch"><input type="checkbox" role="switch" data-do="freeze" ${m.frozenAt ? "checked" : ""}><span class="toggleSwitch"></span>Freeze</label>
      </div>`;
  } else {
    $("#pass").innerHTML = `<div class="empty"><h3>No membership yet</h3><p>Pick a plan and your pass appears here.</p>
      <a class="btn" href="membership.html">See memberships</a></div>`;
  }

  const next = bookings.filter(b => new Date(b.at) > Date.now()).sort((a, b) => a.at.localeCompare(b.at));
  $("#bookings").innerHTML = next.length
    ? `<ul class="rows">${next.map(b => `<li><span><b>${esc(b.name)}</b><br><span class="soft">${new Date(b.at).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</span></span>
        <button class="btn small line" data-do="cancel" data-key="${esc(b.key)}" aria-label="Cancel ${esc(b.name)}">Cancel</button></li>`).join("")}</ul>`
    : `<div class="empty"><p>No classes booked.</p><a class="btn dark" href="classes.html">See the timetable</a></div>`;

  const best = Math.max(...lifts.map(l => l.kg));
  $("#lifts").innerHTML = lifts.length
    ? `<ul class="rows">${lifts.map(l => `<li><b>${l.kg} kg${l.kg === best ? " (best)" : ""}</b><span class="soft">${longDate(l.at)}</span></li>`).join("")}</ul>`
    : `<div class="empty"><p>No lifts saved. Load the bar on the home page and save it.</p><a class="btn dark" href="index.html">Load the bar</a></div>`;
}

$("#dash").addEventListener("click", e => {
  const b = e.target.closest("[data-do]");
  if (!b) return;
  const { member: m, bookings, visits } = store.get();
  const act = b.dataset.do;
  if (act === "checkin") {
    store.set({ visits: [...visits, dayKey(new Date())] });
    toast("Checked in. Have a good session.");
  } else if (act === "freeze") {
    /* Unfreezing moves the end date by the time spent frozen. */
    store.set({ member: m.frozenAt ? { ...m, end: m.end + Date.now() - m.frozenAt, frozenAt: null } : { ...m, frozenAt: Date.now() } });
    toast(m.frozenAt ? "Membership running again." : "Membership frozen.");
  } else if (act === "cancel") {
    store.set({ bookings: bookings.filter(x => x.key !== b.dataset.key) });
    toast("Class cancelled.");
  }
  draw();
  $(`[data-do="${act}"]:not(:disabled)`)?.focus();
});
$("#reset").addEventListener("click", () => {
  store.clear();
  draw();
  toast("Demo data cleared.");
});
draw();
