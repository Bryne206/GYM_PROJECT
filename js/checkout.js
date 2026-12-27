/* Demo checkout. It never asks for real card details and sends nothing. */
const cart = store.get().cart;
let promo = "";
let details = {};

const stages = $$(".stage");
function show(id, step) {
  stages.forEach(s => (s.hidden = s.id !== id));
  $$(".steps li").forEach((li, i) => {
    li.classList.toggle("done", i < step);
    i === step ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current");
  });
  const h = $(`#${id} h2`);
  h.tabIndex = -1;
  h.focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: "smooth" });
}
const drawLines = () => ($("#lines").innerHTML = linesHtml(basket(cart, promo)));

if (!cart) {
  $("#shop").hidden = true;
  $("#nothing").hidden = false;
} else {
  drawLines();
}

$("#promo").addEventListener("submit", e => {
  e.preventDefault();
  const code = $("#code").value.trim().toUpperCase();
  const ok = Object.hasOwn(PROMOS, code);
  promo = ok ? code : "";
  $("#promo-msg").textContent = ok ? "10% taken off." : "That code isn’t valid. Try IRON10.";
  drawLines();
});

$("#details form").addEventListener("submit", e => {
  e.preventDefault();
  if (!checkForm(e.target)) return;
  details = Object.fromEntries(new FormData(e.target));
  $("#card-name").textContent = details.name.trim();
  show("payment", 1);
});
$("#flip").addEventListener("click", e => {
  const b = e.currentTarget;
  b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
});
$("#back").addEventListener("click", () => show("details", 0));

$("#payment form").addEventListener("change", () => {
  const card = $("[name=method]:checked").value === "card";
  $("#card").hidden = !card;
  $("#momo").hidden = card;
});
$("#payment form").addEventListener("submit", e => {
  e.preventDefault();
  const form = new FormData(e.target);
  $("#pay-error").hidden = true;
  $("#promo").hidden = true;
  show("working", 1);
  setTimeout(() => {
    if (form.get("result") === "declined") {
      $("#pay-error").hidden = false;
      $("#promo").hidden = false;
      return show("payment", 1);
    }
    finish(form.get("method") === "card" ? "Demo card" : "Demo mobile money");
  }, 2600);
});

function finish(method) {
  const plan = PLANS[cart.plan];
  const start = new Date();
  const end = new Date(start);
  end.setMonth(end.getMonth() + plan.months);
  /* 31 January plus one month should end on the last day of February. */
  if (end.getDate() !== start.getDate()) end.setDate(0);
  const { total } = basket(cart, promo);
  const ref = "AJ-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  store.set({
    cart: null,
    member: { name: details.name.trim(), plan: cart.plan, extras: cart.extras, start: +start, end: +end, ref, total, frozenAt: null },
  });
  $("#welcome").textContent = `You’re in, ${details.name.trim().split(/\s+/)[0]}.`;
  $("#receipt").innerHTML = [["Membership", plan.name], ["Runs until", longDate(end)], ["Paid with", method], ["Reference", ref]]
    .map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("") + `<div class="sum"><dt>Total</dt><dd>${money(total)}</dd></div>`;
  $("#order").hidden = true;
  show("done", 3);
}
$("#print").addEventListener("click", () => print());
$("#bar-left").innerHTML = $("#bar-right").innerHTML = [25, 20, 15, 10].map(plateHtml).join("");
