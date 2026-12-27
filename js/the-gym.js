const box = $("#box");
const shots = $$(".gallery img");
let at = 0;
function open(i) {
  at = (i + shots.length) % shots.length;
  $("#box-img").src = shots[at].src;
  $("#box-img").alt = shots[at].alt;
  if (!box.open) box.showModal();
}
$$(".gallery button").forEach((b, i) => b.addEventListener("click", () => open(i)));
$("#prev").addEventListener("click", () => open(at - 1));
$("#next").addEventListener("click", () => open(at + 1));
$("#close").addEventListener("click", () => box.close());
box.addEventListener("click", e => e.target === box && box.close());
box.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") open(at - 1);
  if (e.key === "ArrowRight") open(at + 1);
});

$("#message").addEventListener("submit", e => {
  e.preventDefault();
  if (!checkForm(e.target)) return;
  e.target.reset();
  toast("Demo only: your message was checked but not sent.");
});
