// The people and boats waiting in Ha Long Bay. Rescue counts are data, and the
// figures on the piers and junks are drawn waving from this cast.

import { PALETTE, FONTS } from './config.js';
import { TAU } from './drawing.js';

export const RESCUE_CAST = [
  { sortieId: 1, count: 0, names: [], label: 'Check ride' },
  { sortieId: 2, count: 0, names: [], label: 'The Narrows' },
  { sortieId: 3, count: 0, names: [], label: 'Storm warning' },
  { sortieId: 4, count: 1, names: ['Anh Minh (patient)'], label: 'Cua Van clinic' },
  { sortieId: 5, count: 2, names: ['Ba Sau', 'Nam (deckhand)'], label: 'Junk crew' },
  { sortieId: 6, count: 1, names: ['Co Lien (village elder)'], label: 'Floating village' },
  { sortieId: 7, count: 2, names: ['Keeper Tam', 'Keeper Ly'], label: 'Lighthouse keepers' },
  { sortieId: 8, count: 1, names: ['Bac Hoa (engineer)'], label: "Heaven's Gate" },
  { sortieId: 9, count: 2, names: ['Thuy', 'Tuan (last crew)'], label: 'Pier 3 crew' },
];

export function rescueForSortie(index) {
  return RESCUE_CAST[Math.max(0, Math.min(RESCUE_CAST.length - 1, index))];
}

export function totalRescueCast() {
  return RESCUE_CAST.reduce((sum, r) => sum + r.count, 0);
}

/** A small waving figure on a pier or junk. */
export function drawWavingFigure(ctx, x, y, scale = 1, t = 0, color = '#f2e6c9') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const wave = Math.sin(t * 4 + x * 0.1) * 0.35;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, -16, 3.2, 0, TAU);
  ctx.fill();
  ctx.fillRect(-2.4, -13, 4.8, 9);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -11);
  ctx.lineTo(7, -17 + wave * 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2, -11);
  ctx.lineTo(-5, -6);
  ctx.stroke();
  ctx.restore();
}

/** A stretcher being carried toward the hull. */
export function drawStretcher(ctx, x, y, scale = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#e8d8b4';
  ctx.fillRect(-18, -4, 36, 7);
  ctx.fillStyle = '#d9432f';
  ctx.fillRect(-18, -4, 36, 2);
  ctx.fillStyle = '#e7b58c';
  ctx.beginPath();
  ctx.arc(-12, -7, 3.2, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#c8d2d6';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-20, -1);
  ctx.lineTo(-26, -1);
  ctx.moveTo(20, -1);
  ctx.lineTo(26, -1);
  ctx.stroke();
  ctx.restore();
}

export function castLabel(index) {
  const r = rescueForSortie(index);
  return r.count > 0 ? `${r.label}: ${r.names.join(', ')}` : r.label;
}
