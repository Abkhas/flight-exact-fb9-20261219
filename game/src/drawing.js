// Canvas drawing primitives shared by every screen: cards, type fitting, key caps,
// stamps, avatars and the small vector icon set used on boards and feat grids.

import { PALETTE, FONTS, CARD_SHADOW } from './config.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const TAU = Math.PI * 2;
export const rad = (deg) => (deg * Math.PI) / 180;

export function roundRectPath(ctx, x, y, w, h, r = 6) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, fill) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRoundRect(ctx, x, y, w, h, r, stroke, lineWidth = 1) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function setFont(ctx, size, family = FONTS.ui, weight = 600, italic = false) {
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${family}`;
}

export function text(ctx, str, x, y, opts = {}) {
  const {
    size = 10,
    family = FONTS.ui,
    weight = 600,
    color = PALETTE.ink,
    align = 'left',
    baseline = 'alphabetic',
    italic = false,
    shadow = null,
    stroke = null,
    strokeWidth = 2,
    maxWidth = null,
    alpha = 1,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  let fs = size;
  setFont(ctx, fs, family, weight, italic);
  if (maxWidth) {
    const measured = ctx.measureText(String(str)).width;
    if (measured > maxWidth && measured > 0) {
      fs = Math.max(4, fs * (maxWidth / measured));
      setFont(ctx, fs, family, weight, italic);
    }
  }
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(String(str), x + 1.5, y + 1.5);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.lineJoin = 'round';
    ctx.strokeText(String(str), x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(String(str), x, y);
  ctx.restore();
  return fs;
}

export function measureText(ctx, str, size, family = FONTS.ui, weight = 600) {
  ctx.save();
  setFont(ctx, size, family, weight);
  const w = ctx.measureText(String(str)).width;
  ctx.restore();
  return w;
}

export function fitSize(ctx, str, maxWidth, baseSize, family = FONTS.ui, weight = 600, minSize = 5) {
  ctx.save();
  setFont(ctx, baseSize, family, weight);
  const measured = ctx.measureText(String(str)).width;
  ctx.restore();
  if (measured <= maxWidth || measured === 0) return baseSize;
  return Math.max(minSize, baseSize * (maxWidth / measured));
}

export function wrapText(ctx, str, x, y, maxWidth, lineHeight, opts = {}) {
  const words = String(str).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (measureText(ctx, test, opts.size ?? 10, opts.family ?? FONTS.ui, opts.weight ?? 600) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, opts));
  return lines.length;
}

export function paperCard(ctx, rect, opts = {}) {
  const { x, y, w, h } = rect;
  const {
    fill = PALETTE.paper,
    border = 'rgba(40, 32, 20, 0.35)',
    radius = 6,
    shadow = true,
    accent = null,
    accentSide = 'left',
    accentWidth = 4,
    grain = true,
    alpha = 1,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (shadow) {
    ctx.save();
    ctx.shadowColor = CARD_SHADOW;
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 4;
    fillRoundRect(ctx, x, y, w, h, radius, fill);
    ctx.restore();
  } else {
    fillRoundRect(ctx, x, y, w, h, radius, fill);
  }
  // Paper grain: a few faint horizontal fibres, deterministic from the card position.
  if (grain) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.strokeStyle = 'rgba(90, 70, 40, 0.055)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i += 1) {
      const yy = y + ((i * 37 + x * 3) % Math.max(1, h));
      ctx.beginPath();
      ctx.moveTo(x + ((i * 53) % 40), yy + 0.5);
      ctx.lineTo(x + w - ((i * 29) % 30), yy + 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (accent) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.fillStyle = accent;
    if (accentSide === 'left') ctx.fillRect(x, y, accentWidth, h);
    else if (accentSide === 'top') ctx.fillRect(x, y, w, accentWidth);
    else if (accentSide === 'right') ctx.fillRect(x + w - accentWidth, y, accentWidth, h);
    else ctx.fillRect(x, y + h - accentWidth, w, accentWidth);
    ctx.restore();
  }
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius, border, 1);
  ctx.restore();
}

export function darkCard(ctx, rect, opts = {}) {
  const { x, y, w, h } = rect;
  const {
    fill = 'rgba(8, 21, 33, 0.94)',
    border = 'rgba(255, 178, 62, 0.38)',
    radius = 6,
    shadow = true,
    accent = null,
    accentSide = 'top',
    accentWidth = 3,
    alpha = 1,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (shadow) {
    ctx.save();
    ctx.shadowColor = CARD_SHADOW;
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 4;
    fillRoundRect(ctx, x, y, w, h, radius, fill);
    ctx.restore();
  } else {
    fillRoundRect(ctx, x, y, w, h, radius, fill);
  }
  if (accent) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.fillStyle = accent;
    if (accentSide === 'left') ctx.fillRect(x, y, accentWidth, h);
    else if (accentSide === 'top') ctx.fillRect(x, y, w, accentWidth);
    else if (accentSide === 'right') ctx.fillRect(x + w - accentWidth, y, accentWidth, h);
    else ctx.fillRect(x, y + h - accentWidth, w, accentWidth);
    ctx.restore();
  }
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius, border, 1);
  ctx.restore();
}

export function tapeStrip(ctx, x, y, w, h, angle = -0.08) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(226, 208, 166, 0.72)';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = 'rgba(120, 100, 65, 0.25)';
  ctx.lineWidth = 0.7;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

export function drawCheckbox(ctx, x, y, size, checked, opts = {}) {
  const { color = PALETTE.amber, ink = PALETTE.ink, fill = 'rgba(255,255,255,0.25)' } = opts;
  ctx.save();
  fillRoundRect(ctx, x, y, size, size, 2, checked ? color : fill);
  strokeRoundRect(ctx, x + 0.5, y + 0.5, size - 1, size - 1, 2, checked ? '#7a4a12' : ink, 1);
  if (checked) {
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = Math.max(1.5, size * 0.16);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + size * 0.2, y + size * 0.52);
    ctx.lineTo(x + size * 0.43, y + size * 0.75);
    ctx.lineTo(x + size * 0.82, y + size * 0.24);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawKeyCap(ctx, label, x, y, opts = {}) {
  const {
    size = 7.5,
    color = PALETTE.cream,
    bg = 'rgba(255, 255, 255, 0.10)',
    border = 'rgba(242, 230, 201, 0.45)',
    padX = 4,
    height = 12,
    align = 'left',
  } = opts;
  ctx.save();
  setFont(ctx, size, FONTS.ui, 700);
  const tw = ctx.measureText(label).width;
  const w = tw + padX * 2;
  let bx = x;
  if (align === 'right') bx = x - w;
  else if (align === 'center') bx = x - w / 2;
  fillRoundRect(ctx, bx, y, w, height, 2.5, bg);
  strokeRoundRect(ctx, bx + 0.5, y + 0.5, w - 1, height - 1, 2.5, border, 0.8);
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + padX, y + height / 2 + 0.5);
  ctx.restore();
  return w;
}

export function drawPill(ctx, label, x, y, w, h, opts = {}) {
  const {
    fill = PALETTE.amber,
    color = PALETTE.ink,
    size = 9,
    family = FONTS.ui,
    weight = 800,
    border = null,
  } = opts;
  fillRoundRect(ctx, x, y, w, h, h / 2, fill);
  if (border) strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, h / 2, border, 1);
  text(ctx, label, x + w / 2, y + h / 2 + 0.5, {
    size,
    family,
    weight,
    color,
    align: 'center',
    baseline: 'middle',
    maxWidth: w - 8,
  });
}

export function drawStamp(ctx, label, x, y, opts = {}) {
  const {
    angle = -0.12,
    color = PALETTE.red,
    size = 18,
    family = FONTS.display,
    weight = 400,
    border = true,
    padX = 6,
    padY = 3,
    alpha = 0.9,
  } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha *= alpha;
  setFont(ctx, size, family, weight);
  const tw = ctx.measureText(label).width;
  const w = tw + padX * 2;
  const h = size + padY * 2;
  if (border) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, size * 0.09);
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 3);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

export function drawProgressBar(ctx, x, y, w, h, pct, opts = {}) {
  const {
    bg = 'rgba(255,255,255,0.12)',
    fill = PALETTE.amber,
    border = null,
    radius = h / 2,
  } = opts;
  fillRoundRect(ctx, x, y, w, h, radius, bg);
  const fw = Math.max(0, Math.min(1, pct)) * w;
  if (fw > 0.5) fillRoundRect(ctx, x, y, fw, h, Math.min(radius, fw / 2), fill);
  if (border) strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius, border, 0.8);
}

export function drawAvatar(ctx, cx, cy, r, kind = 'hanh') {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = kind === 'chu' ? '#3a4b56' : kind === 'linh' ? '#7a3a2a' : '#1f5a63';
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, TAU);
  ctx.clip();
  // shoulders
  ctx.fillStyle = kind === 'chu' ? '#c96a2e' : kind === 'linh' ? '#d9a441' : '#e8d8b4';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.92, r * 0.72, r * 0.55, 0, 0, TAU);
  ctx.fill();
  // face
  ctx.fillStyle = '#e7b58c';
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.05, r * 0.42, r * 0.5, 0, 0, TAU);
  ctx.fill();
  // hair / cap
  ctx.fillStyle = kind === 'chu' ? '#24323a' : kind === 'linh' ? '#1e1a18' : '#2a1d16';
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.22, r * 0.44, Math.PI, TAU);
  ctx.fill();
  if (kind === 'chu') {
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(cx - r * 0.5, cy - r * 0.5, r, r * 0.22);
    ctx.fillRect(cx - r * 0.32, cy - r * 0.72, r * 0.64, r * 0.26);
  } else if (kind === 'hanh') {
    ctx.strokeStyle = '#1f5a63';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.02, r * 0.58, -0.2, Math.PI + 0.2);
    ctx.stroke();
    ctx.fillStyle = '#1f5a63';
    ctx.fillRect(cx - r * 0.68, cy - r * 0.12, r * 0.16, r * 0.34);
    ctx.fillRect(cx + r * 0.52, cy - r * 0.12, r * 0.16, r * 0.34);
  }
  // eyes
  ctx.fillStyle = '#1a2430';
  ctx.beginPath();
  ctx.arc(cx - r * 0.16, cy - r * 0.04, r * 0.055, 0, TAU);
  ctx.arc(cx + r * 0.16, cy - r * 0.04, r * 0.055, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function formatScore(n) {
  return String(Math.max(0, Math.round(n))).padStart(6, '0');
}

export function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function formatLandfall(sec) {
  const s = Math.max(0, Math.ceil(sec));
  if (s >= 3600) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return formatClock(s);
}

export function formatMinSec(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function formatHMin(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h} H ${String(m).padStart(2, '0')} MIN`;
}

export function drawIcon(ctx, name, cx, cy, size, color = PALETTE.ink, opts = {}) {
  const s = size / 2;
  const lw = opts.lineWidth ?? Math.max(1.2, size * 0.12);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (pts, close = false) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px * s, py * s) : ctx.lineTo(px * s, py * s)));
    if (close) ctx.closePath();
    ctx.stroke();
  };
  switch (name) {
    case 'check':
      line([[-0.7, 0.05], [-0.2, 0.55], [0.75, -0.55]]);
      break;
    case 'narrows':
      line([[-0.8, 0.7], [-0.55, -0.55], [-0.15, 0.7]], true);
      line([[0.8, 0.7], [0.55, -0.55], [0.15, 0.7]], true);
      line([[-0.1, 0.25], [0.1, 0.25]]);
      break;
    case 'flare':
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * TAU;
        const r = i % 2 === 0 ? 0.85 : 0.32;
        const px = Math.cos(a) * r * s;
        const py = Math.sin(a) * r * s;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'medevac':
      ctx.fillRect(-0.22 * s, -0.75 * s, 0.44 * s, 1.5 * s);
      ctx.fillRect(-0.75 * s, -0.22 * s, 1.5 * s, 0.44 * s);
      break;
    case 'junk':
      line([[-0.7, 0.45], [0.75, 0.45], [0.45, 0.8], [-0.45, 0.8]], true);
      line([[0, 0.45], [0, -0.8]]);
      line([[0.05, -0.7], [0.55, -0.15], [0.05, -0.15]], true);
      break;
    case 'crate':
      ctx.strokeRect(-0.62 * s, -0.55 * s, 1.24 * s, 1.1 * s);
      line([[-0.62, -0.55], [0.62, 0.55]]);
      line([[0.62, -0.55], [-0.62, 0.55]]);
      break;
    case 'lighthouse':
      line([[-0.35, 0.8], [-0.2, -0.35], [0.2, -0.35], [0.35, 0.8]], true);
      ctx.fillRect(-0.28 * s, -0.68 * s, 0.56 * s, 0.33 * s);
      line([[0.28, -0.55], [0.95, -0.8]]);
      line([[0.28, -0.42], [0.95, -0.2]]);
      break;
    case 'arch':
      ctx.beginPath();
      ctx.moveTo(-0.8 * s, 0.75 * s);
      ctx.lineTo(-0.8 * s, -0.25 * s);
      ctx.quadraticCurveTo(-0.8 * s, -0.8 * s, 0, -0.8 * s);
      ctx.quadraticCurveTo(0.8 * s, -0.8 * s, 0.8 * s, -0.25 * s);
      ctx.lineTo(0.8 * s, 0.75 * s);
      ctx.lineTo(0.38 * s, 0.75 * s);
      ctx.lineTo(0.38 * s, -0.15 * s);
      ctx.quadraticCurveTo(0.38 * s, -0.42 * s, 0, -0.42 * s);
      ctx.quadraticCurveTo(-0.38 * s, -0.42 * s, -0.38 * s, -0.15 * s);
      ctx.lineTo(-0.38 * s, 0.75 * s);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'lastlight':
    case 'sun':
      ctx.beginPath();
      ctx.arc(0, 0, 0.38 * s, 0, TAU);
      ctx.fill();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * TAU;
        line([[Math.cos(a) * 0.58, Math.sin(a) * 0.58], [Math.cos(a) * 0.9, Math.sin(a) * 0.9]]);
      }
      break;
    case 'cloud':
      ctx.beginPath();
      ctx.arc(-0.38 * s, 0.05 * s, 0.34 * s, 0, TAU);
      ctx.arc(0, -0.2 * s, 0.44 * s, 0, TAU);
      ctx.arc(0.42 * s, 0.08 * s, 0.32 * s, 0, TAU);
      ctx.fill();
      ctx.fillRect(-0.55 * s, 0.08 * s, 1.0 * s, 0.3 * s);
      break;
    case 'gust':
      line([[-0.9, -0.35], [0.35, -0.35]]);
      ctx.beginPath();
      ctx.arc(0.35 * s, -0.58 * s, 0.23 * s, Math.PI * 0.5, Math.PI * 2.2);
      ctx.stroke();
      line([[-0.9, 0.05], [0.55, 0.05]]);
      ctx.beginPath();
      ctx.arc(0.55 * s, -0.12 * s, 0.17 * s, Math.PI * 0.5, Math.PI * 2.1);
      ctx.stroke();
      line([[-0.9, 0.45], [0.1, 0.45]]);
      break;
    case 'eyewall':
      ctx.beginPath();
      ctx.arc(-0.3 * s, -0.25 * s, 0.35 * s, 0, TAU);
      ctx.arc(0.12 * s, -0.42 * s, 0.4 * s, 0, TAU);
      ctx.arc(0.45 * s, -0.18 * s, 0.3 * s, 0, TAU);
      ctx.fill();
      ctx.fillRect(-0.55 * s, -0.25 * s, 1.0 * s, 0.3 * s);
      line([[0.1, 0.0], [-0.2, 0.45], [0.12, 0.45], [-0.12, 0.9]], false);
      break;
    case 'fuel':
      ctx.strokeRect(-0.45 * s, -0.65 * s, 0.9 * s, 1.3 * s);
      ctx.fillRect(-0.28 * s, -0.3 * s, 0.56 * s, 0.75 * s);
      line([[0.0, -0.65], [0.0, -0.9]]);
      break;
    case 'wrench':
      ctx.save();
      ctx.rotate(-0.7);
      ctx.fillRect(-0.1 * s, -0.15 * s, 0.2 * s, 1.0 * s);
      ctx.beginPath();
      ctx.arc(0, -0.45 * s, 0.36 * s, 0.45, Math.PI * 2 - 0.45);
      ctx.lineTo(0.0, -0.25 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    case 'refit':
      line([[-0.5, 0.7], [-0.5, -0.7], [0.5, -0.7], [0.5, 0.7]], true);
      line([[-0.5, 0.0], [0.5, 0.0]]);
      line([[-0.2, -0.35], [0.2, -0.35]]);
      break;
    case 'star':
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const a = -Math.PI / 2 + (i / 10) * TAU;
        const r = i % 2 === 0 ? 0.9 : 0.4;
        const px = Math.cos(a) * r * s;
        const py = Math.sin(a) * r * s;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'ring':
      ctx.beginPath();
      ctx.arc(0, 0, 0.72 * s, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 0.28 * s, 0, TAU);
      ctx.stroke();
      break;
    case 'rails':
      line([[-0.8, -0.4], [0.8, -0.4]]);
      line([[-0.8, 0.4], [0.8, 0.4]]);
      line([[-0.5, -0.75], [-0.5, 0.75]]);
      line([[0.0, -0.75], [0.0, 0.75]]);
      line([[0.5, -0.75], [0.5, 0.75]]);
      break;
    case 'turn':
      ctx.beginPath();
      ctx.arc(0, 0, 0.65 * s, -Math.PI * 0.8, Math.PI * 0.3);
      ctx.stroke();
      line([[0.0, -0.65], [0.25, -0.95], [-0.2, -0.95]], false);
      break;
    case 'feather':
      line([[0.0, 0.85], [0.0, -0.85]]);
      line([[0, -0.75], [0.55, -0.35], [0.15, -0.1], [0, -0.75]], true);
      line([[0, -0.4], [-0.5, -0.05], [-0.12, 0.15], [0, -0.4]], true);
      break;
    case 'home':
      line([[-0.85, 0.0], [0, -0.8], [0.85, 0.0]]);
      line([[-0.6, -0.1], [-0.6, 0.75], [0.6, 0.75], [0.6, -0.1]]);
      ctx.fillRect(-0.16 * s, 0.25 * s, 0.32 * s, 0.5 * s);
      break;
    case 'eye':
      ctx.beginPath();
      ctx.moveTo(-0.9 * s, 0);
      ctx.quadraticCurveTo(0, -0.75 * s, 0.9 * s, 0);
      ctx.quadraticCurveTo(0, 0.75 * s, -0.9 * s, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 0.28 * s, 0, TAU);
      ctx.fill();
      break;
    case 'wind':
      line([[-0.85, -0.35], [0.45, -0.35]]);
      ctx.beginPath();
      ctx.arc(0.45 * s, -0.55 * s, 0.2 * s, Math.PI * 0.5, Math.PI * 2.1);
      ctx.stroke();
      line([[-0.85, 0.15], [0.7, 0.15]]);
      line([[-0.85, 0.55], [0.15, 0.55]]);
      break;
    case 'wall':
      ctx.fillRect(-0.85 * s, -0.8 * s, 0.55 * s, 1.6 * s);
      line([[0.1, -0.55], [0.75, -0.55]]);
      line([[0.1, 0.0], [0.75, 0.0]]);
      line([[0.1, 0.55], [0.75, 0.55]]);
      break;
    case 'cross':
      line([[-0.65, -0.65], [0.65, 0.65]]);
      line([[0.65, -0.65], [-0.65, 0.65]]);
      break;
    case 'sail':
      line([[-0.7, 0.5], [0.75, 0.5], [0.45, 0.82], [-0.45, 0.82]], true);
      line([[0, 0.5], [0, -0.85]]);
      line([[0, -0.75], [0.6, -0.05], [0, -0.05]], true);
      break;
    case 'trophy':
      ctx.beginPath();
      ctx.moveTo(-0.5 * s, -0.75 * s);
      ctx.lineTo(0.5 * s, -0.75 * s);
      ctx.quadraticCurveTo(0.45 * s, 0.05 * s, 0, 0.15 * s);
      ctx.quadraticCurveTo(-0.45 * s, 0.05 * s, -0.5 * s, -0.75 * s);
      ctx.fill();
      ctx.fillRect(-0.1 * s, 0.1 * s, 0.2 * s, 0.45 * s);
      ctx.fillRect(-0.45 * s, 0.55 * s, 0.9 * s, 0.25 * s);
      break;
    case 'shield':
      line([[0, -0.85], [0.7, -0.55], [0.6, 0.25], [0, 0.85], [-0.6, 0.25], [-0.7, -0.55]], true);
      break;
    case 'speed':
      ctx.beginPath();
      ctx.arc(0, 0.15 * s, 0.75 * s, Math.PI, TAU);
      ctx.stroke();
      line([[0, 0.15], [0.45, -0.4]]);
      ctx.beginPath();
      ctx.arc(0, 0.15 * s, 0.12 * s, 0, TAU);
      ctx.fill();
      break;
    case 'anchor':
      ctx.beginPath();
      ctx.arc(0, -0.65 * s, 0.22 * s, 0, TAU);
      ctx.stroke();
      line([[0, -0.43], [0, 0.75]]);
      line([[-0.4, -0.2], [0.4, -0.2]]);
      ctx.beginPath();
      ctx.arc(0, 0.15 * s, 0.6 * s, 0.15, Math.PI - 0.15);
      ctx.stroke();
      break;
    case 'plane':
      line([[0, -0.85], [0.12, -0.3], [0.85, 0.2], [0.85, 0.4], [0.12, 0.15], [0.1, 0.6], [0.35, 0.82], [-0.35, 0.82], [-0.1, 0.6], [-0.12, 0.15], [-0.85, 0.4], [-0.85, 0.2], [-0.12, -0.3]], true);
      ctx.fill();
      break;
    case 'arrowDown':
      line([[-0.6, -0.2], [0, 0.55], [0.6, -0.2]]);
      line([[0, -0.75], [0, 0.55]]);
      break;
    case 'arrowRight':
      line([[-0.7, 0], [0.65, 0]]);
      line([[0.2, -0.45], [0.65, 0], [0.2, 0.45]]);
      break;
    case 'wave':
      ctx.beginPath();
      ctx.moveTo(-0.9 * s, 0.2 * s);
      ctx.quadraticCurveTo(-0.55 * s, -0.45 * s, -0.2 * s, 0.2 * s);
      ctx.quadraticCurveTo(0.15 * s, 0.75 * s, 0.5 * s, 0.1 * s);
      ctx.quadraticCurveTo(0.7 * s, -0.3 * s, 0.9 * s, 0.2 * s);
      ctx.stroke();
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, 0.55 * s, 0, TAU);
      ctx.stroke();
  }
  ctx.restore();
}

export function drawTape(ctx, x, y, w, h, opts = {}) {
  const { bg = 'rgba(6, 17, 28, 0.88)', border = 'rgba(242, 230, 201, 0.18)', radius = 4 } = opts;
  fillRoundRect(ctx, x, y, w, h, radius, bg);
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius, border, 0.8);
}

export function drawCornerBolts(ctx, rect, color = 'rgba(20, 28, 34, 0.35)') {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.fillStyle = color;
  [[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]].forEach(([bx, by]) => {
    ctx.beginPath();
    ctx.arc(bx, by, 1.4, 0, TAU);
    ctx.fill();
  });
  ctx.restore();
}

export function drawLightningBolt(ctx, x, y, scale, seed = 1, color = '#fff6cf', alpha = 1) {
  let s = seed * 9301 + 49297;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, 2.2 * scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 12 * scale;
  ctx.beginPath();
  let px = x;
  let py = y;
  ctx.moveTo(px, py);
  for (let i = 0; i < 7; i += 1) {
    px += (rnd() - 0.5) * 26 * scale;
    py += (14 + rnd() * 16) * scale;
    ctx.lineTo(px, py);
    if (i === 2 || i === 4) {
      ctx.moveTo(px, py);
      ctx.lineTo(px + (rnd() - 0.5) * 36 * scale, py + (10 + rnd() * 14) * scale);
      ctx.moveTo(px, py);
    }
  }
  ctx.stroke();
  ctx.restore();
}
