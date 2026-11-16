const GRID = {
  spacing: 26,
  size: 2,
  grow: 3.5,
  reach: 150,
};

(() => {
  const canvas = document.getElementById("bg");
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: -9999, y: -9999 };
  let w = 0;
  let h = 0;
  let frame = 0;
  const clock = () => Date.now() % 1e9;

  const draw = () => {
    const now = clock();
    ctx.clearRect(0, 0, w, h);
    const offX = (w % GRID.spacing) / 2;
    const offY = (h % GRID.spacing) / 2;

    for (let y = offY; y < h; y += GRID.spacing) {
      for (let x = offX; x < w; x += GRID.spacing) {
        let k = still.matches ? 0 : 0.25 * Math.max(0, Math.sin(x * 0.011 + y * 0.015 - now * 0.0007)) ** 3;

        const d = Math.hypot(x - pointer.x, y - pointer.y);
        if (d < GRID.reach) k += (1 - d / GRID.reach) ** 2;

        k = Math.min(k, 1);
        const s = GRID.size + GRID.grow * k;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.16 + 0.55 * k})`;
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    }
  };

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  const loop = () => {
    draw();
    frame = requestAnimationFrame(loop);
  };

  const start = () => {
    cancelAnimationFrame(frame);
    if (still.matches || document.hidden) draw();
    else frame = requestAnimationFrame(loop);
  };

  addEventListener("resize", resize);
  addEventListener("pointermove", (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });
  document.documentElement.addEventListener("pointerleave", () => {
    pointer.x = pointer.y = -9999;
  });
  document.addEventListener("visibilitychange", start);
  still.addEventListener("change", start);
  resize();
  start();
})();
