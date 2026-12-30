// Core fighting game engine: virtual 1280x720 stage, physics, hit-stop, AI, camera, power-ups, particles.
class BattleEngine {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hooks = hooks;

    this.worldW = 1280;
    this.worldH = 720;
    this.groundY = 586;
    this.wallPad = 95;
    this.gravity = 1950;

    this.mode = 'attract'; // 'attract' | 'countdown' | 'fighting' | 'ko' | 'finished'
    this.isTwoPlayer = false;
    this.difficulty = window.ELUSHAN_DATA.DIFFICULTIES.ceria;
    this.stage = window.ELUSHAN_DATA.STAGES[0];
    this.paused = false;

    this.time = 0;
    this.timer = 99;
    this.hitStop = 0;
    this.slowMo = 1;
    this.koTimer = 0;
    this.shake = 0;
    this.countdownVal = 3;
    this.countdownTimer = 0;
    this.powerUpTimer = 8;
    this.usedSuperP1 = false;
    this.usedSuperP2 = false;

    this.camX = this.worldW / 2;
    this.camY = this.worldH / 2;
    this.camZoom = 1;

    this.fighters = [];
    this.projectiles = [];
    this.powerUps = [];
    this.particles = [];
    this.ambient = [];
    this.popups = [];

    this.p1Input = { left: false, right: false, jump: false, attack: false, super: false };
    this.p2Input = { left: false, right: false, jump: false, attack: false, super: false };

    this.aiStates = [
      { timer: 0, action: 'approach', move: 0 },
      { timer: 0, action: 'approach', move: 0 }
    ];

    this.initAmbient();
    this.setupAttract();
    this.resize();
  }

  getFighterDef(id) {
    return window.ELUSHAN_DATA.FIGHTERS.find((f) => f.id === id) || window.ELUSHAN_DATA.FIGHTERS[0];
  }

  getStageDef(id) {
    return window.ELUSHAN_DATA.STAGES.find((s) => s.id === id) || window.ELUSHAN_DATA.STAGES[0];
  }

  createFighter(id, x, facing, playerIndex) {
    const def = this.getFighterDef(id);
    return {
      def,
      playerIndex,
      x,
      y: this.groundY,
      groundY: this.groundY,
      vx: 0,
      vy: 0,
      facing,
      onGround: true,
      hp: 100,
      maxHp: 100,
      super: 25, // Start with a welcoming sparkle!
      state: 'idle', // idle | attack | super | hurt | ko | win
      stateTimer: 0,
      attackCooldown: 0,
      attackDuration: 0.28,
      attackProgress: 0,
      attackDidHit: false,
      invulnTimer: 0,
      hitFlash: 0,
      scaleX: 1,
      scaleY: 1
    };
  }

  initAmbient() {
    this.ambient = [];
    for (let i = 0; i < 24; i++) {
      const colors = this.stage.ambientColors;
      this.ambient.push({
        x: Math.random() * this.worldW,
        y: Math.random() * this.groundY,
        vx: -18 - Math.random() * 28,
        vy: 14 + Math.random() * 26,
        size: 4 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 3,
        color: colors[i % colors.length],
        alpha: 0.45 + Math.random() * 0.45,
        shape: this.stage.ambient === 'sakura' ? 'petal' : (this.stage.ambient === 'sparkles' ? 'star' : 'circle')
      });
    }
  }

  setupAttract() {
    this.mode = 'attract';
    this.paused = false;
    this.stage = this.getStageDef('dino');
    this.fighters = [
      this.createFighter('rexo', 430, 1, 0),
      this.createFighter('volt9', 850, -1, 1)
    ];
    this.projectiles = [];
    this.powerUps = [];
    this.particles = [];
    this.popups = [];
    this.slowMo = 1;
    this.hitStop = 0;
    this.initAmbient();
  }

  startMatch({ p1Id, p2Id, stageId, isTwoPlayer, diffId }) {
    this.stage = this.getStageDef(stageId);
    this.isTwoPlayer = !!isTwoPlayer;
    this.difficulty = window.ELUSHAN_DATA.DIFFICULTIES[diffId] || window.ELUSHAN_DATA.DIFFICULTIES.ceria;
    this.fighters = [
      this.createFighter(p1Id, 370, 1, 0),
      this.createFighter(p2Id, 910, -1, 1)
    ];
    this.projectiles = [];
    this.powerUps = [];
    this.particles = [];
    this.popups = [];
    this.timer = 99;
    this.powerUpTimer = 8.5;
    this.usedSuperP1 = false;
    this.usedSuperP2 = false;
    this.slowMo = 1;
    this.hitStop = 0;
    this.shake = 0;
    this.paused = false;

    this.mode = 'countdown';
    this.countdownVal = 3;
    this.countdownTimer = 0.82;
    this.initAmbient();

    this.hooks.onCallout?.('3');
    window.soundEngine?.play('countdown');
    this.hooks.onHudUpdate?.(this.getHudSnapshot());
  }

  setPaused(val) {
    this.paused = val;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(240, rect.height || window.innerHeight);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.viewW = w;
    this.viewH = h;
    this.dpr = dpr;
  }

  spawnPopup(x, y, text, color = '#FFE047', size = 44) {
    this.popups.push({
      x,
      y,
      vy: -95,
      text,
      color,
      size,
      life: 0.72,
      maxLife: 0.72,
      rot: (Math.random() - 0.5) * 0.28,
      scale: 0.4,
      alpha: 1
    });
  }

  spawnBurst(x, y, colors, count = 14, speed = 340, shape = 'star') {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        size: 7 + Math.random() * 9,
        color: colors[i % colors.length],
        shape: i % 3 === 0 ? 'circle' : shape,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        gravity: 540,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        alpha: 1
      });
    }
  }

  spawnDust(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y - 4,
        vx: (Math.random() - 0.5) * 130,
        vy: -20 - Math.random() * 70,
        size: 7 + Math.random() * 8,
        color: 'rgba(255,255,255,0.85)',
        shape: 'circle',
        gravity: 0,
        life: 0.32 + Math.random() * 0.2,
        maxLife: 0.52,
        alpha: 0.85
      });
    }
  }

  spawnConfetti(count = 75) {
    const colors = ['#FF4D6D', '#FFD166', '#4ADE80', '#38BDF8', '#C084FC', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: this.worldW * 0.1 + Math.random() * this.worldW * 0.8,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 260,
        vy: 140 + Math.random() * 240,
        size: 10 + Math.random() * 10,
        color: colors[i % colors.length],
        shape: i % 4 === 0 ? 'star' : 'rect',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        gravity: 160,
        life: 2.2 + Math.random() * 1.4,
        maxLife: 3.6,
        alpha: 1
      });
    }
  }

  spawnRing(x, y, color = '#FFFFFF', size = 24, lw = 10) {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size,
      expand: 360,
      lineWidth: lw,
      color,
      shape: 'ring',
      gravity: 0,
      life: 0.36,
      maxLife: 0.36,
      alpha: 0.95
    });
  }

  updateAI(idx, me, foe, dt, isAttract = false) {
    const st = this.aiStates[idx];
    const diff = isAttract ? window.ELUSHAN_DATA.DIFFICULTIES.ceria : this.difficulty;
    const dist = foe.x - me.x;
    const absDist = Math.abs(dist);
    const dir = dist >= 0 ? 1 : -1;

    st.timer -= dt;
    const out = { left: false, right: false, jump: false, attack: false, super: false };

    if (st.timer <= 0) {
      st.timer = diff.thinkInterval * (0.7 + Math.random() * 0.6);
      if (me.super >= 100 && absDist < 680 && Math.random() < diff.superChance) {
        out.super = true;
      } else if (absDist < me.def.stats.range + 28) {
        if (Math.random() < diff.attackChance) {
          out.attack = true;
          st.action = 'hold';
        } else {
          st.action = Math.random() < 0.55 ? 'retreat' : 'hold';
        }
      } else {
        st.action = 'approach';
      }

      if (me.onGround && Math.random() < diff.jumpChance) {
        out.jump = true;
      }
    }

    if (st.action === 'approach' && absDist > 90) {
      if (dir > 0) out.right = true;
      else out.left = true;
    } else if (st.action === 'retreat') {
      if (dir > 0) out.left = true;
      else out.right = true;
    }
    return out;
  }

  triggerAttack(f) {
    if (f.state !== 'idle' || f.attackCooldown > 0) return;
    f.state = 'attack';
    f.stateTimer = f.def.stats.cooldown * 0.85;
    f.attackDuration = f.stateTimer;
    f.attackProgress = 0;
    f.attackCooldown = f.def.stats.cooldown;
    f.attackDidHit = false;
    f.scaleX = 1.18;
    f.scaleY = 0.88;
    // Small forward lunge makes punches feel snappy!
    f.vx = f.facing * 240;
    if (this.mode === 'fighting') window.soundEngine?.play('swing');
  }

  triggerSuper(f) {
    if (f.super < 100 || (f.state !== 'idle' && f.state !== 'attack')) return;
    f.super = 0;
    f.state = 'super';
    f.stateTimer = 0.44;
    f.invulnTimer = 0.55;
    f.scaleX = 1.26;
    f.scaleY = 0.82;
    this.hitStop = 0.085;
    this.shake = 16;

    if (this.mode === 'fighting') {
      if (f.playerIndex === 0) this.usedSuperP1 = true;
      else this.usedSuperP2 = true;
      window.soundEngine?.play('superStart');
      this.spawnPopup(f.x, f.y - 145, f.def.superWord, '#FFE047', 58);
    }
    this.spawnRing(f.x, f.y - 54, f.def.colors.accent, 22, 14);
    this.spawnBurst(f.x, f.y - 54, f.def.colors.slash, 18, 420, 'star');

    // Launch awesome signature projectile(s)!
    const kind = f.def.id === 'rexo' ? 'meteor' : f.def.id === 'volt9' ? 'volt' : f.def.id === 'kiko' ? 'shuriken' : 'fire';
    const count = kind === 'shuriken' ? 3 : 1;
    for (let i = 0; i < count; i++) {
      this.projectiles.push({
        owner: f.playerIndex,
        kind,
        x: f.x + f.facing * 64,
        y: f.y - 62 - (i - (count - 1) / 2) * 32,
        vx: f.facing * (kind === 'shuriken' ? 680 : 610),
        vy: kind === 'shuriken' ? (i - 1) * 55 : 0,
        radius: kind === 'shuriken' ? 24 : 38,
        damage: kind === 'shuriken' ? f.def.stats.superDmg / 2.1 : f.def.stats.superDmg,
        glow: f.def.colors.glow,
        spin: true,
        life: 2.2
      });
    }
  }

  applyHit(attacker, defender, rawDamage, isSuper = false, hitX = null, hitY = null) {
    if (defender.hp <= 0 || defender.invulnTimer > 0) return;

    const diffMult = (!this.isTwoPlayer && attacker.playerIndex === 1 && this.mode === 'fighting')
      ? this.difficulty.damageMult
      : 1;
    const damage = this.mode === 'attract' ? 0 : Math.max(3, Math.round(rawDamage * diffMult));

    defender.hp = Math.max(0, defender.hp - damage);
    defender.state = 'hurt';
    defender.stateTimer = isSuper ? 0.36 : 0.22;
    defender.hitFlash = 0.14;
    defender.invulnTimer = isSuper ? 0.65 : 0.24;
    defender.vx = attacker.facing * (isSuper ? 500 : 310);
    defender.vy = isSuper ? -360 : -190;
    defender.onGround = false;
    defender.scaleX = 0.82;
    defender.scaleY = 1.2;

    // Charge star gauge generously so kids get lots of SUPER moments!
    if (this.mode === 'fighting') {
      if (!isSuper) {
        attacker.super = Math.min(100, attacker.super + 22);
      }
      defender.super = Math.min(100, defender.super + 14);
    }

    const fx = hitX ?? (attacker.x + defender.x) / 2;
    const fy = hitY ?? defender.y - 62;

    this.hitStop = isSuper ? 0.095 : 0.052;
    this.shake = Math.max(this.shake, isSuper ? 22 : 10);
    this.spawnRing(fx, fy, isSuper ? '#FFE047' : '#FFFFFF', isSuper ? 30 : 14, isSuper ? 12 : 7);
    this.spawnBurst(fx, fy, attacker.def.colors.slash, isSuper ? 24 : 12, isSuper ? 480 : 310, 'star');

    if (this.mode === 'fighting') {
      window.soundEngine?.play(isSuper ? 'superBoom' : 'hit');
      const word = isSuper ? 'BOOM!' : attacker.def.comicWords[Math.floor(Math.random() * attacker.def.comicWords.length)];
      this.spawnPopup(fx, fy - 42, word, isSuper ? '#FFE047' : '#FFFFFF', isSuper ? 58 : 42);
    }

    if (this.mode === 'fighting' && defender.hp <= 0) {
      this.triggerKO(attacker, defender);
    }
  }

  triggerKO(winner, loser) {
    this.mode = 'ko';
    this.koTimer = 1.95;
    this.slowMo = 0.35;
    this.hitStop = 0.14;
    this.shake = 26;
    loser.state = 'ko';
    loser.vx = (winner ? winner.facing : -loser.facing) * 320;
    loser.vy = -340;
    if (winner) {
      winner.state = 'win';
      winner.vx = 0;
    }
    window.soundEngine?.play('ko');
    this.hooks.onKoFlash?.();
    this.hooks.onCallout?.('KO!');
    this.spawnBurst(loser.x, loser.y - 60, ['#FFE047', '#FFFFFF', '#FF4D6D', '#4ADE80'], 30, 520, 'star');
    this.spawnConfetti(85);
  }

  updateFighter(f, foe, input, dt) {
    // Spring squash/stretch back toward 1
    f.scaleX += (1 - f.scaleX) * Math.min(1, dt * 13);
    f.scaleY += (1 - f.scaleY) * Math.min(1, dt * 13);
    if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
    if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    if (f.attackCooldown > 0) f.attackCooldown = Math.max(0, f.attackCooldown - dt);

    if (f.state === 'ko' || f.state === 'win') {
      f.vx *= Math.pow(0.08, dt);
    } else if (f.state === 'hurt') {
      f.stateTimer -= dt;
      f.vx *= Math.pow(0.18, dt);
      if (f.stateTimer <= 0) f.state = 'idle';
    } else if (f.state === 'super') {
      f.stateTimer -= dt;
      f.vx *= Math.pow(0.08, dt);
      if (f.stateTimer <= 0) f.state = 'idle';
    } else if (f.state === 'attack') {
      f.stateTimer -= dt;
      f.attackProgress = 1 - Math.max(0, f.stateTimer) / Math.max(0.01, f.attackDuration);
      f.vx *= Math.pow(0.12, dt);

      if (!f.attackDidHit && f.attackProgress > 0.2 && f.attackProgress < 0.72) {
        const reach = f.def.stats.range;
        const dx = (foe.x - f.x) * f.facing;
        const dy = Math.abs(foe.y - f.y);
        if (dx > -26 && dx < reach && dy < 95) {
          f.attackDidHit = true;
          this.applyHit(f, foe, f.def.stats.damage, false);
        }
      }
      if (f.stateTimer <= 0) f.state = 'idle';
    } else {
      // Idle / moving: always gently auto-face opponent for 4-5yo ease!
      if (Math.abs(foe.x - f.x) > 16) {
        f.facing = foe.x >= f.x ? 1 : -1;
      }
      const speedMult = (!this.isTwoPlayer && f.playerIndex === 1 && this.mode === 'fighting')
        ? this.difficulty.moveSpeedMult
        : 1;
      const move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.vx = move * f.def.stats.speed * speedMult;

      if (input.jump && f.onGround) {
        f.vy = -f.def.stats.jump;
        f.onGround = false;
        f.scaleX = 0.84;
        f.scaleY = 1.22;
        this.spawnDust(f.x, this.groundY, 5);
        if (this.mode === 'fighting') window.soundEngine?.play('jump');
      }

      if (input.super && f.super >= 100) {
        this.triggerSuper(f);
      } else if (input.attack) {
        this.triggerAttack(f);
      }
    }

    // Physics
    f.vy += this.gravity * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.y >= this.groundY) {
      if (!f.onGround && f.vy > 180) {
        f.scaleX = 1.18;
        f.scaleY = 0.84;
        this.spawnDust(f.x, this.groundY, 6);
        if (this.mode === 'fighting') window.soundEngine?.play('land');
      }
      f.y = this.groundY;
      f.vy = 0;
      f.onGround = true;
    }

    // Clamp to arena walls
    f.x = Math.max(this.wallPad, Math.min(this.worldW - this.wallPad, f.x));
  }

  separateFighters() {
    const a = this.fighters[0];
    const b = this.fighters[1];
    if (!a || !b) return;
    const minDist = 78;
    const dx = b.x - a.x;
    const absDx = Math.abs(dx);
    if (absDx < minDist && Math.abs(a.y - b.y) < 88) {
      const push = (minDist - absDx) * 0.5;
      const dir = dx >= 0 ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
      a.x = Math.max(this.wallPad, Math.min(this.worldW - this.wallPad, a.x));
      b.x = Math.max(this.wallPad, Math.min(this.worldW - this.wallPad, b.x));
    }
  }

  update(rawDt) {
    if (this.paused) return;
    const dt = Math.min(0.05, rawDt);
    this.time += dt;

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 52);
    }

    // Ambient background petals/pollen/sparkles always drift
    for (const a of this.ambient) {
      a.x += a.vx * dt;
      a.y += a.vy * dt + Math.sin(this.time * 2 + a.rot) * 14 * dt;
      a.rot += a.vrot * dt;
      if (a.y > this.groundY + 20) {
        a.y = -12;
        a.x = Math.random() * this.worldW;
      }
      if (a.x < -20) a.x = this.worldW + 18;
    }

    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      return;
    }

    const scaledDt = dt * this.slowMo;

    if (this.mode === 'countdown') {
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.countdownVal -= 1;
        if (this.countdownVal > 0) {
          this.countdownTimer = 0.78;
          this.hooks.onCallout?.(String(this.countdownVal));
          window.soundEngine?.play('countdown');
        } else if (this.countdownVal === 0) {
          this.countdownTimer = 0.65;
          this.hooks.onCallout?.('MULAI!');
          window.soundEngine?.play('fight');
        } else {
          this.mode = 'fighting';
        }
      }
    }

    if (this.mode === 'fighting') {
      this.timer = Math.max(0, this.timer - dt);
      if (this.timer <= 0) {
        const [p1, p2] = this.fighters;
        if (p1.hp > p2.hp) this.triggerKO(p1, p2);
        else if (p2.hp > p1.hp) this.triggerKO(p2, p1);
        else {
          this.mode = 'ko';
          this.koTimer = 1.6;
          this.slowMo = 0.5;
          p1.state = 'win';
          p2.state = 'win';
          this.hooks.onCallout?.('SERI!');
          this.spawnConfetti(60);
        }
      }

      // Parachuting kid-friendly power-ups (Heal heart or Star charge!)
      this.powerUpTimer -= dt;
      if (this.powerUpTimer <= 0 && this.powerUps.length < 1) {
        this.powerUpTimer = 9 + Math.random() * 5;
        this.powerUps.push({
          type: Math.random() < 0.52 ? 'star' : 'heal',
          x: 260 + Math.random() * (this.worldW - 520),
          y: -40,
          vy: 74,
          seed: Math.random() * 10
        });
      }
    }

    if (this.mode === 'ko') {
      this.koTimer -= dt;
      this.slowMo = Math.min(1, this.slowMo + dt * 0.55);
      if (this.koTimer <= 0) {
        this.mode = 'finished';
        const [p1, p2] = this.fighters;
        let winnerIndex = -1;
        if (p1.hp > p2.hp) winnerIndex = 0;
        else if (p2.hp > p1.hp) winnerIndex = 1;
        this.hooks.onMatchEnd?.({
          winnerIndex,
          p1: p1.def,
          p2: p2.def,
          isTwoPlayer: this.isTwoPlayer,
          usedSuperP1: this.usedSuperP1,
          usedSuperP2: this.usedSuperP2
        });
      }
    }

    // Update fighters
    const [p1, p2] = this.fighters;
    if (p1 && p2) {
      let in1 = this.p1Input;
      let in2 = this.p2Input;
      if (this.mode === 'attract') {
        in1 = this.updateAI(0, p1, p2, scaledDt, true);
        in2 = this.updateAI(1, p2, p1, scaledDt, true);
      } else if (this.mode === 'fighting') {
        if (!this.isTwoPlayer) {
          in2 = this.updateAI(1, p2, p1, scaledDt, false);
        }
      } else {
        in1 = { left: false, right: false, jump: false, attack: false, super: false };
        in2 = { left: false, right: false, jump: false, attack: false, super: false };
      }

      this.updateFighter(p1, p2, in1, scaledDt);
      this.updateFighter(p2, p1, in2, scaledDt);
      this.separateFighters();
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * scaledDt;
      p.y += p.vy * scaledDt;
      p.life -= scaledDt;

      // Trail sparkle
      if (Math.random() < 0.65) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 18,
          y: p.y + (Math.random() - 0.5) * 18,
          vx: -p.vx * 0.12,
          vy: (Math.random() - 0.5) * 40,
          size: 6 + Math.random() * 6,
          color: p.glow,
          shape: 'star',
          gravity: 0,
          life: 0.28,
          maxLife: 0.28,
          alpha: 0.9
        });
      }

      const target = this.fighters[p.owner === 0 ? 1 : 0];
      const owner = this.fighters[p.owner];
      if (target && owner) {
        const dx = p.x - target.x;
        const dy = p.y - (target.y - 54);
        if (Math.hypot(dx, dy) < p.radius + 44) {
          this.applyHit(owner, target, p.damage, true, p.x, p.y);
          this.projectiles.splice(i, 1);
          continue;
        }
      }
      if (p.life <= 0 || p.x < -120 || p.x > this.worldW + 120) {
        this.projectiles.splice(i, 1);
      }
    }

    // Update power-ups
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const item = this.powerUps[i];
      item.y = Math.min(this.groundY - 26, item.y + item.vy * dt);
      let taken = false;
      for (const f of this.fighters) {
        if (f.hp > 0 && Math.hypot(f.x - item.x, (f.y - 54) - item.y) < 62) {
          if (item.type === 'heal') {
            f.hp = Math.min(f.maxHp, f.hp + 24);
            this.spawnPopup(item.x, item.y - 34, '+24 ❤️', '#FF4D6D', 38);
          } else {
            f.super = 100;
            this.spawnPopup(item.x, item.y - 34, 'SUPER! ★', '#FFE047', 40);
          }
          this.spawnBurst(item.x, item.y, ['#FFE047', '#FFFFFF', '#FF758F'], 14, 300, 'star');
          window.soundEngine?.play('powerup');
          taken = true;
          break;
        }
      }
      if (taken) this.powerUps.splice(i, 1);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.shape === 'ring') {
        p.size += p.expand * dt;
      } else {
        p.vy += (p.gravity || 0) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot = (p.rot || 0) + (p.vrot || 0) * dt;
      }
      p.alpha = Math.min(1, p.life / (p.maxLife * 0.55));
    }

    // Update comic popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.25, dt);
      pop.scale += (1 - pop.scale) * Math.min(1, dt * 16);
      pop.alpha = Math.min(1, pop.life / 0.25);
    }

    // Dynamic smart camera
    if (p1 && p2) {
      const midX = (p1.x + p2.x) * 0.5;
      const dist = Math.abs(p1.x - p2.x);
      const targetZoom = Math.max(1.0, Math.min(1.13, 1.18 - dist / 2400));
      this.camX += (midX - this.camX) * Math.min(1, dt * 5);
      this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 4);
      // Clamp camera inside world
      const halfVisW = this.worldW / (2 * this.camZoom);
      this.camX = Math.max(halfVisW, Math.min(this.worldW - halfVisW, this.camX));
    }

    if (this.mode === 'fighting' || this.mode === 'ko') {
      this.hooks.onHudUpdate?.(this.getHudSnapshot());
    }
  }

  getHudSnapshot() {
    const [p1, p2] = this.fighters;
    return {
      timer: Math.ceil(this.timer),
      p1Hp: Math.round(p1 ? p1.hp : 0),
      p2Hp: Math.round(p2 ? p2.hp : 0),
      p1Super: Math.round(p1 ? p1.super : 0),
      p2Super: Math.round(p2 ? p2.super : 0)
    };
  }

  render() {
    const ctx = this.ctx;
    const vw = this.viewW;
    const vh = this.viewH;
    const dpr = this.dpr;
    const R = window.ElushanRenderer;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Cover scaling from virtual 1280x720 world to screen
    const scale = Math.max(vw / this.worldW, vh / this.worldH);
    const totalScale = scale * this.camZoom;
    const visH = vh / totalScale;
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;

    // On ultra-wide phone landscape screens, anchor camera slightly lower so the fighters' feet
    // and arena deck stay clearly visible above the bottom edge & touch buttons.
    const desiredBottom = this.groundY + (vw > vh * 1.85 ? 105 : 134);
    const targetCamY = Math.max(visH / 2, Math.min(this.worldH - visH / 2, desiredBottom - visH / 2));

    ctx.translate(vw / 2 + sx, vh / 2 + sy);
    ctx.scale(totalScale, totalScale);
    ctx.translate(-this.camX, -targetCamY);

    // Stage art
    R.drawStage(ctx, this.stage, this.worldW, this.worldH, this.groundY, this.time);

    // Ambient floating petals / sparkles / pollen
    for (const a of this.ambient) {
      R.drawParticle(ctx, a);
    }

    // Power-ups
    for (const item of this.powerUps) {
      R.drawPowerUp(ctx, item, this.time);
    }

    // Fighters
    for (const f of this.fighters) {
      R.drawFighter(ctx, f, this.time);
    }

    // Projectiles
    for (const p of this.projectiles) {
      R.drawProjectile(ctx, p, this.time);
    }

    // Particles & confetti
    for (const p of this.particles) {
      R.drawParticle(ctx, p);
    }

    // Comic text popups
    for (const pop of this.popups) {
      R.drawPopup(ctx, pop);
    }

    ctx.restore();
  }
}

window.BattleEngine = BattleEngine;
