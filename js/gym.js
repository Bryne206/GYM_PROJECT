/* Shared by every page: prices, classes, saved demo data, plates and messages.
   There is no server. Everything a visitor does stays in their own browser. */
const PLANS = {
  monthly: { name: "Monthly", months: 1, price: 350, color: "#17803f", text: "#fff" },
  quarter: { name: "3 months", months: 3, price: 960, color: "#f3b90b", text: "#191d22" },
  half: { name: "6 months", months: 6, price: 1800, color: "#1c59c2", text: "#fff" },
  annual: { name: "Annual", months: 12, price: 3240, color: "#191d22", text: "#fff" },
};
const EXTRAS = {
  coaching: { name: "Four coaching sessions", note: "One to one, booked when it suits you. Paid once.", price: 400 },
  locker: { name: "Your own locker", note: "GHS 40 a month for the length of your plan.", monthly: 40 },
  towel: { name: "Towel service", note: "GHS 25 a month. A fresh one at the desk every visit.", monthly: 25 },
};
const PROMOS = { IRON10: 0.1 };

const PLATES = [
  { kg: 25, color: "#191d22", text: "#fff", d: 1, w: 0.16 },
  { kg: 20, color: "#1c59c2", text: "#fff", d: 0.95, w: 0.135 },
  { kg: 15, color: "#f3b90b", text: "#191d22", d: 0.83, w: 0.115 },
  { kg: 10, color: "#17803f", text: "#fff", d: 0.7, w: 0.095 },
  { kg: 5, color: "#fff", text: "#191d22", d: 0.52, w: 0.075 },
];

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => "GHS " + n.toLocaleString("en-GH");
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const longDate = d => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* Saved demo data. Falls back to memory if the browser blocks storage. */
const store = {
  key: "aj-iron-gym",
  data: null,
  get() {
    if (!this.data) {
      try { this.data = JSON.parse(localStorage.getItem(this.key)); } catch { /* storage blocked */ }
      this.data = { cart: null, member: null, bookings: [], lifts: [], visits: [], ...this.data };
    }
    return this.data;
  },
  set(patch) {
    this.data = { ...this.get(), ...patch };
    try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch { /* storage blocked */ }
  },
  clear() {
    this.data = null;
    try { localStorage.removeItem(this.key); } catch { /* storage blocked */ }
  },
};

function basket(cart, promo) {
  const plan = PLANS[cart.plan];
  const lines = [[`${plan.name} membership`, plan.price]];
  for (const id of cart.extras) {
    const x = EXTRAS[id];
    lines.push([x.name, x.price ?? x.monthly * plan.months]);
  }
  const before = lines.reduce((t, l) => t + l[1], 0);
  const off = Math.round(before * (PROMOS[promo] || 0));
  if (off) lines.push([`Code ${promo}`, -off]);
  return { lines, total: before - off };
}
const linesHtml = ({ lines, total }) =>
  lines.map(([n, p]) => `<div><dt>${esc(n)}</dt><dd>${p < 0 ? "−" + money(-p) : money(p)}</dd></div>`).join("") +
  `<div class="sum"><dt>Total</dt><dd>${money(total)}</dd></div>`;

/* A weight plate seen from the front. */
let discs = 0;
function disc(color, text, big, small = "") {
  const id = "ring" + discs++;
  return `<svg class="disc" viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="99" fill="${color}"/>
    <circle cx="100" cy="100" r="90" fill="none" stroke="${text}" stroke-opacity=".3" stroke-width="1.5"/>
    <circle cx="100" cy="100" r="52" fill="#000" fill-opacity=".16"/>
    <circle cx="100" cy="100" r="22" fill="#d3dae0"/><circle cx="100" cy="100" r="12" fill="#5a646e"/>
    <path id="${id}" d="M100 172a72 72 0 1 1 .1 0" fill="none"/>
    ${small ? `<text fill="${text}" font-size="21"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${small}</textPath></text>
    <text x="100" y="178" fill="${text}" font-size="42" text-anchor="middle">${big}</text>`
    : `<text x="100" y="66" fill="${text}" font-size="58" text-anchor="middle">${big}</text>`}
  </svg>`;
}
const planDisc = id => disc(PLANS[id].color, PLANS[id].text, PLANS[id].months, "AJ Iron Gym");
const plateHtml = (kg, i = 0) => {
  const p = PLATES.find(p => p.kg === kg);
  return `<i class="plate" style="--c:${p.color};--d:${p.d};--w:${p.w};--i:${i}"></i>`;
};

let toastTimer;
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3600);
}

/* Shows what is wrong next to each field. Returns true when the form is ready. */
function checkForm(form) {
  let first;
  for (const input of $$("input[required], textarea[required]", form)) {
    const label = form.querySelector(`label[for="${input.id}"]`).textContent.toLowerCase();
    let msg = "";
    if (!input.value.trim()) msg = `Enter your ${label}.`;
    else if (input.type === "email" && !/^\S+@\S+\.\S+$/.test(input.value.trim())) msg = "Enter an email like ama@example.com.";
    else if (input.type === "tel" && input.value.replace(/\D/g, "").length < 9) msg = "Enter a phone number with at least 9 digits.";
    let err = document.getElementById(input.id + "-error");
    if (!err) {
      err = Object.assign(document.createElement("p"), { id: input.id + "-error", className: "error" });
      input.after(err);
      input.setAttribute("aria-describedby", err.id);
    }
    err.textContent = msg;
    err.hidden = !msg;
    input.setAttribute("aria-invalid", !!msg);
    if (msg) first ??= input;
  }
  first?.focus();
  return !first;
}

$$("[data-plan-disc]").forEach(el => el.insertAdjacentHTML("afterbegin", planDisc(el.dataset.planDisc)));
$$("[data-plan-price]").forEach(el => (el.textContent = money(PLANS[el.dataset.planPrice].price)));

const menu = $(".menu");
menu.addEventListener("click", () => {
  const open = $(".nav").classList.toggle("open");
  menu.setAttribute("aria-expanded", open);
  menu.textContent = open ? "Close" : "Menu";
});
addEventListener("keydown", e => {
  if (e.key === "Escape" && $(".nav").classList.contains("open")) { menu.click(); menu.focus(); }
});
