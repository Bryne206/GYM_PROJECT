const asked = new URLSearchParams(location.search).get("plan");
const cart = { plan: "quarter", extras: [], ...store.get().cart };
if (Object.hasOwn(PLANS, asked)) cart.plan = asked;

$("#options").innerHTML = Object.entries(PLANS).map(([id, p]) => `
  <label class="option"><input type="radio" name="plan" value="${id}" ${id === cart.plan ? "checked" : ""}>
    ${planDisc(id)}
    <div><h3>${p.name}</h3><span class="soft">${p.months === 1 ? "Renew when you like" : money(p.price / p.months) + " a month"}</span></div>
    <div class="price"><strong>${money(p.price)}</strong></div></label>`).join("");
$("#extras").insertAdjacentHTML("beforeend", Object.entries(EXTRAS).map(([id, x]) => `
  <label class="check"><input type="checkbox" value="${id}" ${cart.extras.includes(id) ? "checked" : ""}><i class="checkmark"></i>
    <span>${x.name}<small>${x.note}</small></span><b data-extra="${id}"></b></label>`).join(""));

function update() {
  cart.plan = $("#options :checked").value;
  cart.extras = $$("#extras :checked").map(i => i.value);
  store.set({ cart: { ...cart } });
  $$("[data-extra]").forEach(el => {
    const x = EXTRAS[el.dataset.extra];
    el.textContent = money(x.price ?? x.monthly * PLANS[cart.plan].months);
  });
  $("#lines").innerHTML = linesHtml(basket(cart));
}
$("#choose").addEventListener("change", update);
$("#choose").addEventListener("submit", e => { e.preventDefault(); location.href = "checkout.html"; });
update();
