// Crew voices and the mechanic figure. Chu Tu's quote is chosen from the actual
// airframe and fuel state, never a fixed caption.

import { PALETTE, FONTS } from './config.js';
import { drawAvatar, text, fillRoundRect, strokeRoundRect, TAU } from './drawing.js';

export const CREW = [
  { id: 'linh', name: 'LINH', role: 'PILOT, HAI AU 07', avatar: 'linh' },
  { id: 'hanh', name: 'HANH', role: 'HARBOUR RADIO', avatar: 'hanh' },
  { id: 'chu', name: 'CHU TU', role: 'CHIEF MECHANIC', avatar: 'chu' },
  { id: 'basau', name: 'BA SAU', role: 'JUNK CAPTAIN', avatar: 'basau' },
];

export function mechanicQuote(session) {
  const d = session.damage ?? {};
  const fuelPct = session.fuelPct ?? 1;
  const floatLow = (d.leftFloat ?? 100) < 65;
  const hullLow = (d.hull ?? 100) < 80;
  const fuelLow = fuelPct < 0.45;
  if (floatLow && fuelLow) {
    return 'I can fill the tanks or patch the left float, Linh. Not both - the sky won\'t wait.';
  }
  if (floatLow) {
    return 'That left float is bent, Linh. Let me patch it before the next water landing.';
  }
  if (hullLow) {
    return 'The hull is weeping at the chine. Patch it now or fly her gentle.';
  }
  if (fuelLow) {
    return 'Tanks are low. Fill them or fly the next leg lean and hope the wind is kind.';
  }
  return 'She is tired but she will fly. Pick one, Linh - the wall is moving.';
}

export function mechanicPortrait(ctx, cx, cy, r) {
  drawAvatar(ctx, cx, cy, r, 'chu');
}

/** Vector mechanic figure for the dusk ramp scene. */
export function drawMechanicFigure(ctx, x, y, scale = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 26, 7, 0, 0, TAU);
  ctx.fill();
  // legs / overalls
  ctx.fillStyle = '#23343f';
  ctx.beginPath();
  ctx.moveTo(-12, -42);
  ctx.lineTo(12, -42);
  ctx.lineTo(15, -2);
  ctx.lineTo(5, -2);
  ctx.lineTo(0, -28);
  ctx.lineTo(-5, -2);
  ctx.lineTo(-15, -2);
  ctx.closePath();
  ctx.fill();
  // boots
  ctx.fillStyle = '#141b20';
  ctx.fillRect(-17, -4, 13, 5);
  ctx.fillRect(4, -4, 13, 5);
  // torso
  ctx.fillStyle = '#c96a2e';
  ctx.beginPath();
  ctx.moveTo(-16, -74);
  ctx.quadraticCurveTo(0, -82, 16, -74);
  ctx.lineTo(13, -40);
  ctx.lineTo(-13, -40);
  ctx.closePath();
  ctx.fill();
  // overall bib
  ctx.fillStyle = '#2c4a58';
  ctx.fillRect(-9, -66, 18, 24);
  // arms
  ctx.strokeStyle = '#c96a2e';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const wave = Math.sin(t * 2.2) * 0.08;
  ctx.beginPath();
  ctx.moveTo(-14, -68);
  ctx.lineTo(-25, -48);
  ctx.lineTo(-22, -34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, -68);
  ctx.lineTo(27, -58 + wave * 20);
  ctx.lineTo(34, -72 + wave * 30);
  ctx.stroke();
  // wrench in right hand
  ctx.save();
  ctx.translate(35, -76 + wave * 30);
  ctx.rotate(-0.5 + wave);
  ctx.fillStyle = '#b8c2c6';
  ctx.fillRect(-2, -2, 4, 22);
  ctx.beginPath();
  ctx.arc(0, -4, 6, 0.4, Math.PI * 2 - 0.4);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // head
  ctx.fillStyle = '#e7b58c';
  ctx.beginPath();
  ctx.arc(0, -86, 11, 0, TAU);
  ctx.fill();
  // cap
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(0, -90, 11.5, Math.PI, TAU);
  ctx.fill();
  ctx.fillRect(-12, -92, 24, 4);
  ctx.fillStyle = '#b7852f';
  ctx.fillRect(4, -91, 12, 3);
  // moustache
  ctx.strokeStyle = '#2a1d16';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-5, -82);
  ctx.quadraticCurveTo(0, -79, 5, -82);
  ctx.stroke();
  ctx.restore();
}

/** Tool stand and fuel drums beside the ramp. */
export function drawToolStand(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 34, 8, 0, 0, TAU);
  ctx.fill();
  // legs
  ctx.strokeStyle = '#2b3d48';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-18, -52);
  ctx.moveTo(22, 0);
  ctx.lineTo(18, -52);
  ctx.stroke();
  // top box
  ctx.fillStyle = '#b23a2a';
  ctx.fillRect(-28, -72, 56, 22);
  ctx.fillStyle = '#8f241c';
  ctx.fillRect(-28, -54, 56, 4);
  ctx.fillStyle = '#e8d8b4';
  ctx.fillRect(-24, -68, 20, 4);
  // tools
  ctx.strokeStyle = '#c8d2d6';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-12, -72);
  ctx.lineTo(-16, -92);
  ctx.moveTo(4, -72);
  ctx.lineTo(8, -90);
  ctx.moveTo(16, -72);
  ctx.lineTo(24, -86);
  ctx.stroke();
  // fuel drum
  ctx.fillStyle = '#3c6e78';
  ctx.fillRect(26, -34, 22, 34);
  ctx.fillStyle = '#2b555d';
  ctx.fillRect(26, -26, 22, 3);
  ctx.fillRect(26, -14, 22, 3);
  ctx.restore();
}

export function drawMechanicCard(ctx, rect, session, t = 0) {
  const { x, y, w, h } = rect;
  fillRoundRect(ctx, x, y, w, h, 6, 'rgba(8, 21, 33, 0.92)');
  strokeRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 6, 'rgba(255, 178, 62, 0.45)', 1);
  drawAvatar(ctx, x + 28, y + 30, 20, 'chu');
  text(ctx, 'CHU TU - CHIEF MECHANIC', x + 56, y + 18, { size: 9, color: PALETTE.amber, weight: 800 });
  text(ctx, `"${mechanicQuote(session)}"`, x + 56, y + 34, {
    size: 10.5,
    family: FONTS.serif,
    weight: 400,
    italic: true,
    color: PALETTE.cream,
    maxWidth: w - 66,
  });
  // second line if wrapped
  const q = mechanicQuote(session);
  if (q.length > 48) {
    const words = q.split(' ');
    let line1 = '';
    let split = 0;
    for (let i = 0; i < words.length; i += 1) {
      if ((line1 + ' ' + words[i]).trim().length > 48) break;
      line1 = (line1 + ' ' + words[i]).trim();
      split = i + 1;
    }
    if (split < words.length) {
      text(ctx, words.slice(split).join(' '), x + 56, y + 47, {
        size: 10.5,
        family: FONTS.serif,
        weight: 400,
        italic: true,
        color: PALETTE.cream,
        maxWidth: w - 66,
      });
    }
  }
}
