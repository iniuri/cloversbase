const get = id => document.getElementById(id);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const desktop = document.querySelector(".desktop");
const panel = desktop.querySelector(".window");
const reopen = get("reopen");
function showPanel(visible) {
  centerWindow();
  if (!visible) heading?.classList.remove("reveal");
  panel.hidden = !visible;
  reopen.hidden = visible;
  (visible ? get("minimize") : reopen).focus();
}
get("minimize").onclick = () => showPanel(false);
get("close").onclick = () => {
  setLarge(false);
  reopen.dataset.closed = "true";
  reopen.querySelector("span").textContent = "open cloversbase.fun";
  showPanel(false);
};
reopen.onclick = () => {
  if (reopen.dataset.closed === "true") {
    location.href = "index.html";
    return;
  }
  showPanel(true);
};

function setLarge(large) {
  centerWindow();
  desktop.classList.toggle("large", large);
  get("maximize").setAttribute("aria-label", large ? "restore" : "maximize");
}
get("maximize").onclick = () => setLarge(!desktop.classList.contains("large"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (panel.hidden) reopen.click();
    else setLarge(false);
  }
});

const titleBar = panel.querySelector("header");
const wideScreen = matchMedia("(min-width: 821px) and (pointer: fine)");
let drag;
function centerWindow() {
  desktop.style.transform = "";
  drag = null;
}
titleBar.addEventListener("pointerdown", event => {
  if (!wideScreen.matches || desktop.classList.contains("large")) return;
  if (event.button !== 0 || event.target.closest("a, button")) return;
  const rect = desktop.getBoundingClientRect();
  if (rect.height + 24 > innerHeight) return;
  drag = { x: event.clientX - rect.x, y: event.clientY - rect.y };
  titleBar.setPointerCapture(event.pointerId);
});
titleBar.addEventListener("pointermove", event => {
  if (!drag) return;
  const left = Math.max(12, Math.min(event.clientX - drag.x, innerWidth - desktop.offsetWidth - 12));
  const top = Math.max(12, Math.min(event.clientY - drag.y, innerHeight - desktop.offsetHeight - 8));
  desktop.style.transform = `translate(${left - desktop.offsetLeft}px, ${top - desktop.offsetTop}px)`;
});
titleBar.addEventListener("lostpointercapture", () => { drag = null });
titleBar.addEventListener("dblclick", event => {
  if (wideScreen.matches && !event.target.closest("a, button")) get("maximize").click();
});
window.addEventListener("resize", centerWindow);

const heading = document.querySelector(".reveal");
if (heading) {
  const finish = () => heading.classList.remove("reveal");
  if (reducedMotion.matches) finish();
  heading.addEventListener("animationend", finish, { once: true });
  heading.addEventListener("animationcancel", finish, { once: true });
}

document.querySelectorAll("[data-copy]").forEach(button => {
  const label = button.querySelector("span");
  const original = label.textContent;
  const source = get(button.dataset.copy);
  let timeout;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(source.textContent);
      label.textContent = "copied!";
    } catch {
      source.hidden = false;
      const selection = window.getSelection();
      selection.selectAllChildren(source);
      label.textContent = "selected";
    }
    clearTimeout(timeout);
    timeout = setTimeout(() => { label.textContent = original }, 1800);
  };
});

document.querySelectorAll(".friends img").forEach(image => {
  image.onerror = () => { image.hidden = true };
  if (image.complete && !image.naturalWidth) image.hidden = true;
});

let net;
function updateNet() {
  if (reducedMotion.matches) {
    if (net) {
      const renderer = net.renderer;
      net.destroy();
      renderer?.dispose();
      renderer?.forceContextLoss();
      net = null;
    }
    return;
  }
  if (net || !window.VANTA?.NET) return;
  try {
    const theme = getComputedStyle(document.documentElement);
    net = VANTA.NET({
      el: get("wallpaper"),
      backgroundColor: theme.getPropertyValue("--sky").trim(),
      color: theme.getPropertyValue("--net").trim(),
      points: 10,
      spacing: 16,
      maxDistance: 21,
      scaleMobile: 1.5
    });
  } catch {
    // Keep the solid page color if WebGL is unavailable.
    get("wallpaper").replaceChildren();
  }
}
reducedMotion.addEventListener("change", updateNet);
updateNet();
