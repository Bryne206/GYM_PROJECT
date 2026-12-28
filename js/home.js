/* Loading the bar on the home page. barbell.js draws it in 3D. */
const BAR_KG = 20;
const MAX_PAIRS = 6;
const loaded = [];
let touched = false;

const total = () => BAR_KG + 2 * loaded.reduce((t, kg) => t + kg, 0);
function remark(kg) {
  if (kg === 20) return "Just the bar. This is where everyone starts.";
  if (kg < 60) return "Light enough to learn the movement properly.";
  if (kg < 100) return "Solid working weight. Keep your back flat.";
  if (kg < 140) return "Three figures. People will notice.";
  if (kg < 200) return "Serious weight. Ask a coach to spot you.";
  return "Now you’re just showing off.";
}
function update() {
  $("#total").textContent = total() + " kg";
  $("#remark").textContent = loaded.length === MAX_PAIRS ? "The bar is full. Take a pair off to change it." : remark(total());
  $("#off").disabled = !loaded.length;
  $$("#plates button").forEach(b => (b.disabled = loaded.length === MAX_PAIRS));
  dispatchEvent(new CustomEvent("bar:load", { detail: [...loaded] }));
}
function add(kg) {
  if (loaded.length === MAX_PAIRS) return;
  loaded.push(kg);
  $$(".flat .sleeve").forEach(s => s.insertAdjacentHTML("beforeend", plateHtml(kg)));
  update();
}

$("#plates").innerHTML = PLATES.map(p =>
  `<button type="button" data-kg="${p.kg}" aria-label="Add a pair of ${p.kg} kg plates">${disc(p.kg === 5 ? "#dfe4e8" : p.color, p.text, p.kg)}</button>`).join("");
$("#plates").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) { touched = true; add(+b.dataset.kg); }
});
$("#off").addEventListener("click", () => {
  touched = true;
  loaded.pop();
  $$(".flat .sleeve").forEach(s => s.lastElementChild?.remove());
  update();
});
$("#lift").addEventListener("click", () => {
  touched = true;
  dispatchEvent(new CustomEvent("bar:lift", { detail: total() }));
  store.set({ lifts: [{ kg: total(), at: Date.now() }, ...store.get().lifts].slice(0, 20) });
  toast(`${total()} kg lifted and saved to My gym.`);
});
update();

/* The opening: two pairs slide on, unless the visitor gets there first. */
const open = () => [[20, 250], [10, 650]].forEach(([kg, wait]) => setTimeout(() => touched || add(kg), wait));
/* In the installed app, wait until the opening screen has gone. */
const start = () => document.documentElement.classList.contains("launching") && !document.documentElement.classList.contains("launched")
  ? addEventListener("app:open", open, { once: true }) : open();
addEventListener("bar:ready", start, { once: true });
/* No WebGL, or barbell.js failed to load: use the flat barbell. */
function useFlatBar() {
  if ($("#barbell").classList.contains("ready")) return;
  $(".arena").classList.add("no-3d");
  start();
}

/* The first screen gives way to the second as the page scrolls. */
const stage = $(".arena");
const pin = $(".pin");
function swap() {
  const room = stage.offsetHeight - pin.offsetHeight;
  const second = room > 50 && -stage.getBoundingClientRect().top / room > 0.3;
  stage.classList.toggle("second", second);
  $(".scene-one").inert = second;
  $(".scene-two").inert = room > 50 && !second;
}
addEventListener("scroll", swap, { passive: true });
addEventListener("resize", swap);
swap();
