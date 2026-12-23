// the goo. every menu link is a blob with a couple of loose drops around it. js moves them
// around like soft balls, and one small shader melts together whatever gets close.
(() => {
  const MAX = 24;
  const { PI, sin, cos, min, max, hypot, random } = Math;

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.getElementById("goo");
  const tank = document.querySelector("nav");
  const gl = canvas.getContext("webgl2", { antialias: false });

  /* ---------- the blobs ---------- */

  const rgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.trim().slice(i, i + 2), 16) || 0) / 255);
  const pal = document.querySelector(".pal");
  const make = (el, paint) => ({
    el, paint, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, odd: random() * 9,
    drops: [1, -1].map((way) => ({ a: random() * 9, speed: way * (0.35 + random() * 0.3), r: 0.26 + random() * 0.16 })),
  });
  const blobs = [...document.querySelectorAll("nav a")].map((el) => make(el, [0, 0, 0]));
  if (pal) blobs.unshift(make(pal, [0.8, 0.735, 0.945]));

  // where each one likes to be, as a part of the tank: x, y, and size
  const AROUND = [[0.5, 0.5, 1.75], [0.2, 0.17, 0.92], [0.6, 0.13, 0.95], [0.85, 0.36, 1], [0.82, 0.79, 0.98], [0.42, 0.89, 0.96], [0.13, 0.66, 0.92]];
  const PILE = [[0.24, 0.2, 0.95], [0.68, 0.17, 1.08], [0.46, 0.5, 1.12], [0.83, 0.5, 1], [0.2, 0.8, 1.04], [0.66, 0.84, 1]];

  const textWidth = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().width;
  };

  let unit = 90;
  const place = () => {
    const wide = tank.clientWidth;
    const high = tank.clientHeight;
    unit = min(pal ? min(wide * 0.138, high * 0.112) : min(wide * 0.155, high * 0.138), 150);
    (pal ? AROUND : PILE).forEach(([x, y, s], i) => {
      const b = blobs[i];
      if (b.el !== pal) b.paint = rgb(getComputedStyle(b.el).getPropertyValue("--back"));
      b.hx = x * wide;
      b.hy = y * high;
      b.goal = max(unit * s, b.el === pal ? 0 : textWidth(b.el) * 0.62); // the name always fits
      if (!b.placed) { b.x = b.hx; b.y = b.hy; b.placed = true; }
    });
  };
  const rest = () => blobs.forEach((b) => { b.x = b.hx; b.y = b.hy; b.r = b.goal; b.vx = b.vy = b.vr = 0; });

  // put the links on top of their blobs
  const ride = () => {
    for (const b of blobs) {
      const w = b.r * (b.el === pal ? 1.9 : 1.7);
      b.el.style.width = b.el.style.height = `${w}px`;
      b.el.style.transform = `translate(${b.x - w / 2}px, ${b.y - w / 2}px)`;
    }
  };

  if (!gl) { // no webgl: round buttons that stay where they are
    const plain = () => { place(); rest(); ride(); };
    plain();
    addEventListener("resize", plain);
    document.fonts?.ready.then(plain);
    return;
  }

  /* ---------- the shader ---------- */

  const program = gl.createProgram();
  const compile = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  };
  compile(gl.VERTEX_SHADER, `#version 300 es
    void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`);
  compile(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    uniform vec2 size;
    uniform float ratio, time;
    uniform vec3 blob[${MAX}];   // x, y, radius
    uniform vec3 paint[${MAX}];
    uniform vec3 mouth;          // the blob that's swallowing the page
    uniform vec3 mouthPaint;
    out vec4 colour;

    void main() {
      vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / ratio;
      vec2 q = p + vec2(sin(p.y * 0.016 + time * 0.9), cos(p.x * 0.014 + time * 0.7)) * 7.0;

      float amount = 0.0, total = 0.0;
      vec3 mixed = vec3(0.0);
      for (int i = 0; i < ${MAX}; i++) {
        float r = blob[i].z;
        if (r < 1.0) continue;
        vec2 d = q - blob[i].xy;
        float k = 1.0 - dot(d, d) / (r * r * 2.5);
        if (k <= 0.0) continue;
        k *= k;
        amount += k;
        float w = pow(k, 12.0);
        total += w;
        mixed += paint[i] * w;
      }
      vec3 c = mixed / max(total, 1e-30);
      float edge = max(fwidth(amount), 1e-5);
      // a second flat tone near the edge, so it looks thick
      vec3 rim = dot(c, vec3(0.3, 0.6, 0.1)) > 0.3 ? c * 0.9 : c + 0.07;
      c = mix(rim, c, smoothstep(0.53 - edge, 0.53 + edge, amount));
      colour = vec4(c, 1.0) * smoothstep(0.36 - edge, 0.36 + edge, amount);

      if (mouth.z > 0.0) {
        vec2 d = p - mouth.xy;
        float a = atan(d.y, d.x);
        float r = mouth.z * (1.0 + 0.05 * sin(a * 5.0 + time * 5.0) + 0.03 * sin(a * 8.0 - time * 4.0));
        colour = mix(colour, vec4(mouthPaint, 1.0), smoothstep(-1.0, 1.0, r - length(d)));
      }
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const spots = {};
  for (const name of ["size", "ratio", "time", "blob", "paint", "mouth", "mouthPaint"]) spots[name] = gl.getUniformLocation(program, name);

  /* ---------- moving ---------- */

  let time = (Date.now() / 1000) % 9000;
  const hand = { x: -999, y: -999, r: 0, on: false, blob: null }; // the bit of goo stuck to your cursor
  let mouth = null;

  const step = (dt) => {
    time += dt;
    const box = tank.getBoundingClientRect();
    const hx = hand.x - box.left;
    const hy = hand.y - box.top;

    for (const b of blobs) {
      let ax = (b.hx + sin(time * 0.45 + b.odd) * unit * 0.3 - b.x) * 9;
      let ay = (b.hy + cos(time * 0.38 + b.odd * 1.7) * unit * 0.34 - b.y) * 9;
      const dx = hx - b.x;
      const dy = hy - b.y;
      const far = hypot(dx, dy);
      if (hand.on && far < b.r) hand.blob = b;
      if (hand.on && hand.blob === b && far < b.r * 2.6) { ax += dx * 7; ay += dy * 7; } // it follows a little
      for (const o of blobs) {
        if (o === b) continue;
        const gx = b.x - o.x;
        const gy = b.y - o.y;
        const gap = hypot(gx, gy) || 1;
        const over = (b.r + o.r) * 1.16 - gap;
        if (over > 0) { ax += (gx / gap) * over * 26; ay += (gy / gap) * over * 26; }
      }
      b.vx += (ax - b.vx * 3.4) * dt;
      b.vy += (ay - b.vy * 3.4) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const goal = b.goal * (hand.on && hand.blob === b && far < b.r ? 1.1 : 1);
      b.vr += ((goal - b.r) * 130 - b.vr * 11) * dt;
      b.r = max(0, b.r + b.vr * dt);
      b.drops.forEach((d) => { d.a += d.speed * dt; });
    }

    // your drop holds on to the last blob you touched, until it snaps
    const h = hand.blob;
    const stuck = hand.on && h && hypot(hx - h.x, hy - h.y) < h.r * 2.9;
    hand.r += ((stuck ? h.r * 0.42 : 0) - hand.r) * (1 - Math.exp(-dt * 8));
    if (hand.r < 1 && !stuck) hand.blob = null;
    if (mouth) mouth.age += dt;
  };

  const spot = new Float32Array(MAX * 3);
  const tint = new Float32Array(MAX * 3);

  const draw = () => {
    const box = tank.getBoundingClientRect();
    let n = 0;
    const put = (x, y, r, paint) => {
      spot.set([x, y, r], n * 3);
      tint.set(paint, n * 3);
      n++;
    };
    for (const b of blobs) {
      const x = b.x + box.left;
      const y = b.y + box.top;
      put(x, y, b.r, b.paint);
      for (const d of b.drops) {
        const out = b.r * (1.02 + 0.42 * sin(time * 0.5 + d.a * 1.3)); // in and out, so they join and let go
        put(x + cos(d.a) * out, y + sin(d.a) * out, b.r * d.r, b.paint);
      }
    }
    if (hand.blob) put(hand.x, hand.y, hand.r, hand.blob.paint);
    while (n < MAX) put(0, 0, 0, [0, 0, 0]);
    ride();

    gl.uniform2f(spots.size, canvas.width, canvas.height);
    gl.uniform1f(spots.ratio, canvas.width / innerWidth);
    gl.uniform1f(spots.time, time);
    gl.uniform3fv(spots.blob, spot);
    gl.uniform3fv(spots.paint, tint);
    if (mouth) {
      const t = min(mouth.age / 0.55, 1);
      const x = mouth.blob.x + box.left;
      const y = mouth.blob.y + box.top;
      const full = hypot(max(x, innerWidth - x), max(y, innerHeight - y)) * 1.15;
      gl.uniform3f(spots.mouth, x, y, mouth.blob.r * 0.9 + full * t * t * (3 - 2 * t));
      gl.uniform3fv(spots.mouthPaint, mouth.blob.paint);
    } else gl.uniform3f(spots.mouth, 0, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const fit = () => {
    const ratio = min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    gl.viewport(0, 0, canvas.width, canvas.height);
    place();
    if (still.matches) rest();
    draw();
  };

  let last = 0;
  let frame = 0;
  const loop = (now) => {
    const dt = min((now - last) / 1000, 1 / 30);
    last = now;
    step(dt);
    draw();
    frame = requestAnimationFrame(loop);
  };
  const start = () => {
    cancelAnimationFrame(frame);
    if (still.matches) { rest(); draw(); }
    else if (!document.hidden) frame = requestAnimationFrame(loop);
  };

  /* ---------- what it reacts to ---------- */

  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") Object.assign(hand, { x: e.clientX, y: e.clientY, on: true });
  });
  document.documentElement.addEventListener("pointerleave", () => { hand.on = false; });

  // open a page: its blob swallows this one first
  tank.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link || still.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (mouth) return;
    mouth = { blob: blobs.find((b) => b.el === link), age: 0 };
    document.body.classList.add("swallowing");
    setTimeout(() => { location.href = link.href; }, 560);
  });
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return; // came back with the back button
    mouth = null;
    document.body.classList.remove("swallowing");
    start();
  });

  document.documentElement.classList.add("gooey");
  fit();
  addEventListener("resize", fit);
  addEventListener("load", fit);
  addEventListener("scroll", () => { if (still.matches) draw(); }, { passive: true });
  new ResizeObserver(fit).observe(tank);
  document.fonts?.ready.then(fit);
  document.addEventListener("visibilitychange", start);
  still.addEventListener("change", start);
  start();
})();
