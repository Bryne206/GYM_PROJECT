/* Sample timetable. Days run Sunday (0) to Saturday (6). */
const CLASSES = {
  basics: { name: "Barbell basics", kind: "Strength", mins: 60, about: "Squat, press and deadlift from an empty bar.", room: 10 },
  strength: { name: "Iron strength", kind: "Strength", mins: 60, about: "Heavy sets with a coach watching your form.", room: 12 },
  ropes: { name: "Rope and row", kind: "Cardio", mins: 45, about: "Battle ropes, rowers and short rests.", room: 16 },
  engine: { name: "Engine", kind: "Cardio", mins: 40, about: "Steady intervals that build endurance.", room: 18 },
  coach: { name: "Coaching hour", kind: "Coaching", mins: 60, about: "One coach, three people, your own plan.", room: 3 },
};
const WEEK = [
  [["08:00", "engine"], ["10:00", "coach"]],
  [["06:00", "strength"], ["09:00", "basics"], ["17:30", "ropes"], ["19:00", "strength"]],
  [["06:00", "engine"], ["12:00", "coach"], ["18:00", "basics"], ["19:30", "ropes"]],
  [["06:00", "strength"], ["09:00", "ropes"], ["17:30", "basics"], ["19:00", "strength"]],
  [["06:00", "engine"], ["12:00", "coach"], ["18:00", "strength"], ["19:30", "engine"]],
  [["06:00", "strength"], ["09:00", "basics"], ["17:30", "ropes"], ["18:30", "coach"]],
  [["07:00", "basics"], ["08:30", "strength"], ["10:00", "ropes"], ["11:00", "coach"]],
];

const now = new Date();
const days = Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
const startOf = (day, time) => new Date(`${dayKey(day)}T${time}`);
const slotsOn = day => WEEK[day.getDay()].filter(s => startOf(day, s[0]) > Date.now());
/* Late in the evening today has nothing left, so open on the next day. */
let picked = slotsOn(days[0]).length ? 0 : 1;
let kind = new URLSearchParams(location.search).get("kind") || "All";
const KINDS = ["All", "Strength", "Cardio", "Coaching"];
if (!KINDS.includes(kind)) kind = "All";

$("#days").innerHTML = days.map((d, i) =>
  `<button type="button" data-i="${i}">${i ? d.toLocaleDateString("en-GB", { weekday: "short" }) : "Today"}<b>${d.getDate()}</b></button>`).join("");
$("#kinds").innerHTML = KINDS.map(k => `<button type="button" data-kind="${k}">${k}</button>`).join("");

function draw() {
  $$("#days button").forEach((b, i) => b.setAttribute("aria-pressed", i === picked));
  $$("#kinds button").forEach(b => b.setAttribute("aria-pressed", b.dataset.kind === kind));
  const day = days[picked];
  $("#day-name").textContent = day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const slots = slotsOn(day).filter(([, id]) => kind === "All" || CLASSES[id].kind === kind);
  $("#slots").innerHTML = slots.map(([time, id]) => {
    const c = CLASSES[id];
    const key = `${dayKey(day)} ${time} ${id}`;
    const mine = store.get().bookings.some(b => b.key === key);
    /* Made-up numbers that stay the same for a given class and date. */
    const taken = (day.getDate() * 7 + parseInt(time) * 3) % (c.room + 1);
    const left = c.room - taken - (mine ? 1 : 0);
    const full = left < 1 && !mine;
    return `<li class="slot"><time datetime="${time}">${time}</time>
      <div><h3>${c.name}</h3><p class="soft">${c.about} ${c.mins} minutes.</p></div>
      <span class="left-count">${full ? "Full" : Math.max(left, 0) + (left === 1 ? " place left" : " places left")}</span>
      <button type="button" class="btn small ${mine ? "line" : ""}" data-key="${key}" ${full ? "disabled" : ""}
        aria-label="${mine ? "Cancel" : "Book"} ${c.name} at ${time}">${mine ? "Cancel" : full ? "Full" : "Book"}</button></li>`;
  }).join("") || `<li class="empty">Nothing ${kind === "All" ? "" : kind.toLowerCase() + " "}left on this day. Pick another day above.</li>`;
}
$("#days").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) { picked = +b.dataset.i; draw(); }
});
$("#kinds").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) { kind = b.dataset.kind; draw(); }
});
$("#slots").addEventListener("click", e => {
  const b = e.target.closest("[data-key]");
  if (!b) return;
  const key = b.dataset.key;
  const [date, time, id] = key.split(" ");
  const list = store.get().bookings;
  const mine = list.some(x => x.key === key);
  store.set({ bookings: mine ? list.filter(x => x.key !== key) : [...list, { key, name: CLASSES[id].name, at: `${date}T${time}` }] });
  draw();
  $(`[data-key="${key}"]`)?.focus();
  toast(mine ? `${CLASSES[id].name} cancelled.` : `${CLASSES[id].name} booked for ${time}. It’s in My gym.`);
});
draw();
