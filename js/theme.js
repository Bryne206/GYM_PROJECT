/* Runs in <head>, before anything is drawn, so the page never flashes the
   wrong theme. In the browser the visitor's choice is remembered. The installed
   app starts in light every time it is opened, whatever was chosen before. */
const inApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const themeStore = () => (inApp ? sessionStorage : localStorage);

function setTheme(theme, save) {
  document.documentElement.dataset.theme = theme;
  document.querySelector("meta[name=theme-color]").content = theme === "dark" ? "#111213" : "#ffffff";
  if (save) try { themeStore().setItem("aj-theme", theme); } catch { /* storage blocked */ }
}

{
  const root = document.documentElement;
  root.classList.toggle("in-app", inApp);
  /* The app's start address ends in ?app, so this is a fresh opening. */
  const opening = inApp && new URLSearchParams(location.search).has("app");
  let saved;
  try {
    if (opening) sessionStorage.removeItem("aj-theme");
    saved = themeStore().getItem("aj-theme");
  } catch { /* storage blocked */ }
  setTheme(saved === "dark" ? "dark" : "light");
  if (opening) {
    root.classList.add("launching");
    history.replaceState(null, "", location.pathname);
  }
}
