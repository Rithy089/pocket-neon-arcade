import type { BossEntity, Brick, CambodiaLandmarkId, Paddle } from '../types/game';

/** Draw a classic Khmer lotus-bud prang tower (Angkor Wat / Bayon / Banteay Srei). */
function drawLotusPrang(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  baseWidth: number,
  height: number,
  tiers: number,
  fill: string,
  stroke: string
) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.25;

  const tierHeight = height / (tiers + 1.4);
  let y = baseY;

  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    // Lotus-bud curve: swells gently at lower tiers then tapers gracefully
    const widthFactor = Math.pow(1 - t * 0.78, 1.15);
    const w = Math.max(6, baseWidth * widthFactor);
    const h = tierHeight * (1 - t * 0.14);

    ctx.beginPath();
    ctx.moveTo(centerX - w / 2, y);
    ctx.lineTo(centerX - w * 0.44, y - h);
    ctx.lineTo(centerX + w * 0.44, y - h);
    ctx.lineTo(centerX + w / 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small decorative corner antefixes (Khmer stepped ledges)
    if (i < tiers - 1) {
      ctx.beginPath();
      ctx.moveTo(centerX - w * 0.54, y - h * 0.2);
      ctx.lineTo(centerX - w * 0.45, y - h * 0.65);
      ctx.moveTo(centerX + w * 0.54, y - h * 0.2);
      ctx.lineTo(centerX + w * 0.45, y - h * 0.65);
      ctx.stroke();
    }

    y -= h;
  }

  // Pointed spire finial (kalasa)
  const finialH = tierHeight * 1.45;
  ctx.beginPath();
  ctx.moveTo(centerX - 4.5, y);
  ctx.lineTo(centerX, y - finialH);
  ctx.lineTo(centerX + 4.5, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** Draw subtle glowing floating Khmer sky lanterns / fireflies. */
function drawFloatingLanterns(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  color: string,
  count = 10
) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 97.31;
    const x = ((seed * 3.7) % (width - 60)) + 30 + Math.sin(timeSec * 0.7 + i) * 14;
    const y = height - (((timeSec * (14 + (i % 4) * 5) + seed * 5.3) % (height * 0.68)) + 90);
    const pulse = 0.22 + 0.16 * Math.sin(timeSec * 2.2 + i * 1.3);

    ctx.fillStyle = color;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(x, y, 2.2 + (i % 2), 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = pulse * 0.45;
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw horizontal shimmering neon reflection bands in water / moat. */
function drawWaterReflections(
  ctx: CanvasRenderingContext2D,
  width: number,
  waterTopY: number,
  waterHeight: number,
  timeSec: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let row = 0; row < 7; row++) {
    const y = waterTopY + 8 + row * (waterHeight / 7.5);
    const waveOffset = Math.sin(timeSec * 1.8 + row * 0.9) * 14;
    const span = width * (0.62 - row * 0.05);
    ctx.globalAlpha = Math.max(0.05, 0.22 - row * 0.024);
    ctx.beginPath();
    ctx.moveTo(width / 2 - span / 2 + waveOffset, y);
    ctx.lineTo(width / 2 + span / 2 + waveOffset, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Draw glowing neon-architectural Cambodian landmarks behind the arena grid. */
export function drawCambodiaBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  landmarkId: CambodiaLandmarkId,
  timeSec: number,
  isOverdrive: boolean,
  glow: (amount: number) => number
) {
  ctx.save();

  const horizonY = height - 118;
  const cx = width / 2;

  const goldStroke = isOverdrive ? 'rgba(255, 230, 0, 0.42)' : 'rgba(245, 184, 46, 0.30)';
  const goldFill = isOverdrive ? 'rgba(255, 210, 40, 0.09)' : 'rgba(245, 184, 46, 0.065)';
  const cyanStroke = 'rgba(0, 240, 255, 0.26)';
  const cyanFill = 'rgba(0, 240, 255, 0.05)';
  const crimsonStroke = 'rgba(255, 46, 122, 0.30)';
  const crimsonFill = 'rgba(255, 46, 122, 0.065)';

  // Subtle celestial sun/moon halo behind the landmark
  ctx.save();
  const haloColor =
    landmarkId === 'angkorGuardian'
      ? 'rgba(255, 30, 66, 0.14)'
      : landmarkId === 'phnomPenh'
      ? 'rgba(0, 240, 255, 0.11)'
      : landmarkId === 'banteaySrei'
      ? 'rgba(255, 90, 150, 0.12)'
      : 'rgba(245, 184, 46, 0.12)';
  ctx.fillStyle = haloColor;
  ctx.beginPath();
  ctx.arc(cx, horizonY - 96, 118 + Math.sin(timeSec * 0.9) * 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = landmarkId === 'phnomPenh' ? cyanStroke : goldStroke;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, horizonY - 96, 134, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (landmarkId === 'angkorWat' || landmarkId === 'angkorGuardian') {
    const stroke = landmarkId === 'angkorGuardian' ? crimsonStroke : goldStroke;
    const fill = landmarkId === 'angkorGuardian' ? crimsonFill : goldFill;

    // Sacred radial mandala rings for Boss arena
    if (landmarkId === 'angkorGuardian') {
      ctx.save();
      ctx.translate(cx, horizonY - 125);
      ctx.rotate(timeSec * 0.2);
      ctx.strokeStyle = 'rgba(245, 184, 46, 0.22)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.strokeRect(-64, -64, 128, 128);
      }
      ctx.restore();
    }

    // Angkor Wat iconic 5 lotus-bud prangs (outer, inner, central)
    ctx.shadowColor = landmarkId === 'angkorGuardian' ? '#ff2e7a' : '#f5b82e';
    ctx.shadowBlur = glow(8);

    // Outer flanking towers
    drawLotusPrang(ctx, cx - 188, horizonY - 26, 40, 96, 5, fill, stroke);
    drawLotusPrang(ctx, cx + 188, horizonY - 26, 40, 96, 5, fill, stroke);

    // Mid flanking towers
    drawLotusPrang(ctx, cx - 104, horizonY - 38, 52, 138, 6, fill, stroke);
    drawLotusPrang(ctx, cx + 104, horizonY - 38, 52, 138, 6, fill, stroke);

    // Tall central lotus prang
    drawLotusPrang(ctx, cx, horizonY - 44, 68, 192, 7, fill, stroke);

    // Upper & Lower stepped Khmer galleries
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.4;
    ctx.fillRect(cx - 216, horizonY - 38, 432, 16);
    ctx.strokeRect(cx - 216, horizonY - 38, 432, 16);

    ctx.fillRect(cx - 252, horizonY - 22, 504, 22);
    ctx.strokeRect(cx - 252, horizonY - 22, 504, 22);

    // Colonnade pillars & central gateway arch
    ctx.beginPath();
    for (let px = cx - 236; px <= cx + 236; px += 22) {
      if (Math.abs(px - cx) < 20) continue;
      ctx.moveTo(px, horizonY - 22);
      ctx.lineTo(px, horizonY);
    }
    ctx.stroke();

    // Central Gopura archway
    ctx.fillStyle = 'rgba(255, 220, 120, 0.14)';
    ctx.beginPath();
    ctx.moveTo(cx - 16, horizonY);
    ctx.lineTo(cx - 16, horizonY - 26);
    ctx.lineTo(cx, horizonY - 36);
    ctx.lineTo(cx + 16, horizonY - 26);
    ctx.lineTo(cx + 16, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Reflection moat silhouette below horizon
    ctx.shadowBlur = 0;
    ctx.strokeStyle = cyanStroke;
    ctx.beginPath();
    ctx.moveTo(22, horizonY + 2);
    ctx.lineTo(width - 22, horizonY + 2);
    ctx.stroke();

    // Inverted faint reflection of the 5 towers
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.translate(0, horizonY * 2 + 4);
    ctx.scale(1, -0.42);
    drawLotusPrang(ctx, cx - 104, horizonY - 38, 52, 138, 4, cyanFill, cyanStroke);
    drawLotusPrang(ctx, cx + 104, horizonY - 38, 52, 138, 4, cyanFill, cyanStroke);
    drawLotusPrang(ctx, cx, horizonY - 44, 68, 192, 5, cyanFill, cyanStroke);
    ctx.restore();

    drawWaterReflections(ctx, width, horizonY + 4, 72, timeSec, cyanStroke);
    drawFloatingLanterns(ctx, width, height, timeSec, '#f5b82e', 10);
  } else if (landmarkId === 'bayon') {
    ctx.shadowColor = '#2ee6b8';
    ctx.shadowBlur = glow(7);
    const stoneFill = 'rgba(46, 230, 184, 0.06)';
    const stoneStroke = 'rgba(46, 230, 184, 0.30)';

    // Bayon clustered stone face-towers
    const towers = [
      { dx: -205, w: 46, h: 112 },
      { dx: -125, w: 54, h: 146 },
      { dx: -52, w: 50, h: 130 },
      { dx: 0, w: 72, h: 184 },
      { dx: 52, w: 50, h: 130 },
      { dx: 125, w: 54, h: 146 },
      { dx: 205, w: 46, h: 112 },
    ];

    towers.forEach((t, idx) => {
      const tx = cx + t.dx;
      drawLotusPrang(ctx, tx, horizonY - 24, t.w, t.h, 5, stoneFill, idx === 3 ? goldStroke : stoneStroke);

      // Serene carved Bayon face motif on primary towers
      if (idx === 1 || idx === 3 || idx === 5) {
        const faceY = horizonY - 24 - t.h * 0.42;
        const faceW = t.w * 0.26;
        ctx.save();
        ctx.strokeStyle = idx === 3 ? 'rgba(245, 184, 46, 0.45)' : 'rgba(46, 230, 184, 0.35)';
        ctx.lineWidth = 1.2;
        // Crown brow line
        ctx.beginPath();
        ctx.moveTo(tx - faceW, faceY - 8);
        ctx.lineTo(tx, faceY - 12);
        ctx.lineTo(tx + faceW, faceY - 8);
        // Calm half-closed eyes
        ctx.moveTo(tx - faceW * 0.75, faceY - 1);
        ctx.lineTo(tx - faceW * 0.2, faceY - 1);
        ctx.moveTo(tx + faceW * 0.2, faceY - 1);
        ctx.lineTo(tx + faceW * 0.75, faceY - 1);
        // Nose & gentle Bayon smile
        ctx.moveTo(tx, faceY - 4);
        ctx.lineTo(tx, faceY + 5);
        ctx.moveTo(tx - faceW * 0.5, faceY + 10);
        ctx.quadraticCurveTo(tx, faceY + 14, tx + faceW * 0.5, faceY + 10);
        ctx.stroke();
        ctx.restore();
      }
    });

    // Stepped Bayon temple plinth
    ctx.fillStyle = stoneFill;
    ctx.strokeStyle = stoneStroke;
    ctx.fillRect(cx - 246, horizonY - 24, 492, 24);
    ctx.strokeRect(cx - 246, horizonY - 24, 492, 24);

    drawFloatingLanterns(ctx, width, height, timeSec, '#2ee6b8', 9);
  } else if (landmarkId === 'independence') {
    // Vimean Ekareach (Independence Monument, Phnom Penh)
    ctx.shadowColor = '#ff2e7a';
    ctx.shadowBlur = glow(8);

    // Subtle distant Phnom Penh silhouette behind the roundabout
    ctx.fillStyle = 'rgba(0, 240, 255, 0.035)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
    ctx.lineWidth = 1;
    const bgTowers = [
      { x: 42, w: 38, h: 110 },
      { x: 88, w: 48, h: 145 },
      { x: 148, w: 34, h: 92 },
      { x: 458, w: 42, h: 120 },
      { x: 510, w: 54, h: 156 },
      { x: 572, w: 34, h: 98 },
    ];
    bgTowers.forEach((b) => {
      ctx.fillRect(b.x, horizonY - b.h, b.w, b.h);
      ctx.strokeRect(b.x, horizonY - b.h, b.w, b.h);
    });

    // Stepped monumental base platform
    ctx.fillStyle = crimsonFill;
    ctx.strokeStyle = crimsonStroke;
    ctx.lineWidth = 1.5;
    ctx.fillRect(cx - 118, horizonY - 14, 236, 14);
    ctx.strokeRect(cx - 118, horizonY - 14, 236, 14);
    ctx.fillRect(cx - 92, horizonY - 28, 184, 14);
    ctx.strokeRect(cx - 92, horizonY - 28, 184, 14);

    // Main arched pedestal of Vimean Ekareach
    ctx.fillRect(cx - 64, horizonY - 78, 128, 50);
    ctx.strokeRect(cx - 64, horizonY - 78, 128, 50);

    // Glowing inner sanctuary arch
    ctx.fillStyle = goldFill;
    ctx.strokeStyle = goldStroke;
    ctx.beginPath();
    ctx.moveTo(cx - 22, horizonY - 28);
    ctx.lineTo(cx - 22, horizonY - 58);
    ctx.lineTo(cx, horizonY - 70);
    ctx.lineTo(cx + 22, horizonY - 58);
    ctx.lineTo(cx + 22, horizonY - 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 5 stacked flared Khmer lotus-stupa eaves
    let tierY = horizonY - 78;
    const widths = [132, 108, 84, 62, 40];
    const heights = [24, 22, 20, 18, 16];
    for (let i = 0; i < widths.length; i++) {
      const w = widths[i];
      const h = heights[i];
      ctx.fillStyle = i % 2 === 0 ? crimsonFill : goldFill;
      ctx.strokeStyle = i % 2 === 0 ? crimsonStroke : goldStroke;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.56, tierY);
      ctx.lineTo(cx - w * 0.42, tierY - h);
      ctx.lineTo(cx + w * 0.42, tierY - h);
      ctx.lineTo(cx + w * 0.56, tierY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      tierY -= h;
    }

    // Lotus bud spire peak
    ctx.beginPath();
    ctx.moveTo(cx - 9, tierY);
    ctx.lineTo(cx, tierY - 38);
    ctx.lineTo(cx + 9, tierY);
    ctx.closePath();
    ctx.fillStyle = goldFill;
    ctx.strokeStyle = goldStroke;
    ctx.fill();
    ctx.stroke();

    drawWaterReflections(ctx, width, horizonY + 8, 56, timeSec, crimsonStroke);
    drawFloatingLanterns(ctx, width, height, timeSec, '#ff2e7a', 10);
  } else if (landmarkId === 'royalPalace') {
    // Royal Palace Chaktomuk — Soaring multi-tiered gilded roofs & chofa finials
    ctx.shadowColor = '#f5b82e';
    ctx.shadowBlur = glow(8);

    const drawKhmerRoof = (rx: number, baseY: number, span: number, roofH: number) => {
      ctx.fillStyle = goldFill;
      ctx.strokeStyle = goldStroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      // Swept concave Khmer eaves with curved chofa tips
      ctx.moveTo(rx - span / 2 - 10, baseY - 6);
      ctx.quadraticCurveTo(rx - span * 0.24, baseY - roofH * 0.25, rx, baseY - roofH);
      ctx.quadraticCurveTo(rx + span * 0.24, baseY - roofH * 0.25, rx + span / 2 + 10, baseY - 6);
      ctx.lineTo(rx + span / 2, baseY);
      ctx.lineTo(rx - span / 2, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    // Flanking pavilions
    [-168, 168].forEach((offset) => {
      const px = cx + offset;
      ctx.fillStyle = crimsonFill;
      ctx.strokeStyle = goldStroke;
      ctx.fillRect(px - 52, horizonY - 46, 104, 46);
      ctx.strokeRect(px - 52, horizonY - 46, 104, 46);
      drawKhmerRoof(px, horizonY - 46, 118, 34);
      drawKhmerRoof(px, horizonY - 72, 74, 28);
    });

    // Central Throne Hall (Preah Tineang Tevea Vinichhay)
    ctx.fillStyle = crimsonFill;
    ctx.strokeStyle = goldStroke;
    ctx.fillRect(cx - 88, horizonY - 58, 176, 58);
    ctx.strokeRect(cx - 88, horizonY - 58, 176, 58);

    // Ornate palace wall windows
    for (let wx = cx - 64; wx <= cx + 64; wx += 32) {
      ctx.strokeRect(wx - 7, horizonY - 40, 14, 24);
    }

    drawKhmerRoof(cx, horizonY - 58, 200, 40);
    drawKhmerRoof(cx, horizonY - 88, 134, 34);
    drawKhmerRoof(cx, horizonY - 114, 78, 28);

    // Tall Royal Throne Hall golden spire
    drawLotusPrang(ctx, cx, horizonY - 134, 28, 86, 5, goldFill, goldStroke);

    drawWaterReflections(ctx, width, horizonY + 4, 62, timeSec, goldStroke);
    drawFloatingLanterns(ctx, width, height, timeSec, '#ffd166', 11);
  } else if (landmarkId === 'phnomPenh') {
    // Modern Phnom Penh Skyline — Vattanac Capital Dragon Tower + Mekong Skyscrapers
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = glow(8);

    // 1. Vattanac Capital Tower (Iconic sweeping dragon-back silhouette on left)
    ctx.fillStyle = cyanFill;
    ctx.strokeStyle = cyanStroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(76, horizonY);
    ctx.lineTo(76, horizonY - 196);
    ctx.quadraticCurveTo(108, horizonY - 222, 136, horizonY - 178);
    ctx.quadraticCurveTo(154, horizonY - 142, 146, horizonY - 82);
    ctx.lineTo(176, horizonY - 58);
    ctx.lineTo(176, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Diagonal neon facade lines on Vattanac Tower
    ctx.beginPath();
    for (let vy = horizonY - 180; vy < horizonY - 16; vy += 18) {
      ctx.moveTo(82, vy);
      ctx.lineTo(132, vy + 12);
    }
    ctx.stroke();

    // 2. Canadia & Midtown Skyscrapers
    const buildings = [
      { x: 194, w: 54, h: 152, stroke: goldStroke, fill: goldFill },
      { x: 262, w: 62, h: 186, stroke: cyanStroke, fill: cyanFill },
      { x: 336, w: 46, h: 132, stroke: crimsonStroke, fill: crimsonFill },
      { x: 396, w: 66, h: 172, stroke: goldStroke, fill: goldFill },
      { x: 476, w: 54, h: 144, stroke: cyanStroke, fill: cyanFill },
      { x: 540, w: 46, h: 108, stroke: crimsonStroke, fill: crimsonFill },
    ];

    buildings.forEach((b) => {
      ctx.fillStyle = b.fill;
      ctx.strokeStyle = b.stroke;
      ctx.fillRect(b.x, horizonY - b.h, b.w, b.h);
      ctx.strokeRect(b.x, horizonY - b.h, b.w, b.h);

      // Rooftop antenna spire
      ctx.beginPath();
      ctx.moveTo(b.x + b.w / 2, horizonY - b.h);
      ctx.lineTo(b.x + b.w / 2, horizonY - b.h - 22);
      ctx.stroke();

      // Subtle glowing skyscraper window rows
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = b.stroke;
      for (let wy = horizonY - b.h + 12; wy < horizonY - 12; wy += 14) {
        ctx.fillRect(b.x + 8, wy, b.w - 16, 2);
      }
      ctx.restore();
    });

    // Mekong cable-stayed bridge arch accent along riverfront
    ctx.strokeStyle = goldStroke;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(28, horizonY);
    ctx.lineTo(width - 28, horizonY);
    ctx.moveTo(cx, horizonY);
    ctx.lineTo(cx, horizonY - 68);
    ctx.moveTo(cx, horizonY - 64);
    ctx.lineTo(cx - 110, horizonY);
    ctx.moveTo(cx, horizonY - 64);
    ctx.lineTo(cx + 110, horizonY);
    ctx.stroke();

    drawWaterReflections(ctx, width, horizonY + 5, 64, timeSec, cyanStroke);
    drawFloatingLanterns(ctx, width, height, timeSec, '#00f0ff', 8);
  } else {
    // Banteay Srei — Pink Sandstone Citadel & Triple Pediment Shrines
    ctx.shadowColor = '#ff5a96';
    ctx.shadowBlur = glow(8);
    const roseFill = 'rgba(255, 90, 150, 0.07)';
    const roseStroke = 'rgba(255, 110, 165, 0.34)';

    drawLotusPrang(ctx, cx - 124, horizonY - 26, 48, 128, 5, roseFill, roseStroke);
    drawLotusPrang(ctx, cx, horizonY - 32, 62, 168, 6, roseFill, goldStroke);
    drawLotusPrang(ctx, cx + 124, horizonY - 26, 48, 128, 5, roseFill, roseStroke);

    // Ornate carved triangular Khmer pediments (gables)
    [-124, 0, 124].forEach((offset) => {
      const gx = cx + offset;
      ctx.fillStyle = roseFill;
      ctx.strokeStyle = goldStroke;
      ctx.beginPath();
      ctx.moveTo(gx - 34, horizonY);
      ctx.lineTo(gx - 34, horizonY - 28);
      ctx.lineTo(gx, horizonY - 52);
      ctx.lineTo(gx + 34, horizonY - 28);
      ctx.lineTo(gx + 34, horizonY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    drawWaterReflections(ctx, width, horizonY + 6, 56, timeSec, roseStroke);
    drawFloatingLanterns(ctx, width, height, timeSec, '#ff6ea5', 10);
  }

  ctx.restore();
}

/** Add subtle Khmer architectural & Sacred Temple Relic visual accents onto bricks. */
export function drawKhmerBrickDetail(
  ctx: CanvasRenderingContext2D,
  b: Brick,
  timeSec: number,
  glow: (amount: number) => number
) {
  if (b.type === 'templeRelic') {
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 5 + b.x * 0.05);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 245, 190, ${pulse})`;
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = glow(10);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(b.x + 1.5, b.y + 1.5, b.width - 3, b.height - 3);

    // Carved Angkor lotus-diamond crest
    const mx = b.x + b.width / 2;
    const my = b.y + b.height / 2;
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.moveTo(mx, my - 6);
    ctx.lineTo(mx + 6, my);
    ctx.lineTo(mx, my + 6);
    ctx.lineTo(mx - 6, my);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (b.architecturalRole === 'spire') {
    // Subtle golden Khmer stepped finial trim along the upper ridge
    ctx.save();
    ctx.fillStyle = 'rgba(255, 240, 180, 0.5)';
    ctx.fillRect(b.x + b.width * 0.25, b.y - 2, b.width * 0.5, 2);
    ctx.restore();
  } else if (b.architecturalRole === 'gate' && b.type === 'armored') {
    // Subtle sandstone archway etching
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 184, 46, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(b.x + 3, b.y + 3, b.width - 6, b.height - 6);
    ctx.restore();
  }
}

/** Render the Angkor Guardian cyber-temple boss (Wave 5, 10, ...). */
export function drawAngkorGuardianBoss(
  ctx: CanvasRenderingContext2D,
  b: BossEntity,
  canvasHeight: number,
  isHighBloom: boolean,
  glow: (amount: number) => number
) {
  ctx.save();

  // Telegraph Laser Beam Line
  if (b.laserFiringTimer > 0) {
    ctx.fillStyle = 'rgba(255, 30, 66, 0.78)';
    ctx.shadowColor = '#ff1e42';
    ctx.shadowBlur = glow(isHighBloom ? 20 : 6);
    ctx.fillRect(b.laserX - b.laserWidth / 2, b.y + b.height, b.laserWidth, canvasHeight);

    ctx.fillStyle = 'rgba(255, 235, 140, 0.85)';
    ctx.fillRect(b.laserX - b.laserWidth * 0.2, b.y + b.height, b.laserWidth * 0.4, canvasHeight);
  } else if (b.laserWarningTimer > 0 && b.laserWarningTimer < 1.5) {
    const locked = b.laserWarningTimer <= 0.55;
    ctx.strokeStyle = locked ? 'rgba(255, 30, 66, 0.9)' : 'rgba(255, 200, 64, 0.55)';
    ctx.lineWidth = locked ? 3.5 : 2;
    ctx.setLineDash(locked ? [10, 5] : [8, 8]);
    ctx.beginPath();
    ctx.moveTo(b.laserX, b.y + b.height);
    ctx.lineTo(b.laserX, canvasHeight);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Orbiting Relic Shield Nodes
  b.shieldNodes.forEach((node) => {
    if (node.hp <= 0) return;
    const nx = b.x + b.width / 2 + Math.cos(node.angle) * node.radius;
    const ny = b.y + b.height / 2 + Math.sin(node.angle) * (node.radius * 0.5);

    ctx.save();
    ctx.fillStyle = node.color;
    ctx.shadowColor = node.color;
    ctx.shadowBlur = glow(12);
    ctx.beginPath();
    ctx.moveTo(nx, ny - 11);
    ctx.lineTo(nx + 10, ny);
    ctx.lineTo(nx, ny + 11);
    ctx.lineTo(nx - 10, ny);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const enraged = b.hp < b.maxHp * 0.4;
  const bodyColor = enraged ? '#ff1e42' : '#d98a18';
  const trimColor = enraged ? '#ffe600' : '#ffe27a';
  const cx = b.x + b.width / 2;

  // 3 Angkor Crown Prang Spires atop the Boss
  drawLotusPrang(ctx, cx - 44, b.y + 4, 22, 26, 3, 'rgba(245, 184, 46, 0.45)', trimColor);
  drawLotusPrang(ctx, cx, b.y + 4, 30, 38, 4, 'rgba(245, 184, 46, 0.65)', trimColor);
  drawLotusPrang(ctx, cx + 44, b.y + 4, 22, 26, 3, 'rgba(245, 184, 46, 0.45)', trimColor);

  // Main Sanctuary Guardian Body
  ctx.fillStyle = bodyColor;
  ctx.shadowColor = enraged ? '#ff1e42' : '#f5b82e';
  ctx.shadowBlur = glow(isHighBloom ? 20 : 6);
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, 10);
  ctx.fill();

  // Golden Khmer carved diadem border
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(b.x + 6, b.y + 6, b.width - 12, b.height - 12);

  // Symmetrical Bayon-inspired face-plate chevrons
  ctx.beginPath();
  ctx.moveTo(b.x + 18, b.y + 20);
  ctx.lineTo(cx - 24, b.y + 26);
  ctx.moveTo(b.x + b.width - 18, b.y + 20);
  ctx.lineTo(cx + 24, b.y + 26);
  ctx.stroke();

  // Glowing Guardian Core Eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, b.y + b.height / 2 + 2, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = enraged ? '#ff1e42' : '#00f0ff';
  ctx.beginPath();
  ctx.arc(cx, b.y + b.height / 2 + 2, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#070814';
  ctx.beginPath();
  ctx.arc(cx, b.y + b.height / 2 + 2, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Add gilded Khmer Garuda wing details onto the Garuda paddle chassis. */
export function drawGarudaPaddleAccent(
  ctx: CanvasRenderingContext2D,
  paddle: Paddle,
  isOverdrive: boolean
) {
  if (paddle.chassis !== 'garuda') return;
  ctx.save();
  const cx = paddle.x + paddle.width / 2;
  const cy = paddle.y + paddle.height / 2;
  ctx.strokeStyle = isOverdrive ? '#ffffff' : '#fff3b0';
  ctx.lineWidth = 1.6;

  // Swept golden wing chevrons
  ctx.beginPath();
  ctx.moveTo(paddle.x + 10, cy + 2);
  ctx.lineTo(paddle.x + 24, cy - 3);
  ctx.lineTo(paddle.x + 34, cy + 2);
  ctx.moveTo(paddle.x + paddle.width - 10, cy + 2);
  ctx.lineTo(paddle.x + paddle.width - 24, cy - 3);
  ctx.lineTo(paddle.x + paddle.width - 34, cy + 2);
  ctx.stroke();

  // Central lotus jewel
  ctx.fillStyle = '#ff2e7a';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 4.5);
  ctx.lineTo(cx + 5, cy);
  ctx.lineTo(cx, cy + 4.5);
  ctx.lineTo(cx - 5, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
