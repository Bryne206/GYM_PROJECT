/* The barbell on the home page. */
const BAR_KG = 20;
const MAX_PAIRS = 6;
let loaded = [];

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
  $("#off").disabled = $("#save").disabled = !loaded.length;
  $$("#plates button").forEach(b => (b.disabled = loaded.length === MAX_PAIRS));
}
function add(kg) {
  if (loaded.length === MAX_PAIRS) return;
  loaded.push(kg);
  $$(".hero .sleeve").forEach(s => s.insertAdjacentHTML("beforeend", plateHtml(kg)));
  update();
}

$("#plates").innerHTML = PLATES.map(p =>
  `<button type="button" data-kg="${p.kg}" aria-label="Add a pair of ${p.kg} kg plates">${disc(p.color, p.text, p.kg)}</button>`).join("");
$("#plates").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) { touched = true; add(+b.dataset.kg); }
});
$("#off").addEventListener("click", () => {
  touched = true;
  loaded.pop();
  $$(".hero .sleeve").forEach(s => s.lastElementChild?.remove());
  update();
});
$("#save").addEventListener("click", () => {
  store.set({ lifts: [{ kg: total(), at: Date.now() }, ...store.get().lifts].slice(0, 20) });
  toast(`${total()} kg saved to My gym.`);
});

/* One opening moment: two pairs slide on, unless the visitor gets there first. */
let touched = false;
update();
[[20, 500], [10, 850]].forEach(([kg, wait]) => setTimeout(() => touched || add(kg), wait));
