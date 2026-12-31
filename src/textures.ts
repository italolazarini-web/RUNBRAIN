import * as THREE from 'three';

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finalizeColorTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, maxAniso = 8): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, maxAniso = 8): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export interface TrackTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates a richly detailed, high-resolution PBR floor track texture:
 * inlaid warm library oak/walnut planks, carved limestone/slate runner tiles,
 * subtle age cracks, wear variation, brass lane separators, and knowledge glyphs.
 */
export function createTrackTextures(maxAniso = 16): TrackTextureSet {
  const res = 2048;
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = res;
  colorCanvas.height = res;
  const ctx = colorCanvas.getContext('2d')!;
  ctx.scale(2, 2);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = res;
  bumpCanvas.height = res;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.scale(2, 2);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = res;
  roughCanvas.height = res;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.scale(2, 2);

  const rand = seededRandom(42077);

  // Base warm stone/parchment slate runner
  ctx.fillStyle = '#3c302b';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#8e8e8e';
  rctx.fillRect(0, 0, size, size);

  // Outer carved walnut plank shoulders (left & right 16%)
  const drawWoodBand = (xStart: number, width: number) => {
    const plankW = width / 4;
    for (let p = 0; p < 4; p++) {
      const x = xStart + p * plankW;
      const numRows = 4;
      const rowH = size / numRows;
      const offset = (p % 2) * (rowH * 0.5);
      for (let r = -1; r <= numRows; r++) {
        const y = r * rowH + offset;
        const hue = 22 + rand() * 8;
        const sat = 30 + rand() * 14;
        const light = 19 + rand() * 9;
        ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
        ctx.fillRect(x, y, plankW, rowH);

        // Wood grain streaks
        for (let g = 0; g < 16; g++) {
          const gx = x + rand() * plankW;
          const alpha = 0.08 + rand() * 0.14;
          ctx.strokeStyle = rand() > 0.5 ? `rgba(18,10,6,${alpha})` : `rgba(120,86,56,${alpha})`;
          ctx.lineWidth = 1 + rand() * 2;
          ctx.beginPath();
          ctx.moveTo(gx, y);
          ctx.bezierCurveTo(
            gx + (rand() - 0.5) * 10,
            y + rowH * 0.35,
            gx + (rand() - 0.5) * 10,
            y + rowH * 0.65,
            gx + (rand() - 0.5) * 6,
            y + rowH
          );
          ctx.stroke();

          bctx.strokeStyle = rand() > 0.5 ? 'rgba(60,60,60,0.4)' : 'rgba(170,170,170,0.35)';
          bctx.lineWidth = 1.5;
          bctx.beginPath();
          bctx.moveTo(gx, y);
          bctx.lineTo(gx + (rand() - 0.5) * 5, y + rowH);
          bctx.stroke();
        }

        // Plank seam
        ctx.strokeStyle = '#150d08';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, plankW, rowH);
        bctx.strokeStyle = '#181818';
        bctx.lineWidth = 4;
        bctx.strokeRect(x, y, plankW, rowH);

        const rv = Math.floor(110 + rand() * 65);
        rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rctx.fillRect(x + 2, y + 2, plankW - 4, rowH - 4);
      }
    }
  };

  drawWoodBand(0, size * 0.115);
  drawWoodBand(size * 0.885, size * 0.115);

  // Three inner playable lanes with carved travertine-slate blocks
  const innerStart = size * 0.115;
  const innerWidth = size * 0.77;
  const laneW = innerWidth / 3;
  const tileRows = 4;
  const tileH = size / tileRows;

  for (let l = 0; l < 3; l++) {
    const lx = innerStart + l * laneW;
    const isCenter = l === 1;
    for (let r = 0; r < tileRows; r++) {
      const ty = r * tileH;
      // Alternating stone tone for clear depth & speed read
      const baseL = isCenter
        ? (r % 2 === 0 ? 31 : 27)
        : (r % 2 === 0 ? 26 : 22);
      const jitter = (rand() - 0.5) * 4;
      const hue = isCenter ? 32 : 28;
      const sat = isCenter ? 18 : 14;
      ctx.fillStyle = `hsl(${hue}, ${sat}%, ${baseL + jitter}%)`;
      ctx.fillRect(lx, ty, laneW, tileH);

      // Subtle inner tile bevel border
      ctx.strokeStyle = 'rgba(255, 224, 178, 0.08)';
      ctx.lineWidth = 3;
      ctx.strokeRect(lx + 6, ty + 6, laneW - 12, tileH - 12);

      // Surface mineral mottling / wear patches
      for (let m = 0; m < 28; m++) {
        const mx = lx + rand() * laneW;
        const my = ty + rand() * tileH;
        const rad = 10 + rand() * 34;
        const grad = ctx.createRadialGradient(mx, my, 1, mx, my, rad);
        const warm = rand() > 0.45;
        grad.addColorStop(0, warm ? 'rgba(130, 108, 86, 0.09)' : 'rgba(22, 16, 14, 0.14)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(mx - rad, my - rad, rad * 2, rad * 2);

        const bGrad = bctx.createRadialGradient(mx, my, 1, mx, my, rad);
        bGrad.addColorStop(0, warm ? 'rgba(180,180,180,0.22)' : 'rgba(80,80,80,0.22)');
        bGrad.addColorStop(1, 'rgba(128,128,128,0)');
        bctx.fillStyle = bGrad;
        bctx.fillRect(mx - rad, my - rad, rad * 2, rad * 2);
      }

      // Fine hairline cracks for organic realism
      if (rand() > 0.35) {
        let cx = lx + 20 + rand() * (laneW - 40);
        let cy = ty + 18 + rand() * (tileH - 36);
        ctx.strokeStyle = 'rgba(14, 10, 8, 0.55)';
        ctx.lineWidth = 1.6;
        bctx.strokeStyle = 'rgba(20, 20, 20, 0.85)';
        bctx.lineWidth = 2.6;
        rctx.strokeStyle = 'rgb(215, 215, 215)';
        rctx.lineWidth = 2.2;
        ctx.beginPath();
        bctx.beginPath();
        rctx.beginPath();
        ctx.moveTo(cx, cy);
        bctx.moveTo(cx, cy);
        rctx.moveTo(cx, cy);
        const segs = 4 + Math.floor(rand() * 5);
        for (let s = 0; s < segs; s++) {
          cx += (rand() - 0.5) * 44;
          cy += (rand() - 0.5) * 38;
          ctx.lineTo(cx, cy);
          bctx.lineTo(cx, cy);
          rctx.lineTo(cx, cy);
        }
        ctx.stroke();
        bctx.stroke();
        rctx.stroke();
      }

      // Micro-grain speckles
      for (let sp = 0; sp < 45; sp++) {
        const sx = lx + rand() * laneW;
        const sy = ty + rand() * tileH;
        const sr = 1 + rand() * 2;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(240, 220, 190, 0.08)' : 'rgba(10, 8, 6, 0.14)';
        ctx.fillRect(sx, sy, sr, sr);
        const bv = rand() > 0.5 ? 168 : 90;
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(sx, sy, sr, sr);
      }

      // Subtle engraved geometric compass / knowledge motif in center lane tiles
      if (isCenter && r % 2 === 0) {
        const cx = lx + laneW * 0.5;
        const cy = ty + tileH * 0.5;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = 'rgba(218, 178, 98, 0.28)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -54);
        ctx.lineTo(14, -14);
        ctx.lineTo(54, 0);
        ctx.lineTo(14, 14);
        ctx.lineTo(0, 54);
        ctx.lineTo(-14, 14);
        ctx.lineTo(-54, 0);
        ctx.lineTo(-14, -14);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

        rctx.save();
        rctx.translate(cx, cy);
        rctx.strokeStyle = 'rgb(62,62,62)';
        rctx.lineWidth = 4;
        rctx.beginPath();
        rctx.arc(0, 0, 44, 0, Math.PI * 2);
        rctx.stroke();
        rctx.restore();
      } else if (!isCenter && r % 2 === 1) {
        // Subtle inlaid brass chevron forward arrows for speed perception
        const cx = lx + laneW * 0.5;
        const cy = ty + tileH * 0.5;
        ctx.strokeStyle = 'rgba(212, 175, 92, 0.20)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 32, cy + 16);
        ctx.lineTo(cx, cy - 16);
        ctx.lineTo(cx + 32, cy + 16);
        ctx.stroke();
      }

      // Tile horizontal mortar joint
      ctx.fillStyle = '#18110e';
      ctx.fillRect(lx, ty - 2, laneW, 4);
      bctx.fillStyle = '#1c1c1c';
      bctx.fillRect(lx, ty - 3, laneW, 6);
      rctx.fillStyle = '#d8d8d8';
      rctx.fillRect(lx, ty - 3, laneW, 6);

      // Roughness polish center wear (slightly shinier down the middle where the brain runs)
      const wearGrad = rctx.createLinearGradient(lx, ty, lx + laneW, ty);
      const baseR = isCenter ? 132 : 148;
      wearGrad.addColorStop(0, `rgb(${baseR + 28},${baseR + 28},${baseR + 28})`);
      wearGrad.addColorStop(0.5, `rgb(${baseR - 36},${baseR - 36},${baseR - 36})`);
      wearGrad.addColorStop(1, `rgb(${baseR + 28},${baseR + 28},${baseR + 28})`);
      rctx.fillStyle = wearGrad;
      rctx.globalAlpha = 0.55;
      rctx.fillRect(lx + 4, ty + 4, laneW - 8, tileH - 8);
      rctx.globalAlpha = 1;
    }
  }

  // Polished brass inlaid lane dividers & outer trim strips
  const stripPositions = [
    innerStart,
    innerStart + laneW,
    innerStart + laneW * 2,
    innerStart + innerWidth,
  ];
  stripPositions.forEach((sx, idx) => {
    const isOuter = idx === 0 || idx === 3;
    const sw = isOuter ? 14 : 9;
    const grad = ctx.createLinearGradient(sx - sw, 0, sx + sw, 0);
    grad.addColorStop(0, '#4f3817');
    grad.addColorStop(0.35, '#d9b45b');
    grad.addColorStop(0.5, '#f6e1a4');
    grad.addColorStop(0.65, '#c79e43');
    grad.addColorStop(1, '#4f3817');
    ctx.fillStyle = grad;
    ctx.fillRect(sx - sw / 2, 0, sw, size);

    // Metallic studs along dividers
    for (let y = 32; y < size; y += 128) {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(sx, y, isOuter ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      bctx.fillStyle = '#f2f2f2';
      bctx.beginPath();
      bctx.arc(sx, y, 4.5, 0, Math.PI * 2);
      bctx.fill();
    }

    bctx.fillStyle = '#d4d4d4';
    bctx.fillRect(sx - sw / 2, 0, sw, size);
    rctx.fillStyle = '#2d2d2d'; // Polished shiny brass
    rctx.fillRect(sx - sw / 2, 0, sw, size);
  });

  const map = finalizeColorTexture(colorCanvas, 1, 16, maxAniso);
  const bumpMap = finalizeDataTexture(bumpCanvas, 1, 16, maxAniso);
  const roughnessMap = finalizeDataTexture(roughCanvas, 1, 16, maxAniso);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates a bookshelf backdrop texture with hundreds of varied books, gold bands,
 * wood shelves, and optional Gaussian blur for cinematic depth-of-field bokeh.
 */
export function createBookshelfTexture(blurPx = 0, seed = 101, maxAniso = 16): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const raw = document.createElement('canvas');
  raw.width = width * 2;
  raw.height = height * 2;
  const ctx = raw.getContext('2d')!;
  ctx.scale(2, 2);
  const rand = seededRandom(seed);

  // Deep mahogany recess behind books
  ctx.fillStyle = '#1b110d';
  ctx.fillRect(0, 0, width, height);

  const spinePalette = [
    '#6d2424', '#8b2f2f', '#1d3b53', '#234c3a', '#52341e',
    '#6e4b20', '#412548', '#2a3c56', '#7b4322', '#264f48',
    '#8e6528', '#3e2723', '#5c2d38', '#2f4538', '#b89455',
    '#7c2d12', '#1e3a4c', '#4b3621', '#6b4e31',
  ];

  const shelfCount = 6;
  const shelfH = height / shelfCount;

  for (let s = 0; s < shelfCount; s++) {
    const sy = s * shelfH;
    // Back shadow gradient per shelf
    const bg = ctx.createLinearGradient(0, sy, 0, sy + shelfH);
    bg.addColorStop(0, '#0d0705');
    bg.addColorStop(0.28, '#231610');
    bg.addColorStop(1, '#140c08');
    ctx.fillStyle = bg;
    ctx.fillRect(0, sy, width, shelfH);

    // Fill shelf with varied books
    let bx = 6;
    while (bx < width - 16) {
      if (rand() < 0.06) {
        bx += 10 + rand() * 14; // Occasional gap
        continue;
      }
      const bw = 11 + rand() * 19;
      const bh = shelfH * (0.58 + rand() * 0.28);
      const by = sy + shelfH - 12 - bh;
      const color = spinePalette[Math.floor(rand() * spinePalette.length)];
      ctx.fillStyle = color;
      ctx.fillRect(bx, by, bw, bh);

      // Curved spine lighting highlight
      const sg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      sg.addColorStop(0, 'rgba(0,0,0,0.42)');
      sg.addColorStop(0.32, 'rgba(255,235,200,0.16)');
      sg.addColorStop(0.68, 'rgba(0,0,0,0.08)');
      sg.addColorStop(1, 'rgba(0,0,0,0.48)');
      ctx.fillStyle = sg;
      ctx.fillRect(bx, by, bw, bh);

      // Gold foil spine bands
      if (rand() > 0.25) {
        ctx.fillStyle = rand() > 0.35 ? 'rgba(224,185,102,0.72)' : 'rgba(240,226,195,0.5)';
        ctx.fillRect(bx + 1, by + 6, bw - 2, 2.5);
        ctx.fillRect(bx + 1, by + bh - 12, bw - 2, 2.5);
        if (bh > shelfH * 0.7) {
          ctx.fillRect(bx + 2, by + bh * 0.3, bw - 4, 8);
        }
      }

      bx += bw + 1.5;
    }

    // Thick wood shelf plank
    const plankG = ctx.createLinearGradient(0, sy + shelfH - 12, 0, sy + shelfH);
    plankG.addColorStop(0, '#5a3a22');
    plankG.addColorStop(0.45, '#3f2616');
    plankG.addColorStop(1, '#1d1109');
    ctx.fillStyle = plankG;
    ctx.fillRect(0, sy + shelfH - 12, width, 12);
  }

  // Vertical side pilasters framing the unit
  ctx.fillStyle = '#3a2214';
  ctx.fillRect(0, 0, 10, height);
  ctx.fillRect(width - 10, 0, 10, height);

  if (blurPx > 0) {
    const blurred = document.createElement('canvas');
    blurred.width = width * 2;
    blurred.height = height * 2;
    const bctx = blurred.getContext('2d')!;
    bctx.filter = `blur(${blurPx * 1.6}px)`;
    bctx.drawImage(raw, -20, -20, width * 2 + 40, height * 2 + 40);
    bctx.filter = 'none';
    // Warm soft atmospheric veil for depth-of-field
    bctx.fillStyle = 'rgba(34, 24, 38, 0.28)';
    bctx.fillRect(0, 0, width * 2, height * 2);
    return finalizeColorTexture(blurred, 1, 1, maxAniso);
  }

  return finalizeColorTexture(raw, 1, 1, maxAniso);
}

/**
 * Generates an alarm clock / sleep clock dial texture.
 */
export function createClockDialTexture(mode: 'sleep' | 'timer', maxAniso = 16): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size * 2;
  canvas.height = size * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  const c = size / 2;

  ctx.fillStyle = mode === 'sleep' ? '#f5f7ff' : '#fff7f5';
  ctx.beginPath();
  ctx.arc(c, c, c - 4, 0, Math.PI * 2);
  ctx.fill();

  if (mode === 'timer') {
    // Red countdown danger wedge
    ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, c - 18, -Math.PI / 2, Math.PI * 0.25);
    ctx.closePath();
    ctx.fill();
  } else {
    // Calm midnight-indigo crescent ring
    const rg = ctx.createRadialGradient(c, c, 20, c, c, c - 10);
    rg.addColorStop(0, '#ffffff');
    rg.addColorStop(0.75, '#e0f2fe');
    rg.addColorStop(1, '#bae6fd');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(c, c, c - 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer tick marks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const r1 = c - (isHour ? 32 : 22);
    const r2 = c - 12;
    ctx.strokeStyle = mode === 'timer' && i < 22 ? '#dc2626' : '#1e293b';
    ctx.lineWidth = isHour ? 4.5 : 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2);
    ctx.stroke();
  }

  // Numerals 12, 3, 6, 9
  ctx.fillStyle = mode === 'timer' ? '#991b1b' : '#0f172a';
  ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('12', c, c - 72);
  ctx.fillText('3', c + 72, c);
  ctx.fillText('6', c, c + 72);
  ctx.fillText('9', c - 72, c);

  if (mode === 'sleep') {
    // Little moon emblem
    ctx.fillStyle = '#0284c7';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('SLEEP', c, c + 36);
  } else {
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('00:05', c, c + 36);
  }

  // Center pin ring
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(c, c, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a realistic streaming TV UI screen texture (cards, hero banner,
 * playback bar, navigation) — immediately recognizable without relying only on a letter.
 */
export function createStreamingScreenTexture(maxAniso = 16): THREE.CanvasTexture {
  const w = 512;
  const h = 300;
  const canvas = document.createElement('canvas');
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  // Dark cinema background
  ctx.fillStyle = '#0f0f12';
  ctx.fillRect(0, 0, w, h);

  // Left micro nav rail
  ctx.fillStyle = '#08080a';
  ctx.fillRect(0, 0, 38, h);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i === 1 ? '#e50914' : '#52525b';
    ctx.beginPath();
    ctx.arc(19, 54 + i * 38, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hero featured show banner
  const heroG = ctx.createLinearGradient(46, 12, w - 12, 138);
  heroG.addColorStop(0, '#3f0c14');
  heroG.addColorStop(0.55, '#991b1b');
  heroG.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = heroG;
  ctx.fillRect(46, 12, w - 58, 126);

  // Abstract hero silhouette artwork
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(w - 115, 72, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(251,191,36,0.35)';
  ctx.beginPath();
  ctx.arc(w - 86, 56, 20, 0, Math.PI * 2);
  ctx.fill();

  // Streaming crimson badge + title lines
  ctx.fillStyle = '#e50914';
  ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SERIES', 64, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MARATONA', 64, 78);

  // Red "PLAY" button on hero banner
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(64, 94, 88, 28);
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.moveTo(78, 102);
  ctx.lineTo(78, 114);
  ctx.lineTo(90, 108);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 13px sans-serif';
  ctx.fillText('PLAY', 96, 113);

  // Row 1 thumbnails ("Continue Watching")
  ctx.fillStyle = '#d4d4d8';
  ctx.font = '700 12px sans-serif';
  ctx.fillText('Continuar assistindo', 48, 158);

  const cardColors = [
    ['#1d4ed8', '#312e81'],
    ['#b91c1c', '#450a0a'],
    ['#047857', '#064e3b'],
    ['#a16207', '#422006'],
    ['#7e22ce', '#3b0764'],
  ];

  const cardW = 82;
  const cardH = 48;
  for (let i = 0; i < 5; i++) {
    const cx = 48 + i * (cardW + 10);
    const cy = 166;
    const cg = ctx.createLinearGradient(cx, cy, cx + cardW, cy + cardH);
    cg.addColorStop(0, cardColors[i][0]);
    cg.addColorStop(1, cardColors[i][1]);
    ctx.fillStyle = cg;
    ctx.fillRect(cx, cy, cardW, cardH);

    // Subtle film poster accent
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(cx + 8, cy + 12, cardW * 0.55, 6);
    ctx.fillRect(cx + 8, cy + 22, cardW * 0.35, 4);

    // Red playback progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(cx, cy + cardH - 4, cardW, 4);
    ctx.fillStyle = '#e50914';
    ctx.fillRect(cx, cy + cardH - 4, cardW * (0.28 + ((i * 19) % 60) / 100), 4);
  }

  // Row 2 thumbnails ("Trending")
  ctx.fillStyle = '#a1a1aa';
  ctx.fillText('Em alta agora', 48, 232);
  for (let i = 0; i < 5; i++) {
    const cx = 48 + i * (cardW + 10);
    const cy = 240;
    const pair = cardColors[(i + 2) % cardColors.length];
    const cg = ctx.createLinearGradient(cx, cy, cx + cardW, cy + cardH);
    cg.addColorStop(0, pair[0]);
    cg.addColorStop(1, pair[1]);
    ctx.fillStyle = cg;
    ctx.fillRect(cx, cy, cardW, 46);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(cx + cardW * 0.5, cy + 22, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top-right small red N emblem corner accent
  ctx.fillStyle = '#e50914';
  ctx.font = '900 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('N', w - 36, 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Protein shaker athletic wrap label texture.
 */
export function createShakerLabelTexture(maxAniso = 16): THREE.CanvasTexture {
  const w = 512;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  // Diagonal orange energy stripes
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(140, 0);
  ctx.lineTo(95, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fb923c';
  ctx.fillRect(156, 0, 14, h);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PRO+', 194, 86);
  ctx.fillStyle = '#fdba74';
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ENERGY SHAKE', 196, 118);

  // Measurement tick marks on side
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 6; i++) {
    const y = 20 + i * 22;
    ctx.fillRect(450, y, i % 2 === 0 ? 34 : 20, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Hardcover leather book texture with gold frame ornament.
 */
export function createBookCoverTexture(maxAniso = 16): THREE.CanvasTexture {
  const w = 256;
  const h = 340;
  const canvas = document.createElement('canvas');
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1e3a8a');
  g.addColorStop(0.5, '#1d4ed8');
  g.addColorStop(1, '#172554');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Gold foil border
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  // Central starburst/knowledge emblem
  ctx.save();
  ctx.translate(w / 2, h * 0.44);
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 44 : 18;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 20px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CRIVOS', w / 2, h - 72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft organic bump map for brain cortex micro-texture.
 */
export function createBrainBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size * 2;
  canvas.height = size * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  const rand = seededRandom(8812);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Fine organic vascular capillaries & cortical micro-grain
  for (let i = 0; i < 64; i++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.strokeStyle = rand() > 0.4 ? 'rgba(220,220,220,0.32)' : 'rgba(30,30,30,0.38)';
    ctx.lineWidth = 0.8 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 10; s++) {
      x += (rand() - 0.5) * 34;
      y += (rand() - 0.5) * 34;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft radial contact shadow decal placed flush beneath the player and props.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 8, c, c, c);
  g.addColorStop(0, 'rgba(8, 4, 12, 0.72)');
  g.addColorStop(0.5, 'rgba(8, 4, 12, 0.34)');
  g.addColorStop(1, 'rgba(8, 4, 12, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft circular bokeh glow sprite for dust motes, lamp halos, and blurred depth background.
 */
export function createBokehGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 4, c, c, c);
  g.addColorStop(0, 'rgba(255, 245, 214, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 212, 130, 0.45)');
  g.addColorStop(0.75, 'rgba(255, 190, 96, 0.12)');
  g.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Warm dark mahogany wood grain texture for library arches, pillars, and shelves.
 */
export function createMahoganyTexture(maxAniso = 16): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture; dispose: () => void } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size * 2;
  c.height = size * 2;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2);
  const b = document.createElement('canvas');
  b.width = size * 2;
  b.height = size * 2;
  const bctx = b.getContext('2d')!;
  bctx.scale(2, 2);
  const rand = seededRandom(5519);

  ctx.fillStyle = '#3b2114';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(20,9,4,0.35)' : 'rgba(110,64,36,0.22)';
    ctx.lineWidth = 1 + rand() * 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (rand() - 0.5) * 18, size * 0.33, x + (rand() - 0.5) * 18, size * 0.66, x, size);
    ctx.stroke();

    bctx.strokeStyle = rand() > 0.5 ? 'rgba(55,55,55,0.4)' : 'rgba(185,185,185,0.3)';
    bctx.lineWidth = 1.5;
    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.lineTo(x + (rand() - 0.5) * 10, size);
    bctx.stroke();
  }

  const map = finalizeColorTexture(c, 1, 2, maxAniso);
  const bumpMap = finalizeDataTexture(b, 1, 2, maxAniso);
  return { map, bumpMap, dispose: () => { map.dispose(); bumpMap.dispose(); } };
}
