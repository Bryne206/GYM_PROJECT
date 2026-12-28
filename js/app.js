/* Steady small screens, the theme switch, installing the site as an app, and the app's opening. */
{
  /* iPhones ignore the no-zoom setting in the page, so stop the pinch here. */
  for (const type of ["gesturestart", "gesturechange"]) document.addEventListener(type, e => e.preventDefault(), { passive: false });

  const button = $(".theme");
  const label = () => button.setAttribute("aria-label", document.documentElement.dataset.theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  button.addEventListener("click", () => {
    const swap = () => {
      setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true);
      label();
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();
    document.documentElement.classList.add("theming");
    document.startViewTransition(swap).finished.finally(() => document.documentElement.classList.remove("theming"));
  });
  label();

  /* Installing. Chrome and Edge give us their own prompt; elsewhere we explain. */
  let prompt = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompt = e; });
  addEventListener("appinstalled", () => toast("Installed. Open AJ Iron Gym from your home screen."));
  const iOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  $$("[data-install]").forEach(b => b.addEventListener("click", async () => {
    if (prompt) {
      const p = prompt;
      prompt = null;
      return p.prompt();
    }
    const steps = iOS
      ? ["Open this site in Safari.", "Tap the Share button.", "Choose Add to Home Screen, then Add."]
      : ["Open your browser’s menu.", "Choose Install app or Add to Home screen.", "Confirm, and AJ Iron Gym appears with your other apps."];
    const sheet = document.createElement("dialog");
    sheet.className = "sheet";
    sheet.setAttribute("aria-label", "Install the app");
    sheet.innerHTML = `<h2>Install the app</h2><ol>${steps.map(s => `<li>${s}</li>`).join("")}</ol><form method="dialog" class="btn-row"><button class="btn">Got it</button></form>`;
    sheet.addEventListener("click", e => e.target === sheet && sheet.close());
    sheet.addEventListener("close", () => sheet.remove());
    document.body.append(sheet);
    sheet.showModal();
  }));

  if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

  /* The opening plays only in the installed app. theme.js decides when. */
  const launch = $(".launch");
  if (launch && document.documentElement.classList.contains("launching")) {
    const plates = [25, 20, 15].map(plateHtml).join("");
    $$(".sleeve", launch).forEach(s => (s.innerHTML = plates));
    setTimeout(() => {
      document.documentElement.classList.add("launched");
      dispatchEvent(new Event("app:open"));
      setTimeout(() => document.documentElement.classList.remove("launching", "launched"), 700);
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 600 : 2400);
  }
}
