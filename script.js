document.querySelectorAll(".copy").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const text = document.getElementById(btn.dataset.copy).textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "copied";
    } catch {
      btn.textContent = "select it by hand";
    }
    setTimeout(() => {
      btn.textContent = "copy";
    }, 1600);
  });
});

const patSound = new Audio("patpat.mp3");
patSound.preload = "auto";
const patTargets = document.querySelectorAll("[data-pat]");

const pat = (x, y, target) => {
  const s = patSound.cloneNode();
  s.volume = 0.8;
  s.play().catch(() => {});

  if (target) {
    target.classList.remove("squish");
    void target.offsetWidth;
    target.classList.add("squish");
  }

  const el = document.createElement("span");
  el.className = "pop";
  el.textContent = ":3";
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.setProperty("--dx", `${(Math.random() - 0.5) * 50}px`);
  el.style.setProperty("--dy", "-70px");
  el.style.setProperty("--rot", `${(Math.random() - 0.5) * 40}deg`);
  document.body.append(el);
  el.addEventListener("animationend", () => el.remove());
};

const patFrom = (el) => {
  const r = el.getBoundingClientRect();
  pat(r.left + r.width / 2, r.top + r.height / 3, el);
};

patTargets.forEach((el) => el.addEventListener("click", () => patFrom(el)));

let lastKey = "";
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input, textarea, [contenteditable]")) return;
  if (e.key === "3" && lastKey === ":") {
    const first = patTargets[0];
    if (first && first.getBoundingClientRect().bottom > 0) patFrom(first);
    else pat(innerWidth / 2, innerHeight / 2);
  }
  if (e.key !== "Shift") lastKey = e.key;
});
