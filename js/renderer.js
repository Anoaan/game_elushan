// Rich cel-shaded Canvas 2D fighter renderer, stage painter, projectiles, and VFX.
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
    window.ELUSHAN_DATA.FIGHTERS.forEach((f) => getImage(f.portrait));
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
      // Cover fit anchored slightly toward the bottom so the painted arena floor aligns with groundY!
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
      // Gently line up bottom 20% of the image with groundY
      const desiredImgFloor = drawH * 0.805;
      drawY = groundY - desiredImgFloor;
      drawY = Math.min(0, Math.max(h - drawH, drawY));
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      // Subtle atmospheric sheen along the horizon to make fighters POP off the background!
      const haze = ctx.createLinearGradient(0, groundY - 220, 0, groundY + 12);
      haze.addColorStop(0, 'rgba(255, 255, 255, 0)');
      haze.addColorStop(0.85, 'rgba(255, 255, 255, 0.14)');
      haze.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, groundY - 220, w, 232);

      // Soft ground strip darkening below feet so contact shadows read richly
      const floorShade = ctx.createLinearGradient(0, groundY - 4, 0, groundY + 34);
      floorShade.addColorStop(0, 'rgba(20, 28, 56, 0.16)');
      floorShade.addColorStop(1, 'rgba(20, 28, 56, 0)');
      ctx.fillStyle = floorShade;
      ctx.fillRect(0, groundY - 4, w, 38);
    } else {
      // Premium procedural fallback illustration
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, stage.skyTop);
      sky.addColorStop(1, stage.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sunbeams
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

      // Fluffy clouds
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

      // Rolling hills / stylized skyline / dojo silhouette
      if (stage.id === 'dojo') {
        // Sakura hills + distant pavilion
        ctx.fillStyle = '#F9A8D4';
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.quadraticCurveTo(w * 0.25, groundY - 190, w * 0.5, groundY - 110);
        ctx.quadraticCurveTo(w * 0.78, groundY - 210, w, groundY - 90);
        ctx.lineTo(w, groundY);
        ctx.closePath();
        ctx.fill();

        // Cozy pavilion silhouette in center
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

        // Side glowing lanterns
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
      } else {
        ctx.fillStyle = stage.id === 'dino' ? '#58C472' : '#7DD3FC';
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.quadraticCurveTo(w * 0.22, groundY - 160, w * 0.48, groundY - 80);
        ctx.quadraticCurveTo(w * 0.78, groundY - 180, w, groundY - 70);
        ctx.lineTo(w, groundY);
        ctx.closePath();
        ctx.fill();
      }

      // Stylized arena floor
      const floorGrad = ctx.createLinearGradient(0, groundY, 0, h);
      floorGrad.addColorStop(0, stage.groundTop);
      floorGrad.addColorStop(1, stage.groundBottom);
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, groundY, w, h - groundY);

      ctx.fillStyle = stage.floorTrim;
      ctx.fillRect(0, groundY, w, 10);
      ctx.strokeStyle = 'rgba(30, 39, 73, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();
    }
  }

  function drawEyes(ctx, x, y, mood, eyeColor = '#1E2749', isVisor = false, visorGlow = '#FACC15') {
    ctx.save();
    const offsets = [-11, 13];
    offsets.forEach((ox, i) => {
      const ex = x + ox;
      const ey = y;
      if (isVisor) {
        ctx.strokeStyle = visorGlow;
        ctx.fillStyle = visorGlow;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        if (mood === 'win' || mood === 'happy') {
          ctx.beginPath();
          ctx.arc(ex, ey + 2, 7.5, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else if (mood === 'ko') {
          ctx.beginPath();
          ctx.arc(ex, ey, 6, 0, Math.PI * 1.7);
          ctx.stroke();
        } else if (mood === 'hit') {
          ctx.beginPath();
          ctx.moveTo(ex - 5, ey - 5);
          ctx.lineTo(ex + 5, ey + 5);
          ctx.moveTo(ex + 5, ey - 5);
          ctx.lineTo(ex - 5, ey + 5);
          ctx.stroke();
        } else if (mood === 'attack') {
          ctx.beginPath();
          ctx.moveTo(ex - 7, ey - 4 + (i === 0 ? 0 : 2));
          ctx.lineTo(ex + 7, ey - 2 + (i === 0 ? 2 : 0));
          ctx.lineTo(ex + 5, ey + 6);
          ctx.lineTo(ex - 5, ey + 6);
          ctx.closePath();
          ctx.fill();
        } else if (mood === 'blink') {
          ctx.beginPath();
          ctx.moveTo(ex - 7, ey);
          ctx.lineTo(ex + 7, ey);
          ctx.stroke();
        } else {
          drawRoundedRect(ctx, ex - 6.5, ey - 7.5, 13, 15, 6);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(ex - 2, ey - 3, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      if (mood === 'win' || mood === 'happy') {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, ey + 3, 7, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else if (mood === 'ko') {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let t = 0; t < 16; t++) {
          const ang = t * 0.7;
          const r = t * 0.48;
          const px = ex + Math.cos(ang) * r;
          const py = ey + Math.sin(ang) * r;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else if (mood === 'blink') {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - 6, ey + 1);
        ctx.lineTo(ex + 6, ey + 1);
        ctx.stroke();
      } else if (mood === 'hit') {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - 5, ey - 5);
        ctx.lineTo(ex + 5, ey + 5);
        ctx.moveTo(ex + 5, ey - 5);
        ctx.lineTo(ex - 5, ey + 5);
        ctx.stroke();
      } else {
        // Expressive glossy anime-cartoon eye
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 8.2, 9.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.ellipse(ex + 2, ey + 0.5, 5.1, 6.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Sparkle highlights
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex + 0.2, ey - 2.6, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex + 3.4, ey + 2.8, 1.3, 0, Math.PI * 2);
        ctx.fill();

        if (mood === 'attack') {
          // Determined eyebrow
          ctx.strokeStyle = eyeColor;
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          if (i === 0) {
            ctx.moveTo(ex - 8, ey - 10);
            ctx.lineTo(ex + 7, ey - 6);
          } else {
            ctx.moveTo(ex - 7, ey - 6);
            ctx.lineTo(ex + 8, ey - 11);
          }
          ctx.stroke();
        }
      }
    });
    ctx.restore();
  }

  function drawFighter(ctx, f, time) {
    const def = f.def;
    const c = def.colors;
    const groundY = f.groundY;
    const airHeight = Math.max(0, groundY - f.y);

    // 1. Contact ground shadow
    const shadowScale = Math.max(0.35, 1 - airHeight / 280);
    ctx.save();
    ctx.translate(f.x, groundY + 4);
    ctx.fillStyle = `rgba(18, 28, 60, ${0.28 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 44 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Super-ready golden orbiting aura!
    if (f.super >= 100 && f.hp > 0) {
      ctx.save();
      ctx.translate(f.x, f.y - 54);
      const auraGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, 68);
      auraGrad.addColorStop(0, 'rgba(255, 244, 120, 0.34)');
      auraGrad.addColorStop(0.65, 'rgba(255, 200, 30, 0.14)');
      auraGrad.addColorStop(1, 'rgba(255, 200, 30, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 68 + Math.sin(time * 8) * 5, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 4; i++) {
        const a = time * 3.8 + (i * Math.PI) / 2;
        const sx = Math.cos(a) * 54;
        const sy = Math.sin(a) * 26 + Math.sin(time * 6 + i) * 10;
        drawStar(ctx, sx, sy, 8, 3.6, 4, '#FFF59D', '#B45309', 1.8);
      }
      ctx.restore();
    }

    // 3. Transform into fighter local space (facing right by default)
    ctx.save();
    ctx.translate(f.x, f.y);

    // Invulnerability shimmer
    if (f.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0 && f.hp > 0) {
      ctx.globalAlpha = 0.72;
    }

    // Subtle idle / walk / win bounce
    const isMoving = Math.abs(f.vx) > 20 && f.onGround;
    const bob = f.state === 'ko'
      ? 0
      : f.state === 'win'
        ? -Math.abs(Math.sin(time * 9)) * 18
        : isMoving
          ? -Math.abs(Math.sin(time * 14)) * 9
          : Math.sin(time * 4.5 + (f.playerIndex || 0)) * 3.2;

    const tilt = f.state === 'ko'
      ? -0.22
      : f.state === 'hurt'
        ? -0.24
        : f.state === 'attack' || f.state === 'super'
          ? 0.14
          : isMoving
            ? 0.08
            : 0;

    ctx.scale(f.facing * f.scaleX, f.scaleY);
    ctx.translate(0, bob);
    ctx.rotate(tilt);

    const mood = f.state === 'ko'
      ? 'ko'
      : f.state === 'win'
        ? 'win'
        : f.state === 'hurt'
          ? 'hit'
          : f.state === 'attack' || f.state === 'super'
            ? 'attack'
            : (Math.sin(time * 1.9 + (f.playerIndex || 0) * 2.1) > 0.96 ? 'blink' : 'normal');

    const walkSwing = isMoving ? Math.sin(time * 15) * 12 : 0;
    const atkPunch = f.state === 'attack' ? Math.sin(Math.min(1, f.attackProgress) * Math.PI) : (f.state === 'super' ? 1 : 0);

    // Draw specific hero art
    if (def.id === 'rexo') {
      drawRexO(ctx, c, time, walkSwing, atkPunch, mood);
    } else if (def.id === 'volt9') {
      drawVolt9(ctx, c, time, walkSwing, atkPunch, mood, airHeight > 8);
    } else if (def.id === 'kiko') {
      drawKiko(ctx, c, time, walkSwing, atkPunch, mood);
    } else {
      drawPyro(ctx, c, time, walkSwing, atkPunch, mood);
    }

    // White comic hit-flash overlay feel (subtle glowing star burst on body)
    if (f.hitFlash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, f.hitFlash * 5)})`;
      ctx.fillRect(-120, -160, 240, 200);
      ctx.globalCompositeOperation = 'source-over';
    }

    // Slash smear arc during attack!
    if (f.state === 'attack' && f.attackProgress > 0.14 && f.attackProgress < 0.78) {
      const p = (f.attackProgress - 0.14) / 0.64;
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI);
      const startA = -1.25 + p * 0.45;
      const endA = 0.85 + p * 0.35;
      ctx.lineCap = 'round';

      ctx.strokeStyle = c.slash[0];
      ctx.lineWidth = 22 * (1 - p * 0.4);
      ctx.beginPath();
      ctx.arc(30, -52, 66, startA, endA);
      ctx.stroke();

      ctx.strokeStyle = c.slash[2];
      ctx.lineWidth = 10 * (1 - p * 0.35);
      ctx.beginPath();
      ctx.arc(34, -52, 70, startA + 0.15, endA - 0.08);
      ctx.stroke();

      drawStar(ctx, 84, -48 + (p - 0.5) * 38, 12, 5, 4, '#FFFFFF', c.slash[1], 2);
      ctx.restore();
    }

    ctx.restore();

    // 4. Orbiting dizzy stars when KO'd (super cute!)
    if (f.state === 'ko') {
      ctx.save();
      ctx.translate(f.x, f.y - 102);
      for (let i = 0; i < 3; i++) {
        const a = time * 4.5 + (i * Math.PI * 2) / 3;
        drawStar(ctx, Math.cos(a) * 32, Math.sin(a) * 10, 9.5, 4.2, 5, '#FFE047', '#92400E', 2);
      }
      ctx.restore();
    }
  }

  function drawRexO(ctx, c, time, walkSwing, atkPunch, mood) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4.2;

    // Wagging chunky tail
    const wag = Math.sin(time * 7) * 6;
    ctx.save();
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.moveTo(-20, -28);
    ctx.quadraticCurveTo(-56, -34 + wag, -68, -56 + wag);
    ctx.quadraticCurveTo(-48, -14 + wag * 0.5, -18, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Golden back spikes
    const spikes = [
      { x: -34, y: -56 },
      { x: -30, y: -74 },
      { x: -18, y: -92 }
    ];
    spikes.forEach((s) => {
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(s.x + 6, s.y - 6);
      ctx.lineTo(s.x - 10, s.y + 4);
      ctx.lineTo(s.x + 8, s.y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Back leg
    ctx.fillStyle = c.bodyDark;
    drawRoundedRect(ctx, -20 - walkSwing * 0.8, -24, 22, 24, 10);
    ctx.fill();
    ctx.stroke();

    // Body
    const bodyGrad = ctx.createLinearGradient(-28, -68, 28, -6);
    bodyGrad.addColorStop(0, c.bodyLight);
    bodyGrad.addColorStop(0.55, c.body);
    bodyGrad.addColorStop(1, c.bodyDark);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(-2, -40, 31, 30, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream belly
    ctx.fillStyle = c.belly;
    ctx.beginPath();
    ctx.ellipse(12, -36, 17, 21, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Front leg
    ctx.fillStyle = c.body;
    drawRoundedRect(ctx, 2 + walkSwing * 0.8, -24, 23, 24, 10);
    ctx.fill();
    ctx.stroke();
    // Cute toe shine
    ctx.fillStyle = c.belly;
    ctx.beginPath();
    ctx.arc(21 + walkSwing * 0.8, -6, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Red flowing headband tails
    const flutter = Math.sin(time * 10) * 6;
    ctx.fillStyle = c.gear;
    ctx.beginPath();
    ctx.moveTo(-26, -88);
    ctx.quadraticCurveTo(-50, -96 + flutter, -62, -78 + flutter);
    ctx.lineTo(-48, -72 + flutter);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Big adorable head
    const headGrad = ctx.createRadialGradient(-6, -98, 6, 4, -84, 46);
    headGrad.addColorStop(0, c.bodyLight);
    headGrad.addColorStop(0.65, c.body);
    headGrad.addColorStop(1, c.bodyDark);
    ctx.fillStyle = headGrad;
    drawRoundedRect(ctx, -30, -114, 72, 54, 24);
    ctx.fill();
    ctx.stroke();

    // Top glossy pill highlight
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.ellipse(-6, -104, 15, 5.5, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Red headband wrap
    ctx.fillStyle = c.gear;
    drawRoundedRect(ctx, -31, -98, 70, 12, 6);
    ctx.fill();
    ctx.stroke();

    // Snout smile / roar
    ctx.fillStyle = c.belly;
    ctx.beginPath();
    ctx.ellipse(26, -70, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    if (mood === 'attack') {
      ctx.fillStyle = '#B91C1C';
      ctx.ellipse(27, -69, 11, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(20, -74);
      ctx.lineTo(24, -67);
      ctx.lineTo(28, -74);
      ctx.fill();
    } else {
      ctx.arc(24, -72, 10, 0.15, Math.PI * 0.78);
      ctx.stroke();
    }

    // Cheek blush
    ctx.fillStyle = 'rgba(255, 110, 130, 0.45)';
    ctx.beginPath();
    ctx.ellipse(3, -72, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    drawEyes(ctx, 10, -82, mood, c.outline);

    // Front stubby arm (punches out with comic stretch!)
    const reach = atkPunch * 28;
    ctx.fillStyle = c.body;
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(22 + reach, -44 - atkPunch * 4, 13 + atkPunch * 5, 9.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function drawVolt9(ctx, c, time, walkSwing, atkPunch, mood, airborne) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4.2;

    // Jetpack flame when jumping / attacking
    if (airborne || atkPunch > 0.2) {
      const fLen = 18 + Math.sin(time * 32) * 8;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(-36, -34);
      ctx.lineTo(-42, -34 + fLen);
      ctx.lineTo(-24, -34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(-34, -34);
      ctx.lineTo(-37, -34 + fLen * 0.65);
      ctx.lineTo(-28, -34);
      ctx.closePath();
      ctx.fill();
    }

    // Jetpack pod
    ctx.fillStyle = '#F59E0B';
    drawRoundedRect(ctx, -40, -60, 18, 28, 7);
    ctx.fill();
    ctx.stroke();

    // Feet
    ctx.fillStyle = c.bodyDark;
    drawRoundedRect(ctx, -20 - walkSwing * 0.7, -20, 20, 20, 8);
    ctx.fill();
    ctx.stroke();

    // Body armor
    const bGrad = ctx.createLinearGradient(-26, -64, 28, -14);
    bGrad.addColorStop(0, c.bodyLight);
    bGrad.addColorStop(0.55, c.body);
    bGrad.addColorStop(1, c.bodyDark);
    ctx.fillStyle = bGrad;
    drawRoundedRect(ctx, -26, -62, 54, 42, 16);
    ctx.fill();
    ctx.stroke();

    // Glowing core badge
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, -8, -50, 24, 18, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.accent;
    drawStar(ctx, 4, -41, 7, 3.2, 4, '#FACC15', '#B45309', 1.6);

    // Front foot
    ctx.fillStyle = c.body;
    drawRoundedRect(ctx, 4 + walkSwing * 0.7, -20, 21, 20, 8);
    ctx.fill();
    ctx.stroke();

    // Bobbing golden antenna
    const antWob = Math.sin(time * 9) * 4;
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -116);
    ctx.quadraticCurveTo(antWob, -130, antWob * 1.4, -136);
    ctx.stroke();
    drawStar(ctx, antWob * 1.4, -140, 10, 4.6, 5, '#FACC15', c.outline, 2.6);

    // Side ear headphones
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(-30, -89, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big glossy helmet head
    const hGrad = ctx.createLinearGradient(-32, -118, 36, -60);
    hGrad.addColorStop(0, '#FFFFFF');
    hGrad.addColorStop(0.35, c.bodyLight);
    hGrad.addColorStop(0.75, c.body);
    hGrad.addColorStop(1, c.bodyDark);
    ctx.fillStyle = hGrad;
    drawRoundedRect(ctx, -32, -116, 68, 56, 22);
    ctx.fill();
    ctx.stroke();

    // Gloss highlight
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-6, -108, 16, 5, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Dark curved visor
    ctx.fillStyle = '#0F172A';
    drawRoundedRect(ctx, -18, -102, 50, 30, 12);
    ctx.fill();
    ctx.stroke();

    // Visor glowing eyes
    drawEyes(ctx, 8, -87, mood, c.outline, true, c.accent);

    // Stretchy spring rocket fist!
    const reach = atkPunch * 38;
    if (atkPunch > 0.1) {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(16, -42);
      ctx.lineTo(24 + reach, -42);
      ctx.stroke();
    }
    ctx.fillStyle = c.bodyLight;
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(24 + reach, -42, 13 + atkPunch * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(24 + reach, -42, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawKiko(ctx, c, time, walkSwing, atkPunch, mood) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4.2;

    // Swishing ninja cat tail
    const swish = Math.sin(time * 9) * 9;
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.quadraticCurveTo(-52, -32 + swish, -56, -64 + swish);
    ctx.stroke();
    ctx.strokeStyle = c.body;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.quadraticCurveTo(-52, -32 + swish, -56, -64 + swish);
    ctx.stroke();
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = c.outline;

    // Flowing indigo ninja scarf tail
    const sc = Math.sin(time * 12) * 8;
    ctx.fillStyle = c.gear;
    ctx.beginPath();
    ctx.moveTo(-18, -62);
    ctx.quadraticCurveTo(-52, -62 + sc, -70, -44 + sc);
    ctx.lineTo(-58, -32 + sc);
    ctx.quadraticCurveTo(-40, -48 + sc * 0.5, -14, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Back foot
    ctx.fillStyle = c.bodyDark;
    drawRoundedRect(ctx, -18 - walkSwing * 0.9, -20, 18, 20, 9);
    ctx.fill();
    ctx.stroke();

    // Agile ninja body
    ctx.fillStyle = c.gear;
    ctx.beginPath();
    ctx.ellipse(0, -38, 25, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Golden sash belt
    ctx.fillStyle = '#FACC15';
    drawRoundedRect(ctx, -23, -34, 46, 8, 4);
    ctx.fill();
    ctx.stroke();

    // Front foot
    ctx.fillStyle = c.body;
    drawRoundedRect(ctx, 4 + walkSwing * 0.9, -20, 19, 20, 9);
    ctx.fill();
    ctx.stroke();

    // Cat ears
    const drawEar = (bx, by, rot) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.moveTo(-12, 6);
      ctx.lineTo(0, -18);
      ctx.lineTo(12, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath();
      ctx.moveTo(-5.5, 4);
      ctx.lineTo(0, -9);
      ctx.lineTo(5.5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawEar(-18, -108, -0.25);
    drawEar(22, -108, 0.25);

    // Big cute round cat head
    const hGrad = ctx.createRadialGradient(-4, -98, 6, 4, -84, 42);
    hGrad.addColorStop(0, c.bodyLight);
    hGrad.addColorStop(0.6, c.body);
    hGrad.addColorStop(1, c.bodyDark);
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.ellipse(3, -86, 35, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream muzzle cheeks
    ctx.fillStyle = c.belly;
    ctx.beginPath();
    ctx.ellipse(12, -73, 21, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cobalt headband with metal star emblem
    ctx.fillStyle = c.gear;
    drawRoundedRect(ctx, -31, -106, 68, 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    drawRoundedRect(ctx, 2, -107, 22, 14, 5);
    ctx.fill();
    ctx.stroke();
    drawStar(ctx, 13, -100, 5.5, 2.4, 4, '#FACC15', null);

    // Scarf collar
    ctx.fillStyle = c.gear;
    drawRoundedRect(ctx, -25, -62, 54, 12, 6);
    ctx.fill();
    ctx.stroke();

    // Cute nose & smile
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(16, -75, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(12, -70, 5, 0.2, Math.PI * 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(21, -70, 5, 0.1, Math.PI * 0.8);
    ctx.stroke();

    // Whiskers
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(28, -74); ctx.lineTo(39, -77);
    ctx.moveTo(28, -70); ctx.lineTo(40, -69);
    ctx.stroke();

    // Eyes
    drawEyes(ctx, 8, -86, mood, c.outline);

    // Paw punch
    const reach = atkPunch * 30;
    ctx.fillStyle = c.belly;
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(22 + reach, -44, 11 + atkPunch * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (atkPunch > 0.25) {
      drawStar(ctx, 36 + reach, -44, 10, 4.2, 4, '#FACC15', '#312E81', 2);
    }
  }

  function drawPyro(ctx, c, time, walkSwing, atkPunch, mood) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4.2;

    // Flapping cute dragon wing
    const flap = Math.sin(time * 12) * 0.28 + (atkPunch * 0.35);
    ctx.save();
    ctx.translate(-14, -54);
    ctx.rotate(-0.4 + flap);
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-28, -28, -42, -8);
    ctx.quadraticCurveTo(-28, 2, -26, 14);
    ctx.quadraticCurveTo(-12, 8, 0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Swaying flame-tip tail
    const tw = Math.sin(time * 8) * 7;
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.moveTo(-18, -28);
    ctx.quadraticCurveTo(-52, -26 + tw, -62, -48 + tw);
    ctx.quadraticCurveTo(-44, -10 + tw * 0.5, -16, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing teardrop ember flame
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(-62, -52 + tw, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-61, -50 + tw, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Back leg
    ctx.fillStyle = c.bodyDark;
    drawRoundedRect(ctx, -19 - walkSwing * 0.8, -22, 20, 22, 10);
    ctx.fill();
    ctx.stroke();

    // Body
    const bGrad = ctx.createLinearGradient(-26, -68, 28, -8);
    bGrad.addColorStop(0, c.bodyLight);
    bGrad.addColorStop(0.55, c.body);
    bGrad.addColorStop(1, c.bodyDark);
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.ellipse(0, -38, 29, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden-cream belly
    ctx.fillStyle = c.belly;
    ctx.beginPath();
    ctx.ellipse(12, -35, 16, 20, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Front leg
    ctx.fillStyle = c.body;
    drawRoundedRect(ctx, 3 + walkSwing * 0.8, -22, 21, 22, 10);
    ctx.fill();
    ctx.stroke();

    // Cute curved golden horns
    [
      { x: -16, y: -108, r: -0.45 },
      { x: 14, y: -112, r: 0.25 }
    ].forEach((h) => {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.r);
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(-7, 6);
      ctx.quadraticCurveTo(0, -18, 6, -18);
      ctx.quadraticCurveTo(8, -4, 7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Big adorable dragon head
    const hGrad = ctx.createRadialGradient(-4, -98, 6, 6, -82, 44);
    hGrad.addColorStop(0, c.bodyLight);
    hGrad.addColorStop(0.65, c.body);
    hGrad.addColorStop(1, c.bodyDark);
    ctx.fillStyle = hGrad;
    drawRoundedRect(ctx, -30, -112, 68, 52, 24);
    ctx.fill();
    ctx.stroke();

    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-6, -102, 14, 5, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Snout
    ctx.fillStyle = c.belly;
    ctx.beginPath();
    ctx.ellipse(25, -72, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 3;
    if (mood === 'attack') {
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.arc(28, -72, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(28, -72, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(24, -74, 8, 0.2, Math.PI * 0.8);
      ctx.stroke();
    }

    // Cheek sparkle blush
    ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.beginPath();
    ctx.ellipse(3, -72, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    drawEyes(ctx, 8, -84, mood, c.outline);

    // Front fiery puff paw
    const reach = atkPunch * 28;
    ctx.fillStyle = c.body;
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(22 + reach, -44, 11 + atkPunch * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (atkPunch > 0.2) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(32 + reach, -44, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawProjectile(ctx, p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.spin ? time * 12 * (p.vx >= 0 ? 1 : -1) : 0);

    // Outer radiant glow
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
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawStar(ctx, 0, 0, p.radius * 0.72, p.radius * 0.34, 5, '#4ADE80', '#166534', 2);
    } else if (p.kind === 'volt') {
      drawStar(ctx, 0, 0, p.radius * 1.25, p.radius * 0.55, 6, '#7DD3FC', '#1E3A8A', 3.5);
      drawStar(ctx, 0, 0, p.radius * 0.72, p.radius * 0.3, 6, '#FEF08A', null);
    } else if (p.kind === 'shuriken') {
      drawStar(ctx, 0, 0, p.radius * 1.25, p.radius * 0.42, 4, '#FDE047', '#312E81', 3.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Rainbow fireball!
      const fg = ctx.createRadialGradient(-6, -6, 4, 0, 0, p.radius);
      fg.addColorStop(0, '#FFFFFF');
      fg.addColorStop(0.4, '#FEF08A');
      fg.addColorStop(0.75, '#FB923C');
      fg.addColorStop(1, '#FF4D6D');
      ctx.fillStyle = fg;
      ctx.strokeStyle = '#3B1221';
      ctx.lineWidth = 3.5;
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
    const sway = Math.sin(time * 3 + item.seed) * 0.14;
    ctx.rotate(sway);

    // Cute parachute strings + balloon
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-16, -24); ctx.lineTo(-6, 0);
    ctx.moveTo(16, -24); ctx.lineTo(6, 0);
    ctx.stroke();

    // Pastel balloon canopy
    ctx.fillStyle = item.type === 'heal' ? '#FF758F' : '#FACC15';
    ctx.strokeStyle = '#1E2749';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -28, 22, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glow halo
    const glow = ctx.createRadialGradient(0, 4, 4, 0, 4, 28);
    glow.addColorStop(0, item.type === 'heal' ? 'rgba(255, 117, 143, 0.7)' : 'rgba(255, 220, 70, 0.85)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 4, 28, 0, Math.PI * 2);
    ctx.fill();

    // Main token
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

  function drawPreviewFighter(canvas, fighterId, time, mood = 'happy') {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const def = window.ELUSHAN_DATA.FIGHTERS.find((x) => x.id === fighterId) || window.ELUSHAN_DATA.FIGHTERS[0];
    const mock = {
      def,
      x: w * 0.5,
      y: h - 22,
      groundY: h - 22,
      vx: 0,
      facing: 1,
      scaleX: 1.04,
      scaleY: 1.04,
      state: mood === 'win' ? 'win' : 'idle',
      super: mood === 'win' ? 100 : 0,
      hp: 100,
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

    // Vibrant radial burst background matching generated portraits!
    const bg = ctx.createRadialGradient(size * 0.5, size * 0.5, 16, size * 0.5, size * 0.5, size * 0.72);
    if (fighterId === 'rexo') {
      bg.addColorStop(0, '#FEF08A');
      bg.addColorStop(0.55, '#4ADE80');
      bg.addColorStop(1, '#15803D');
    } else if (fighterId === 'pyro') {
      bg.addColorStop(0, '#FDE047');
      bg.addColorStop(0.52, '#FB7185');
      bg.addColorStop(1, '#BE123C');
    } else {
      bg.addColorStop(0, '#FEF08A');
      bg.addColorStop(0.55, c.bodyLight);
      bg.addColorStop(1, c.bodyDark);
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Sunburst rays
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

    // Sparkles
    drawStar(ctx, 42, 54, 14, 5, 4, 'rgba(255,255,255,0.85)', null);
    drawStar(ctx, 214, 62, 11, 4, 4, 'rgba(255,255,255,0.75)', null);
    drawStar(ctx, 206, 186, 9, 3.5, 4, 'rgba(255,255,255,0.7)', null);

    // Zoomed hero bust!
    const mock = {
      def,
      x: size * 0.48,
      y: size * 1.18,
      groundY: size * 1.18,
      vx: 0,
      facing: 1,
      scaleX: 2.05,
      scaleY: 2.05,
      state: 'idle',
      super: 0,
      hp: 100,
      hitFlash: 0,
      invulnTimer: 0,
      attackProgress: 0,
      playerIndex: 0
    };
    ctx.save();
    // Skip shadow by translating groundY far off
    mock.groundY = 9999;
    drawFighter(ctx, mock, 0.5);
    ctx.restore();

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
