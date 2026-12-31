// Rich cel-shaded Canvas 2D renderer for human Tekken-style fighters, stages, projectiles, and VFX.
window.ElushanRenderer = (function () {
  const imageCache = new Map();

  function getImage(src) {
    if (!src) return null;
    if (imageCache.has(src)) return imageCache.get(src);
    const img = new Image();
    img.src = src;
    imageCache.set(src, img);
    return img;
  }

  function preloadAll() {
    window.ELUSHAN_DATA.STAGES.forEach((s) => getImage(s.bgImage));
    window.ELUSHAN_DATA.FIGHTERS.forEach((f) => {
      getImage(f.portrait);
      getImage(f.spriteIdle);
      getImage(f.spriteAtk);
    });
  }

  // Calibrated face overlay coordinates (normalized to idle PNG drawW x drawH) for KO/hurt expressions!
  const FACE_MAP = {
    kai:  { lx: 0.47, ly: 0.34, rx: 0.61, ry: 0.33, mx: 0.54, my: 0.415, er: 0.088, mw: 0.12 },
    zed:  { lx: 0.48, ly: 0.335, rx: 0.61, ry: 0.325, mx: 0.54, my: 0.398, er: 0.09, mw: 0.12 },
    hana: { lx: 0.50, ly: 0.352, rx: 0.64, ry: 0.342, mx: 0.57, my: 0.422, er: 0.09, mw: 0.12 },
    bima: { lx: 0.49, ly: 0.352, rx: 0.63, ry: 0.342, mx: 0.56, my: 0.42, er: 0.088, mw: 0.12 }
  };

  function drawFaceExpressionOverlay(ctx, id, c, dx, dy, drawW, drawH, mode, time) {
    const fm = FACE_MAP[id] || FACE_MAP.kai;
    const lx = dx + fm.lx * drawW;
    const ly = dy + fm.ly * drawH;
    const rx = dx + fm.rx * drawW;
    const ry = dy + fm.ry * drawH;
    const mx = dx + fm.mx * drawW;
    const my = dy + fm.my * drawH;
    const er = fm.er * drawW;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Soft skin-matched cover patches over original smiling eyes & mouth
    ctx.fillStyle = c.skin;
    ctx.beginPath(); ctx.ellipse(lx, ly, er * 1.15, er * 1.15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(rx, ry, er * 1.05, er * 1.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(mx, my, fm.mw * drawW * 0.92, er * 0.72, 0, 0, Math.PI * 2); ctx.fill();

    // Cheek blush on dizzy KO
    if (mode === 'ko') {
      ctx.fillStyle = 'rgba(255, 94, 126, 0.38)';
      ctx.beginPath(); ctx.ellipse(lx - er * 0.5, my - 1, er * 0.6, er * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(rx + er * 0.5, my - 1, er * 0.55, er * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    }

    ctx.strokeStyle = c.outline;
    if (mode === 'ko') {
      // Hilarious spinning @ @ dizzy spiral eyes!
      [
        { x: lx, y: ly, r: er * 0.85, dir: 1 },
        { x: rx, y: ry, r: er * 0.78, dir: -1 }
      ].forEach((eye) => {
        ctx.save();
        ctx.translate(eye.x, eye.y);
        ctx.rotate(time * 7 * eye.dir);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let t = 0; t < 18; t++) {
          const ang = t * 0.68;
          const rad = (t / 17) * eye.r;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      });

      // Goofy knocked-out wavy/open O mouth (no more happy smile!)
      ctx.fillStyle = '#B91C1C';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(mx, my + 1, er * 0.76, er * 0.52, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.ellipse(mx, my + er * 0.25, er * 0.42, er * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute comic sweat drop on temple!
      ctx.fillStyle = '#7DD3FC';
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const sx = lx - er * 1.9;
      const sy = ly - er * 1.0 + Math.sin(time * 6) * 2;
      ctx.moveTo(sx, sy - 5);
      ctx.quadraticCurveTo(sx + 5, sy + 2, sx, sy + 5);
      ctx.quadraticCurveTo(sx - 5, sy + 2, sx, sy - 5);
      ctx.fill();
      ctx.stroke();
    } else if (mode === 'hurt') {
      // Shocked > < wince eyes + grimace mouth!
      ctx.lineWidth = 3.2;
      // Left '>'
      ctx.beginPath();
      ctx.moveTo(lx - er * 0.65, ly - er * 0.55);
      ctx.lineTo(lx + er * 0.55, ly);
      ctx.lineTo(lx - er * 0.65, ly + er * 0.55);
      ctx.stroke();
      // Right '<'
      ctx.beginPath();
      ctx.moveTo(rx + er * 0.60, ry - er * 0.55);
      ctx.lineTo(rx - er * 0.50, ry);
      ctx.lineTo(rx + er * 0.60, ry + er * 0.55);
      ctx.stroke();

      // Open shocked 'O' mouth
      ctx.fillStyle = '#991B1B';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(mx, my, er * 0.6, er * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Offscreen canvas for crisp silhouette hit-flash without rectangular boxes!
  const flashCanvas = document.createElement('canvas');
  const flashCtx = flashCanvas.getContext('2d');
  function drawTintedSprite(ctx, img, dx, dy, dw, dh, tint = '#FFFFFF', alpha = 0.7) {
    const tw = Math.max(2, Math.round(dw));
    const th = Math.max(2, Math.round(dh));
    if (flashCanvas.width !== tw || flashCanvas.height !== th) {
      flashCanvas.width = tw;
      flashCanvas.height = th;
    }
    flashCtx.clearRect(0, 0, tw, th);
    flashCtx.globalCompositeOperation = 'source-over';
    flashCtx.drawImage(img, 0, 0, tw, th);
    flashCtx.globalCompositeOperation = 'source-in';
    flashCtx.fillStyle = tint;
    flashCtx.fillRect(0, 0, tw, th);
    flashCtx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(flashCanvas, dx, dy, dw, dh);
    ctx.restore();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawStar(ctx, cx, cy, outerR, innerR, points = 5, fill = '#FFD166', stroke = null, lw = 2.5) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  function drawStage(ctx, stage, w, h, groundY, time) {
    const img = getImage(stage.bgImage);
    const loaded = img && img.complete && img.naturalWidth > 0;

    if (loaded) {
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const viewAspect = w / h;
      let drawW, drawH, drawX, drawY;
      if (viewAspect > imgAspect) {
        drawW = w * 1.06;
        drawH = drawW / imgAspect;
      } else {
        drawH = h * 1.06;
        drawW = drawH * imgAspect;
      }
      drawX = (w - drawW) / 2;
      const desiredImgFloor = drawH * 0.805;
      drawY = groundY - desiredImgFloor;
      drawY = Math.min(0, Math.max(h - drawH, drawY));
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      const haze = ctx.createLinearGradient(0, groundY - 220, 0, groundY + 12);
      haze.addColorStop(0, 'rgba(255, 255, 255, 0)');
      haze.addColorStop(0.85, 'rgba(255, 255, 255, 0.14)');
      haze.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, groundY - 220, w, 232);

      const floorShade = ctx.createLinearGradient(0, groundY - 4, 0, groundY + 34);
      floorShade.addColorStop(0, 'rgba(20, 28, 56, 0.18)');
      floorShade.addColorStop(1, 'rgba(20, 28, 56, 0)');
      ctx.fillStyle = floorShade;
      ctx.fillRect(0, groundY - 4, w, 38);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, stage.skyTop);
      sky.addColorStop(1, stage.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.16);
      ctx.rotate(time * 0.04);
      for (let i = 0; i < 10; i++) {
        ctx.rotate((Math.PI * 2) / 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-45, h * 1.1);
        ctx.lineTo(45, h * 1.1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      for (let i = 0; i < 5; i++) {
        const cx = ((i * w * 0.28 + time * (10 + i * 3)) % (w + 260)) - 130;
        const cy = 90 + (i % 3) * 58;
        ctx.fillStyle = 'rgba(255,255,255,0.86)';
        ctx.beginPath();
        ctx.arc(cx, cy, 42, 0, Math.PI * 2);
        ctx.arc(cx + 38, cy - 12, 34, 0, Math.PI * 2);
        ctx.arc(cx + 74, cy + 4, 30, 0, Math.PI * 2);
        ctx.arc(cx - 32, cy + 8, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      if (stage.id === 'stadium') {
        // Dramatic Starlight Night Tournament Stadium!
        for (let i = 0; i < 42; i++) {
          const sx = ((i * 173) % w);
          const sy = ((i * 97) % (groundY - 140));
          const tw = 0.5 + 0.5 * Math.sin(time * 3.5 + i);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + tw * 0.65})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Sweeping stadium spotlights
        [w * 0.16, w * 0.84].forEach((lx, idx) => {
          ctx.save();
          ctx.translate(lx, groundY - 60);
          ctx.rotate((idx === 0 ? 0.36 : -0.36) + Math.sin(time * 1.4 + idx * 2) * 0.16);
          const beam = ctx.createLinearGradient(0, 0, 0, -640);
          beam.addColorStop(0, idx === 0 ? 'rgba(56, 189, 248, 0.36)' : 'rgba(244, 114, 182, 0.36)');
          beam.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(-26, 0);
          ctx.lineTo(-140, -640);
          ctx.lineTo(140, -640);
          ctx.lineTo(26, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });

        // Cheering arched stadium stand + playful bouncing silhouettes
        ctx.fillStyle = '#1E1B4B';
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(0, groundY - 138);
        ctx.quadraticCurveTo(w * 0.5, groundY - 210, w, groundY - 138);
        ctx.lineTo(w, groundY);
        ctx.closePath();
        ctx.fill();

        // Neon light strip along rim
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, groundY - 122);
        ctx.quadraticCurveTo(w * 0.5, groundY - 190, w, groundY - 122);
        ctx.stroke();

        // Bouncing crowd silhouettes
        ctx.fillStyle = '#312E81';
        for (let i = 0; i < 30; i++) {
          const cx = (i + 0.5) * (w / 30);
          const bounce = Math.abs(Math.sin(time * 5 + i * 0.8)) * 7;
          ctx.beginPath();
          ctx.arc(cx, groundY - 58 - bounce, 14, 0, Math.PI * 2);
          ctx.fill();
        }

        // Giant glowing scoreboard star emblem
        drawStar(ctx, w * 0.5, 118, 44, 19, 5, '#FACC15', '#FDE68A', 4);
      } else if (stage.id === 'dojo') {
        ctx.fillStyle = '#F9A8D4';
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.quadraticCurveTo(w * 0.25, groundY - 190, w * 0.5, groundY - 110);
        ctx.quadraticCurveTo(w * 0.78, groundY - 210, w, groundY - 90);
        ctx.lineTo(w, groundY);
        ctx.closePath();
        ctx.fill();

        const px = w * 0.5;
        ctx.fillStyle = '#7C2D12';
        ctx.fillRect(px - 86, groundY - 165, 172, 165);
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(px - 62, groundY - 135, 124, 110);
        ctx.fillStyle = '#0F766E';
        ctx.beginPath();
        ctx.moveTo(px - 130, groundY - 155);
        ctx.quadraticCurveTo(px, groundY - 235, px + 130, groundY - 155);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 4;
        ctx.stroke();

        [-140, 140].forEach((ox) => {
          const ly = groundY - 140 + Math.sin(time * 2 + ox) * 4;
          ctx.fillStyle = '#FB7185';
          ctx.beginPath();
          ctx.ellipse(px + ox, ly, 16, 20, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.ellipse(px + ox, ly, 8, 12, 0, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      const floorGrad = ctx.createLinearGradient(0, groundY, 0, h);
      floorGrad.addColorStop(0, stage.groundTop);
      floorGrad.addColorStop(1, stage.groundBottom);
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, groundY, w, h - groundY);

      ctx.fillStyle = stage.floorTrim;
      ctx.fillRect(0, groundY, w, 10);
      if (stage.id === 'stadium') {
        // Illuminated LED stage tiles
        for (let tx = 0; tx < w; tx += 128) {
          ctx.fillStyle = (tx / 128) % 2 === 0 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(244, 114, 182, 0.20)';
          ctx.fillRect(tx + 8, groundY + 18, 112, 56);
        }
      }
      ctx.strokeStyle = 'rgba(30, 39, 73, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();
    }
  }

  function drawEyes(ctx, x, y, mood, eyeColor = '#1E2749', irisColor = '#2563EB') {
    ctx.save();
    const offsets = [-9.5, 11.5];
    offsets.forEach((ox, i) => {
      const ex = x + ox;
      const ey = y;
      if (mood === 'win' || mood === 'happy') {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, ey + 3, 6.4, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else if (mood === 'ko') {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let t = 0; t < 15; t++) {
          const ang = t * 0.72;
          const r = t * 0.44;
          const px = ex + Math.cos(ang) * r;
          const py = ey + Math.sin(ang) * r;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else if (mood === 'blink') {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - 6, ey + 1);
        ctx.lineTo(ex + 6, ey + 1);
        ctx.stroke();
      } else if (mood === 'hit') {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - 5, ey - 5);
        ctx.lineTo(ex + 5, ey + 5);
        ctx.moveTo(ex + 5, ey - 5);
        ctx.lineTo(ex - 5, ey + 5);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 7.2, 8.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = irisColor;
        ctx.beginPath();
        ctx.ellipse(ex + 1.8, ey + 0.6, 4.4, 5.4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.ellipse(ex + 2.0, ey + 0.8, 2.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex + 0.2, ey - 2.3, 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Determined eyebrows
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = mood === 'attack' ? 4.2 : 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const drop = mood === 'attack' ? 4.5 : 1.5;
        if (i === 0) {
          ctx.moveTo(ex - 7.5, ey - 9.5 - drop * 0.3);
          ctx.lineTo(ex + 6.5, ey - 7.5 + drop);
        } else {
          ctx.moveTo(ex - 6.5, ey - 7.5 + drop);
          ctx.lineTo(ex + 7.5, ey - 9.5 - drop * 0.3);
        }
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  function drawHairBack(ctx, id, c, time) {
    ctx.fillStyle = c.hair;
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 3.8;
    const flutter = Math.sin(time * 10) * 6;

    if (id === 'hana') {
      // Sleek high ponytail + pink ribbon!
      ctx.beginPath();
      ctx.moveTo(-22, -108);
      ctx.quadraticCurveTo(-56, -124 + flutter, -64, -84 + flutter);
      ctx.quadraticCurveTo(-48, -68 + flutter * 0.6, -34, -88 + flutter * 0.4);
      ctx.quadraticCurveTo(-30, -96, -18, -96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.gear;
      ctx.beginPath();
      ctx.arc(-25, -108, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (id === 'kai') {
      // Red martial headband tails
      ctx.fillStyle = c.gear;
      ctx.beginPath();
      ctx.moveTo(-26, -102);
      ctx.quadraticCurveTo(-52, -110 + flutter, -66, -92 + flutter);
      ctx.lineTo(-54, -84 + flutter);
      ctx.quadraticCurveTo(-38, -96 + flutter * 0.4, -22, -94);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (id === 'bima') {
      // Heroic golden shoulder scarf
      ctx.fillStyle = c.gear;
      ctx.beginPath();
      ctx.moveTo(-18, -72);
      ctx.quadraticCurveTo(-56, -72 + flutter, -74, -46 + flutter);
      ctx.lineTo(-60, -34 + flutter);
      ctx.quadraticCurveTo(-40, -56 + flutter * 0.4, -12, -62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawHairFront(ctx, id, c) {
    ctx.fillStyle = c.hair;
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 3.8;
    ctx.lineJoin = 'round';

    ctx.beginPath();
    if (id === 'kai') {
      // Classic spiky karate hero hair
      ctx.moveTo(-30, -96);
      ctx.lineTo(-34, -118);
      ctx.lineTo(-16, -112);
      ctx.lineTo(-8, -134);
      ctx.lineTo(6, -118);
      ctx.lineTo(18, -134);
      ctx.lineTo(24, -114);
      ctx.lineTo(36, -114);
      ctx.lineTo(28, -94);
      ctx.quadraticCurveTo(10, -104, -30, -96);
    } else if (id === 'zed') {
      // Sharp electric-blue anime bangs
      ctx.moveTo(-32, -96);
      ctx.lineTo(-38, -116);
      ctx.lineTo(-18, -118);
      ctx.lineTo(-12, -138);
      ctx.lineTo(8, -122);
      ctx.lineTo(28, -130);
      ctx.lineTo(34, -110);
      ctx.lineTo(38, -98);
      ctx.lineTo(22, -98);
      ctx.lineTo(8, -90);
      ctx.lineTo(-6, -100);
      ctx.quadraticCurveTo(-20, -96, -32, -96);
    } else if (id === 'hana') {
      // Sleek curved kunoichi bangs
      ctx.moveTo(-30, -94);
      ctx.quadraticCurveTo(-36, -124, -4, -126);
      ctx.quadraticCurveTo(26, -128, 34, -102);
      ctx.lineTo(26, -92);
      ctx.quadraticCurveTo(12, -102, 2, -88);
      ctx.quadraticCurveTo(-12, -102, -30, -94);
    } else {
      // BIMA bold golden warrior spikes
      ctx.moveTo(-32, -96);
      ctx.lineTo(-42, -114);
      ctx.lineTo(-22, -120);
      ctx.lineTo(-18, -140);
      ctx.lineTo(0, -122);
      ctx.lineTo(12, -142);
      ctx.lineTo(24, -120);
      ctx.lineTo(40, -118);
      ctx.lineTo(32, -94);
      ctx.quadraticCurveTo(6, -102, -32, -96);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy hair highlight streak
    ctx.fillStyle = c.hairLight;
    ctx.beginPath();
    ctx.ellipse(2, -114, 15, 4.8, -0.14, 0, Math.PI * 2);
    ctx.fill();

    // Headband / Visor
    if (id === 'kai') {
      ctx.fillStyle = c.gear;
      drawRoundedRect(ctx, -30, -104, 62, 11, 5);
      ctx.fill();
      ctx.stroke();
    } else if (id === 'zed') {
      ctx.fillStyle = '#0F172A';
      drawRoundedRect(ctx, -29, -106, 60, 10, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(12, -101, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'hana') {
      ctx.fillStyle = c.gear;
      drawRoundedRect(ctx, -29, -104, 60, 9.5, 4.5);
      ctx.fill();
      ctx.stroke();
      drawStar(ctx, 14, -99.5, 6, 2.5, 4, '#FDE047', null);
    } else if (id === 'bima') {
      ctx.fillStyle = c.top;
      drawRoundedRect(ctx, -29, -104, 60, 10, 5);
      ctx.fill();
      ctx.stroke();
      drawStar(ctx, 14, -99, 6.2, 2.7, 5, '#FEF08A', '#78350F', 1.6);
    }
  }

  function drawHumanHero(ctx, def, time, walkSwing, moveKind, atkProg, mood) {
    const c = def.colors;
    const id = def.id;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4;

    const p = Math.sin(Math.min(1, atkProg) * Math.PI);
    const isKick = moveKind === 'combo3' || moveKind === 'spin';
    const isUpper = moveKind === 'upper';
    const isDash = moveKind === 'dash';
    const isSlam = moveKind === 'slam';
    const isSuper = moveKind === 'super';

    // Secondary hair/scarf/headband behind body
    drawHairBack(ctx, id, c, time);

    // Back leg
    ctx.save();
    ctx.translate(-9 - walkSwing * 0.7, -30);
    ctx.rotate(isKick ? -0.35 : -walkSwing * 0.02);
    ctx.fillStyle = c.pantsShade;
    drawRoundedRect(ctx, -9, 0, 18, 25, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.shoes;
    drawRoundedRect(ctx, -9, 20, 22, 11, 5.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Back arm
    ctx.save();
    ctx.translate(-14, -56);
    ctx.rotate(moveKind === 'combo1' ? -0.4 : moveKind === 'combo2' ? 0.2 : -0.25);
    ctx.fillStyle = c.topShade;
    drawRoundedRect(ctx, -7, -6, 15, 22, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.gearDark;
    ctx.beginPath();
    ctx.arc(0, 18, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Torso (karate gi / jacket / vest)
    const bodyGrad = ctx.createLinearGradient(-22, -70, 22, -26);
    bodyGrad.addColorStop(0, c.top);
    bodyGrad.addColorStop(1, c.topShade);
    ctx.fillStyle = bodyGrad;
    drawRoundedRect(ctx, -20, -68, 40, 42, 13);
    ctx.fill();
    ctx.stroke();

    // V-neck collar / chest trim
    ctx.fillStyle = id === 'kai' ? c.skin : c.accent;
    ctx.beginPath();
    ctx.moveTo(-6, -68);
    ctx.lineTo(10, -68);
    ctx.lineTo(3, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Belt + fluttering tails
    ctx.fillStyle = c.belt;
    drawRoundedRect(ctx, -21, -36, 42, 9.5, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -29);
    ctx.lineTo(16 + Math.sin(time * 8) * 3, -15);
    ctx.lineTo(8, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front leg (launches high on Combo 3 / Spin kick!)
    ctx.save();
    ctx.translate(9 + walkSwing * 0.7, -30);
    if (isKick) {
      ctx.rotate(-1.45 * p - 0.15);
      ctx.fillStyle = c.pants;
      drawRoundedRect(ctx, -8, 0, 19, 34 + p * 12, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.shoes;
      drawRoundedRect(ctx, -7, 29 + p * 12, 24, 12, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.rotate(walkSwing * 0.02);
      ctx.fillStyle = c.pants;
      drawRoundedRect(ctx, -9, 0, 18, 25, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.shoes;
      drawRoundedRect(ctx, -7, 20, 23, 11, 5.5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Head!
    const headGrad = ctx.createRadialGradient(-4, -98, 5, 4, -84, 34);
    headGrad.addColorStop(0, c.skin);
    headGrad.addColorStop(1, c.skinShade);
    ctx.fillStyle = headGrad;
    drawRoundedRect(ctx, -27, -110, 56, 48, 22);
    ctx.fill();
    ctx.stroke();

    // Cheek blush
    ctx.fillStyle = id === 'hana' ? 'rgba(244, 114, 182, 0.45)' : 'rgba(255, 110, 120, 0.25)';
    ctx.beginPath();
    ctx.ellipse(-6, -74, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(22, -74, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Smile / Battle shout
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 3;
    if (mood === 'attack') {
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.ellipse(12, -70, 7.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(7, -74, 10, 3.5);
    } else if (mood === 'hit' || mood === 'ko') {
      ctx.beginPath();
      ctx.arc(10, -68, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(10, -73, 7.5, 0.2, Math.PI * 0.8);
      ctx.stroke();
    }

    // Expressive eyes
    const iris = id === 'zed' ? '#0284C7' : id === 'hana' ? '#9333EA' : id === 'bima' ? '#D97706' : '#B91C1C';
    drawEyes(ctx, 8, -84, mood, c.outline, iris);

    // Hair & headband
    drawHairFront(ctx, id, c);

    // Front striking arm (big bold anime fist!)
    ctx.save();
    let armX = 16;
    let armY = -56;
    let fistX = 24;
    let fistY = -44;
    let fistR = 11.5;

    if (moveKind === 'combo1') {
      fistX += p * 38;
      fistY -= p * 4;
      fistR += p * 3;
    } else if (moveKind === 'combo2') {
      fistX += p * 44;
      fistY -= p * 12;
      fistR += p * 4.5;
    } else if (isDash) {
      fistX += p * 54;
      fistY -= p * 2;
      fistR += p * 6;
    } else if (isUpper) {
      fistX += 18 + p * 18;
      fistY -= 26 + p * 48;
      fistR += p * 5;
    } else if (isSlam) {
      fistX += p * 34;
      fistY += p * 26;
      fistR += p * 6;
    } else if (isSuper) {
      fistX += 38;
      fistY -= 6;
      fistR = 16;
    }

    // Arm sleeve bridge
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(armX, armY);
    ctx.lineTo(fistX, fistY);
    ctx.stroke();
    ctx.strokeStyle = c.top;
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.moveTo(armX, armY);
    ctx.lineTo(fistX, fistY);
    ctx.stroke();

    // Glowing martial gauntlet / boxing glove!
    ctx.fillStyle = c.gear;
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(fistX, fistY, fistR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(fistX - fistR * 0.28, fistY - fistR * 0.28, fistR * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFighter(ctx, f, time) {
    const def = f.def;
    const c = def.colors;
    const ds = f.drawScale || 1;
    const groundY = f.groundY;
    const airHeight = Math.max(0, groundY - f.y);

    // 1. Contact shadow (stretches wide horizontally when hero lies flat KO'd!)
    const shadowScale = Math.max(0.35, 1 - airHeight / 340);
    const isKO = f.state === 'ko';
    const flatProg = isKO ? Math.min(1, Math.abs(f.koRot || 0) / (Math.PI / 2)) : 0;
    ctx.save();
    ctx.translate(f.x - f.facing * (flatProg * 42 * ds), groundY + 4);
    ctx.fillStyle = `rgba(18, 28, 60, ${(0.32 + flatProg * 0.08) * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, (44 + flatProg * 44) * ds * shadowScale, 11 * ds * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Super-ready golden orbiting aura OR Final Boss towering aura!
    if (f.isBoss && f.hp > 0) {
      ctx.save();
      ctx.translate(f.x, f.y - 98 * ds);
      const bGrad = ctx.createRadialGradient(0, 0, 18 * ds, 0, 0, 105 * ds);
      bGrad.addColorStop(0, 'rgba(239, 68, 68, 0.32)');
      bGrad.addColorStop(0.55, 'rgba(250, 204, 21, 0.18)');
      bGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 105 * ds + Math.sin(time * 9) * 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (f.super >= 100 && f.hp > 0) {
      ctx.save();
      ctx.translate(f.x, f.y - 60 * ds);
      const auraR = 72 * ds;
      const auraGrad = ctx.createRadialGradient(0, 0, 12 * ds, 0, 0, auraR);
      auraGrad.addColorStop(0, 'rgba(255, 244, 120, 0.38)');
      auraGrad.addColorStop(0.6, 'rgba(255, 200, 30, 0.16)');
      auraGrad.addColorStop(1, 'rgba(255, 200, 30, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, auraR + Math.sin(time * 8) * 6, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 4; i++) {
        const a = time * 4 + (i * Math.PI) / 2;
        const sx = Math.cos(a) * 52 * ds;
        const sy = Math.sin(a) * 28 * ds + Math.sin(time * 6 + i) * 9 * ds;
        drawStar(ctx, sx, sy, 8.5 * ds, 3.8 * ds, 4, '#FFF59D', '#B45309', 1.8);
      }
      ctx.restore();
    }

    // 3. Transform into fighter local space
    ctx.save();
    ctx.translate(f.x, f.y);

    if (f.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0 && f.hp > 0) {
      ctx.globalAlpha = 0.72;
    }

    // Subtle alive breathing, walk bounce, and winner hop
    const isMoving = Math.abs(f.vx) > 25 && f.onGround;
    const isActingState = f.state === 'attack' || f.state === 'skill' || f.state === 'super';
    const breathe = Math.sin(time * 4.8 + (f.playerIndex || 0) * 1.4);
    const breathSX = (isActingState || f.state === 'hurt') ? 1 : (1 - breathe * 0.024);
    const breathSY = (isActingState || f.state === 'hurt') ? 1 : (1 + breathe * 0.032);
    const hasRealIdle = !!(getImage(def.spriteIdle) && getImage(def.spriteIdle).complete && getImage(def.spriteIdle).naturalWidth > 0);
    const useArticulatedGround = hasRealIdle && !isActingState && !isKO && f.state !== 'hurt' && f.state !== 'win' && f.onGround;
    const bob = isKO
      ? 0
      : f.state === 'win'
        ? -Math.abs(Math.sin(time * 9.5)) * 22
        : useArticulatedGround
          ? 0
          : isMoving
            ? -Math.abs(Math.sin(time * 16)) * 10
            : breathe * 2.5;

    const moveKind = f.moveKind || 'idle';
    const tilt = typeof f.animRot === 'number'
      ? f.animRot
      : (f.state === 'ko' ? -0.32 : f.state === 'hurt' ? -0.24 : isMoving ? 0.12 : 0);

    const offX = (f.animOffsetX || 0) * f.facing;
    const offY = (f.animOffsetY || 0) + (isKO ? (f.koLiftY || 0) * ds : 0);

    ctx.translate(offX, offY);
    ctx.scale(f.facing * f.scaleX * breathSX * ds, f.scaleY * breathSY * ds);
    ctx.translate(0, bob);
    if (isKO) {
      // Pivot around hip/lower-back so rotating -90° lays them cleanly flush on the floor!
      ctx.translate(0, -18);
      ctx.rotate(tilt);
      ctx.translate(0, 18);
    } else {
      ctx.rotate(tilt);
    }

    const mood = f.state === 'ko'
      ? 'ko'
      : f.state === 'win'
        ? 'win'
        : f.state === 'hurt'
          ? 'hit'
          : (f.state === 'attack' || f.state === 'skill' || f.state === 'super')
            ? 'attack'
            : (Math.sin(time * 1.9 + (f.playerIndex || 0) * 2.1) > 0.96 ? 'blink' : 'normal');

    const walkSwing = isMoving ? Math.sin(time * 16) * 14 : 0;
    const isActing = f.state === 'attack' || f.state === 'skill' || f.state === 'super';
    const activeMove = isActing ? moveKind : 'idle';

    // Prefer REAL illustrated full-body transparent PNG sprites!
    const idleImg = getImage(def.spriteIdle);
    const atkImg = getImage(def.spriteAtk);
    const hasIdle = idleImg && idleImg.complete && idleImg.naturalWidth > 0;
    const hasAtk = atkImg && atkImg.complete && atkImg.naturalWidth > 0;

    if (hasIdle) {
      const spriteImg = (isActing && hasAtk) ? atkImg : idleImg;
      const baseH = 152; // crisp local height (scales with f.drawScale ~1.54 => ~234px heroic presence!)
      const aspect = spriteImg.naturalWidth / spriteImg.naturalHeight;
      const drawH = baseH * (isActing && hasAtk ? 1.05 : 1.0);
      const drawW = drawH * aspect;
      // Nudge attack sprite slightly forward toward target for natural punch reach
      const lungeX = (isActing && hasAtk) ? drawW * 0.10 : 0;
      const dx = -drawW * 0.5 + lungeX;
      const dy = -drawH + 6;

      // Flowing Tekken/Dragon Ball afterimage ghosts during Skill 1 dash, Skill 2, and Combo 3!
      if (f.state === 'skill' || moveKind === 'combo3') {
        const ghostCount = moveKind === 'dash' ? 5 : 3;
        const stepX = moveKind === 'dash' ? 24 : 18;
        for (let g = ghostCount; g >= 1; g--) {
          drawTintedSprite(
            ctx,
            spriteImg,
            dx - g * stepX,
            dy + (moveKind === 'upper' ? g * 20 : moveKind === 'slam' && f.attackProgress > 0.42 ? -g * 22 : 0),
            drawW,
            drawH,
            g % 2 === 0 ? '#FFFFFF' : c.glow,
            Math.max(0.06, 0.34 - g * 0.055)
          );
        }
      }

      // Dynamic spiraling energy coils on Skill 2 uppercut / spin!
      if (moveKind === 'upper' || moveKind === 'spin') {
        ctx.save();
        ctx.lineCap = 'round';
        for (let k = 0; k < 2; k++) {
          ctx.strokeStyle = k === 0 ? c.slash[1] : '#FFFFFF';
          ctx.lineWidth = k === 0 ? 10 : 5;
          ctx.beginPath();
          const phase = time * 18 + k * Math.PI;
          ctx.ellipse(0, -drawH * (0.35 + k * 0.28), drawW * 0.56, 18, Math.sin(phase) * 0.25, 0, Math.PI * 1.4);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Dramatic golden aura burst behind hero on Skill 3 Ultimate
      if (f.state === 'super') {
        drawTintedSprite(ctx, spriteImg, dx - 7, dy - 7, drawW + 14, drawH + 14, '#FFE047', 0.52);
      }

      // Skin tint filter (Classic / Gold / Neon!)
      const skinDef = (window.ELUSHAN_DATA.SKINS || []).find((s) => s.id === f.skinId);
      const hasFilter = skinDef && skinDef.filter && skinDef.filter !== 'none';
      if (hasFilter) {
        ctx.save();
        ctx.filter = skinDef.filter;
      }

      // Articulated 3-zone rendering for REAL visible walking/running footsteps & planted idle feet!
      if (!isActing && !isKO && f.state !== 'hurt' && f.onGround && isMoving) {
        const sw = spriteImg.naturalWidth;
        const sh = spriteImg.naturalHeight;
        const hipRatio = 0.62;
        const upperH = drawH * 0.68; // slight overlap hides hip seam completely!
        const legSrcY = sh * hipRatio;
        const legSrcH = sh - legSrcY;
        const legDrawH = drawH * (1 - hipRatio);
        const legDrawY = dy + drawH * hipRatio;
        const halfSrcW = sw * 0.5;
        const halfDrawW = drawW * 0.5;

        const phase = f.walkPhase || (time * 16);
        const swing = Math.sin(phase);
        const bounceBody = -Math.abs(Math.cos(phase)) * 9;

        // Back / left leg (lifts & swings forward/back!)
        ctx.save();
        ctx.translate(dx + halfDrawW * 0.52 + swing * 15, legDrawY - Math.max(0, swing) * 14);
        ctx.rotate(-swing * 0.34);
        ctx.drawImage(spriteImg, 0, legSrcY, halfSrcW, legSrcH, -halfDrawW * 0.52, -4, halfDrawW + 3, legDrawH + 4);
        ctx.restore();

        // Front / right leg (opposite stride phase!)
        ctx.save();
        ctx.translate(dx + halfDrawW * 1.48 - swing * 15, legDrawY - Math.max(0, -swing) * 14);
        ctx.rotate(swing * 0.34);
        ctx.drawImage(spriteImg, halfSrcW, legSrcY, halfSrcW, legSrcH, -halfDrawW * 0.48, -4, halfDrawW + 3, legDrawH + 4);
        ctx.restore();

        // Upper body & waist (overlaps hip seam smoothly + rhythmic sway!)
        ctx.save();
        ctx.translate(dx + drawW * 0.5, dy + upperH);
        ctx.rotate(swing * 0.055);
        ctx.drawImage(spriteImg, 0, 0, sw, sh * 0.68, -drawW * 0.5, -upperH + bounceBody, drawW, upperH);
        ctx.restore();
      } else if (!isActing && !isKO && f.state !== 'hurt' && f.state !== 'win' && f.onGround) {
        // Alive idle: feet stay planted solidly while upper torso/head breathes!
        const sw = spriteImg.naturalWidth;
        const sh = spriteImg.naturalHeight;
        const hipRatio = 0.64;
        const legDrawY = dy + drawH * hipRatio;
        const upperH = drawH * 0.69;
        const breathY = breathe * 3.2;

        ctx.drawImage(spriteImg, 0, sh * hipRatio, sw, sh * (1 - hipRatio), dx, legDrawY, drawW, drawH * (1 - hipRatio));
        ctx.drawImage(spriteImg, 0, 0, sw, sh * 0.69, dx, dy + breathY, drawW, upperH);
      } else {
        ctx.drawImage(spriteImg, dx, dy, drawW, drawH);
      }

      if (hasFilter) {
        ctx.restore();
      }

      // Expressive KO dizzy face (@ @ + open mouth) and Hurt wince face (> <)!
      if (isKO || f.state === 'hurt') {
        drawFaceExpressionOverlay(ctx, def.id, c, dx, dy, drawW, drawH, isKO ? 'ko' : 'hurt', time);
      }

      // Crisp silhouette white impact flash on hit!
      if (f.hitFlash > 0) {
        drawTintedSprite(ctx, spriteImg, dx, dy, drawW, drawH, '#FFFFFF', Math.min(0.88, f.hitFlash * 5.2));
      }
    } else {
      // Fallback vector hero if PNGs are still loading
      drawHumanHero(ctx, def, time, walkSwing, activeMove, f.attackProgress || 0, mood);
      if (f.hitFlash > 0) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, f.hitFlash * 5)})`;
        ctx.fillRect(-120, -170, 240, 210);
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    // Dynamic Tekken-style smear arcs per move!
    if ((f.state === 'attack' || f.state === 'skill') && f.attackProgress > 0.12 && f.attackProgress < 0.85) {
      const p = (f.attackProgress - 0.12) / 0.73;
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI);
      ctx.lineCap = 'round';
      if (moveKind === 'upper' || moveKind === 'spin') {
        ctx.strokeStyle = c.slash[1];
        ctx.lineWidth = 22 * (1 - p * 0.35);
        ctx.beginPath();
        ctx.arc(20, -68, 68, 0.7 - p * 0.5, -1.75);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 10 * (1 - p * 0.3);
        ctx.beginPath();
        ctx.arc(24, -68, 72, 0.55 - p * 0.4, -1.65);
        ctx.stroke();
      } else if (moveKind === 'dash') {
        ctx.fillStyle = c.slash[1];
        ctx.beginPath();
        ctx.moveTo(-50, -78);
        ctx.lineTo(86, -52);
        ctx.lineTo(-50, -24);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(10, -52);
        ctx.lineTo(94, -52);
        ctx.stroke();
      } else {
        const startA = moveKind === 'combo3' ? -1.5 : -1.1;
        const endA = moveKind === 'combo3' ? 1.1 : 0.78;
        ctx.strokeStyle = c.slash[0];
        ctx.lineWidth = (moveKind === 'combo3' ? 24 : 18) * (1 - p * 0.35);
        ctx.beginPath();
        ctx.arc(26, -56, moveKind === 'combo3' ? 74 : 62, startA + p * 0.4, endA + p * 0.3);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 9 * (1 - p * 0.3);
        ctx.beginPath();
        ctx.arc(30, -56, moveKind === 'combo3' ? 78 : 66, startA + 0.12 + p * 0.4, endA - 0.08 + p * 0.3);
        ctx.stroke();
      }
      drawStar(ctx, 82, -56 + (p - 0.5) * 42, 12, 5, 4, '#FFFFFF', c.slash[1], 2);
      ctx.restore();
    }

    ctx.restore();

    // 4. Orbiting dizzy stars positioned right over the FALLEN head when KO'd!
    if (f.isBoss && f.state !== 'ko') {
      ctx.save();
      ctx.translate(f.x, f.y - 166 * ds + Math.sin(time * 5) * 4);
      ctx.font = `${Math.round(30 * ds)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('👑', 0, 0);
      ctx.restore();
    }
    if (f.state === 'ko') {
      const headOffsetX = -f.facing * (flatProg * 98 * ds);
      const headOffsetY = -((1 - flatProg) * 148 + flatProg * 86) * ds;
      ctx.save();
      ctx.translate(f.x + headOffsetX, f.y + headOffsetY);
      for (let i = 0; i < 3; i++) {
        const a = time * 5.2 + (i * Math.PI * 2) / 3;
        drawStar(ctx, Math.cos(a) * 34 * ds, Math.sin(a) * 11 * ds, 10.5 * ds, 4.6 * ds, 5, '#FFE047', '#92400E', 2.4);
      }
      ctx.restore();
    }
  }

  function drawProjectile(ctx, p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.spin ? time * 12 * (p.vx >= 0 ? 1 : -1) : 0);

    const g = ctx.createRadialGradient(0, 0, 6, 0, 0, p.radius * 1.9);
    g.addColorStop(0, p.glow);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    if (p.kind === 'meteor') {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#1E2749';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawStar(ctx, 0, 0, p.radius * 0.72, p.radius * 0.34, 5, '#EF4444', '#FEF08A', 2);
    } else if (p.kind === 'volt') {
      drawStar(ctx, 0, 0, p.radius * 1.25, p.radius * 0.55, 6, '#7DD3FC', '#1E3A8A', 3.8);
      drawStar(ctx, 0, 0, p.radius * 0.72, p.radius * 0.3, 6, '#FEF08A', null);
    } else if (p.kind === 'shuriken') {
      drawStar(ctx, 0, 0, p.radius * 1.25, p.radius * 0.42, 4, '#F9A8D4', '#312E81', 3.6);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const fg = ctx.createRadialGradient(-6, -6, 4, 0, 0, p.radius);
      fg.addColorStop(0, '#FFFFFF');
      fg.addColorStop(0.4, '#FEF08A');
      fg.addColorStop(0.75, '#FB923C');
      fg.addColorStop(1, '#EF4444');
      ctx.fillStyle = fg;
      ctx.strokeStyle = '#3B1221';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPowerUp(ctx, item, time) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(Math.sin(time * 3 + item.seed) * 0.14);

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-16, -24); ctx.lineTo(-6, 0);
    ctx.moveTo(16, -24); ctx.lineTo(6, 0);
    ctx.stroke();

    ctx.fillStyle = item.type === 'heal' ? '#FF758F' : '#FACC15';
    ctx.strokeStyle = '#1E2749';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -28, 22, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const glow = ctx.createRadialGradient(0, 4, 4, 0, 4, 28);
    glow.addColorStop(0, item.type === 'heal' ? 'rgba(255, 117, 143, 0.7)' : 'rgba(255, 220, 70, 0.85)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 4, 28, 0, Math.PI * 2);
    ctx.fill();

    if (item.type === 'heal') {
      ctx.fillStyle = '#FF4D6D';
      ctx.strokeStyle = '#1E2749';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 17);
      ctx.bezierCurveTo(-22, 3, -18, -14, 0, -4);
      ctx.bezierCurveTo(18, -14, 22, 3, 0, 17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(-6, -2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawStar(ctx, 0, 4, 17, 8, 5, '#FFE047', '#1E2749', 3);
      drawStar(ctx, 0, 4, 8, 4, 5, '#FFFFFF', null);
    }
    ctx.restore();
  }

  function drawParticle(ctx, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot || 0);
    if (p.shape === 'star') {
      drawStar(ctx, 0, 0, p.size, p.size * 0.45, 5, p.color, p.stroke || null, 1.5);
    } else if (p.shape === 'rect') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
    } else if (p.shape === 'petal') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'streak') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.5, (p.height || 5) * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.lineWidth || 5;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPopup(ctx, pop) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pop.alpha);
    ctx.translate(pop.x, pop.y);
    ctx.rotate(pop.rot || 0);
    ctx.scale(pop.scale, pop.scale);
    ctx.font = `900 ${pop.size}px "Fredoka", "Nunito", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#1E2749';
    ctx.strokeText(pop.text, 0, 0);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, 0, 0);
    ctx.restore();
  }

  function drawPreviewFighter(canvas, fighterId, time, mood = 'happy', skinId = 'classic') {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const def = window.ELUSHAN_DATA.FIGHTERS.find((x) => x.id === fighterId) || window.ELUSHAN_DATA.FIGHTERS[0];
    const mock = {
      def,
      x: w * 0.5,
      y: h - 14,
      groundY: h - 14,
      vx: 0,
      facing: 1,
      scaleX: 1.02,
      scaleY: 1.02,
      drawScale: 0.98,
      skinId,
      state: mood === 'win' ? 'win' : 'idle',
      moveKind: 'idle',
      super: mood === 'win' ? 100 : 0,
      hp: 200,
      hitFlash: 0,
      invulnTimer: 0,
      attackProgress: 0,
      playerIndex: 0
    };
    drawFighter(ctx, mock, time);
  }

  function drawPortraitDataUrl(fighterId) {
    const def = window.ELUSHAN_DATA.FIGHTERS.find((x) => x.id === fighterId) || window.ELUSHAN_DATA.FIGHTERS[0];
    const c = def.colors;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createRadialGradient(size * 0.5, size * 0.5, 16, size * 0.5, size * 0.5, size * 0.72);
    bg.addColorStop(0, '#FEF08A');
    bg.addColorStop(0.55, c.glow);
    bg.addColorStop(1, c.topShade || c.outline);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(size * 0.5, size * 0.52);
    for (let i = 0; i < 14; i++) {
      ctx.rotate((Math.PI * 2) / 14);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-16, -size);
      ctx.lineTo(16, -size);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawStar(ctx, 42, 54, 14, 5, 4, 'rgba(255,255,255,0.85)', null);
    drawStar(ctx, 214, 62, 11, 4, 4, 'rgba(255,255,255,0.75)', null);

    const mock = {
      def,
      x: size * 0.48,
      y: size * 1.38,
      groundY: 9999,
      vx: 0,
      facing: 1,
      scaleX: 2.35,
      scaleY: 2.35,
      drawScale: 1,
      state: 'idle',
      moveKind: 'idle',
      super: 0,
      hp: 200,
      hitFlash: 0,
      invulnTimer: 0,
      attackProgress: 0,
      playerIndex: 0
    };
    drawFighter(ctx, mock, 0.5);

    return canvas.toDataURL('image/png');
  }

  return {
    preloadAll,
    drawStage,
    drawFighter,
    drawProjectile,
    drawPowerUp,
    drawParticle,
    drawPopup,
    drawPreviewFighter,
    drawPortraitDataUrl
  };
})();
