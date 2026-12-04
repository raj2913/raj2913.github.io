import * as THREE from "three";

// Everything on the floor is drawn here with 2D canvas calls (cheap: a few thousand strokes, no per-pixel work).
// The floor plane is 30 × 17 m: a 28 × 15 m court plus a metre of apron.
export const FLOOR = { w: 30, h: 17 };
const BASKET_X = 14 - 1.575;

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  // Work in metres, origin at centre court, +z down the canvas.
  ctx.setTransform(w / FLOOR.w, 0, 0, h / FLOOR.h, w / 2, h / 2);
  return { c, ctx, px: FLOOR.w / w };
}

function tex(c: HTMLCanvasElement, color = false) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Maple strips under arena varnish, darker apron, a painted key and a centre-court monogram.
export function woodTexture() {
  const { c, ctx, px } = canvas(2048, 1160);
  const r = rng(7);
  ctx.fillStyle = "#6b3f1f";
  ctx.fillRect(-15, -8.5, 30, 17);
  const strip = 0.12;
  for (let z = -8.5; z < 8.5; z += strip) {
    let x = -15 - r() * 3;
    while (x < 15) {
      const len = 1.5 + r() * 3.5;
      const l = 30 + r() * 14;
      ctx.fillStyle = `hsl(${24 + r() * 6} ${48 + r() * 12}% ${l}%)`;
      ctx.fillRect(x, z, len, strip - px);
      // Grain
      ctx.strokeStyle = `rgba(60,28,8,${0.08 + r() * 0.12})`;
      ctx.lineWidth = px;
      for (let g = 0; g < 3; g++) {
        const gz = z + r() * strip;
        ctx.beginPath();
        ctx.moveTo(x, gz);
        ctx.bezierCurveTo(x + len * 0.3, gz + (r() - 0.5) * 0.03, x + len * 0.6, gz + (r() - 0.5) * 0.03, x + len, gz);
        ctx.stroke();
      }
      x += len;
    }
  }
  // Apron and paint
  ctx.fillStyle = "rgba(10,6,4,0.55)";
  ctx.fillRect(-15, -8.5, 30, 1);
  ctx.fillRect(-15, 7.5, 30, 1);
  ctx.fillRect(-15, -7.5, 1, 15);
  ctx.fillRect(14, -7.5, 1, 15);
  ctx.fillStyle = "rgba(255,90,31,0.32)";
  for (const s of [-1, 1]) ctx.fillRect(s > 0 ? 14 - 5.8 : -14, -2.45, 5.8, 4.9);
  // Centre circle and monogram
  ctx.fillStyle = "rgba(255,90,31,0.22)";
  ctx.beginPath();
  ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.scale(px * 2.2, px * 2.2);
  ctx.fillStyle = "rgba(20,10,6,0.55)";
  ctx.font = "900 120px Archivo, Impact, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RV", 0, 4);
  ctx.restore();
  return tex(c, true);
}

function courtPath(ctx: CanvasRenderingContext2D) {
  ctx.strokeRect(-14, -7.5, 28, 15);
  ctx.beginPath();
  ctx.moveTo(0, -7.5);
  ctx.lineTo(0, 7.5);
  ctx.stroke();
  for (const r of [1.8, 0.6]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const s of [-1, 1]) {
    const bx = s * BASKET_X;
    ctx.strokeRect(s > 0 ? 14 - 5.8 : -14, -2.45, 5.8, 4.9);
    ctx.beginPath();
    ctx.arc(s * (14 - 5.8), 0, 1.8, 0, Math.PI * 2);
    ctx.stroke();
    // Three-point line: straight from the baseline, then the arc around the basket.
    const dx = Math.sqrt(6.75 ** 2 - 6.6 ** 2);
    const a = Math.atan2(6.6, -s * dx);
    ctx.beginPath();
    ctx.moveTo(s * 14, -6.6);
    ctx.lineTo(bx - s * dx, -6.6);
    if (s > 0) ctx.arc(bx, 0, 6.75, -a, a, true);
    else ctx.arc(bx, 0, 6.75, -a, a, false);
    ctx.lineTo(s * 14, 6.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx, 0, 1.25, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    ctx.stroke();
  }
}

// White court markings on transparent.
export function linesTexture() {
  const { c, ctx, px } = canvas(2048, 1160);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = px * 4;
  courtPath(ctx);
  return tex(c);
}

// The same floor rewired as a circuit board: chips where the circles and keys were, traces running out of them.
export function circuitTexture() {
  const { c, ctx, px } = canvas(2048, 1160);
  const r = rng(11);
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  ctx.lineWidth = px * 3.5;
  ctx.lineJoin = "round";
  const chip = (x: number, z: number, w: number, h: number) => {
    ctx.strokeRect(x - w / 2, z - h / 2, w, h);
    ctx.strokeRect(x - w / 2 + 0.25, z - h / 2 + 0.25, w - 0.5, h - 0.5);
    for (let i = 0.4; i < w - 0.2; i += 0.4) {
      ctx.fillRect(x - w / 2 + i - 0.06, z - h / 2 - 0.3, 0.12, 0.3);
      ctx.fillRect(x - w / 2 + i - 0.06, z + h / 2, 0.12, 0.3);
    }
    for (let i = 0.4; i < h - 0.2; i += 0.4) {
      ctx.fillRect(x - w / 2 - 0.3, z - h / 2 + i - 0.06, 0.3, 0.12);
      ctx.fillRect(x + w / 2, z - h / 2 + i - 0.06, 0.3, 0.12);
    }
  };
  chip(0, 0, 3.2, 3.2);
  chip(-11.1, 0, 4, 4.9);
  chip(11.1, 0, 4, 4.9);
  // Traces: snapped random walks with 45° bends, ending on a pad.
  const starts: [number, number][] = [];
  for (let i = -1.2; i <= 1.2; i += 0.4) starts.push([i, -1.9], [i, 1.9], [-1.9, i], [1.9, i]);
  for (const s of [-1, 1]) for (let i = -2.2; i <= 2.2; i += 0.4) starts.push([s * 8.8, i], [s * (11.1 + (r() - 0.5) * 3), s * 2.8 * (r() > 0.5 ? 1 : -1)]);
  for (const [sx, sz] of starts) {
    let x = sx, z = sz;
    let dx = Math.abs(sx) > Math.abs(sz) ? Math.sign(sx) : 0;
    let dz = dx === 0 ? Math.sign(sz) || 1 : 0;
    ctx.beginPath();
    ctx.moveTo(x, z);
    const steps = 2 + Math.floor(r() * 4);
    for (let k = 0; k < steps; k++) {
      const len = 0.6 + r() * 2.6;
      x += dx * len;
      z += dz * len;
      if (Math.abs(x) > 14.2 || Math.abs(z) > 7.7) break;
      ctx.lineTo(x, z);
      // Bend 45°, then turn.
      const turn = r() > 0.5 ? 1 : -1;
      const ndx = dx === 0 ? turn : 0, ndz = dz === 0 ? turn : 0;
      const d = 0.3 + r() * 0.5;
      x += (dx + ndx) * d;
      z += (dz + ndz) * d;
      ctx.lineTo(x, z);
      if (r() > 0.4) {
        dx = ndx;
        dz = ndz;
      }
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, z, 0.14, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeRect(-14, -7.5, 28, 15);
  return tex(c);
}
