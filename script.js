/* ---------- copy buttons ---------- */

document.querySelectorAll("[data-copy]").forEach((btn) => {
  const label = btn.textContent;
  btn.addEventListener("click", async () => {
    const source = document.getElementById(btn.dataset.copy);
    try {
      await navigator.clipboard.writeText(source.textContent.trim());
      btn.textContent = "copied";
    } catch {
      source.hidden = false; // show it, to copy by hand
      btn.textContent = "copy it from here";
    }
    setTimeout(() => { btn.textContent = label; }, 1600);
  });
});
