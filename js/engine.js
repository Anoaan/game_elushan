// Core fighting game engine: fluid kinematics, input buffering, 3-hit Tekken combo, S1/S2/S3 FX, smart AI.
class BattleEngine {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hooks = hooks;

    this.worldW = 1280;
    this.worldH = 720;
    this.groundY = 602;
    this.wallPad = 112;
    this.gravity = 2100;
    this.fighterScale = 1.54;
    this.maxFighterHp = 200;
    this.roundsToWin = 2;

    this.mode = 'attract';
    this.isTwoPlayer = false;
    this.difficulty = window.ELUSHAN_DATA.DIFFICULTIES.ceria;
    this.stage = window.ELUSHAN_DATA.STAGES[0];
    this.paused = false;

    this.p1Id = 'kai';
    this.p2Id = 'zed';
    this.p1Skin = 'classic';
    this.p2Skin = 'classic';
    this.p2MaxHp = this.maxFighterHp;
    this.p2Scale = this.fighterScale;
    this.isBossMatch = false;
    this.isNetGuest = false;
    this.lang = 'id';
    this.hitComboP1 = 0;
    this.hitComboTimerP1 = 0;
    this.maxComboP1 = 0;
    this.roundNumber = 1;
    this.p1Wins = 0;
    this.p2Wins = 0;

    this.time = 0;
    this.timer = 99;
    this.hitStop = 0;
    this.slowMo = 1;
    this.koTimer = 0;
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.superDim = 0;
    this.superFocus = null;
    this.countdownVal = 4;
    this.countdownTimer = 0;
    this.powerUpTimer = 11;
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

    this.p1Input = { left: false, right: false, jump: false, attack: false, skill1: false, skill2: false, super: false };
    this.p2Input = { left: false, right: false, jump: false, attack: false, skill1: false, skill2: false, super: false };

    this.aiStates = [
      { timer: 0, action: 'approach' },
      { timer: 0, action: 'approach' }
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

  createFighter(id, x, facing, playerIndex, opts = {}) {
    const def = this.getFighterDef(id);
    const maxHp = opts.maxHp || this.maxFighterHp;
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
      hp: maxHp,
      maxHp,
      super: 20,
      drawScale: opts.drawScale || this.fighterScale,
      skinId: opts.skinId || 'classic',
      isBoss: !!opts.isBoss,
      state: 'idle',
      moveKind: 'idle',
      comboStep: 0,
      comboWindow: 0,
      bufferedMove: null,
      bufferTimer: 0,
      activeMoveDmg: def.stats.damage,
      activeMoveRange: def.stats.range,
      activeMoveLaunch: false,
      activeMoveHeavy: false,
      slamArmed: false,
      stepDustTimer: 0,
      bouncedOnce: false,
      koGrounded: false,
      koBounced: false,
      koRot: 0,
      koLiftY: 0,
      walkPhase: 0,
      skill1Cd: 0,
      skill2Cd: 0,
      stateTimer: 0,
      attackCooldown: 0,
      attackDuration: 0.24,
      attackProgress: 0,
      attackDidHit: false,
      invulnTimer: 0,
      hitFlash: 0,
      scaleX: 1,
      scaleY: 1,
      animRot: 0,
      animOffsetX: 0,
      animOffsetY: 0,
      trailTimer: 0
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
      this.createFighter('kai', 410, 1, 0),
      this.createFighter('zed', 870, -1, 1)
    ];
    this.projectiles = [];
    this.powerUps = [];
    this.particles = [];
    this.popups = [];
    this.slowMo = 1;
    this.hitStop = 0;
    this.superDim = 0;
    this.initAmbient();
  }

  startMatch({ p1Id, p2Id, stageId, isTwoPlayer, diffId, p1Skin, p2Skin, p2Hp, p2Scale, isBoss, lang, isNetGuest }) {
    this.stage = this.getStageDef(stageId);
    this.isTwoPlayer = !!isTwoPlayer;
    this.isNetGuest = !!isNetGuest;
    this.difficulty = window.ELUSHAN_DATA.DIFFICULTIES[diffId] || window.ELUSHAN_DATA.DIFFICULTIES.ceria;
    this.p1Id = p1Id;
    this.p2Id = p2Id;
    this.p1Skin = p1Skin || 'classic';
    this.p2Skin = p2Skin || 'classic';
    this.p2MaxHp = p2Hp || this.maxFighterHp;
    this.p2Scale = p2Scale || this.fighterScale;
    this.isBossMatch = !!isBoss;
    this.lang = lang || 'id';
    this.hitComboP1 = 0;
    this.hitComboTimerP1 = 0;
    this.maxComboP1 = 0;
    this.roundNumber = 1;
    this.p1Wins = 0;
    this.p2Wins = 0;
    this.usedSuperP1 = false;
    this.usedSuperP2 = false;
    this.paused = false;
    this.initAmbient();
    this.startRound(1, 20, 20);
  }

  startRound(roundNum, keepSuperP1 = 20, keepSuperP2 = 20) {
    this.roundNumber = roundNum;
    const f1 = this.createFighter(this.p1Id, 345, 1, 0, {
      maxHp: this.maxFighterHp,
      drawScale: this.fighterScale,
      skinId: this.p1Skin,
      isBoss: false
    });
    const f2 = this.createFighter(this.p2Id, 935, -1, 1, {
      maxHp: this.p2MaxHp,
      drawScale: this.p2Scale,
      skinId: this.p2Skin,
      isBoss: this.isBossMatch
    });
    f1.super = Math.min(45, keepSuperP1);
    f2.super = Math.min(45, keepSuperP2);
    this.fighters = [f1, f2];
    this.projectiles = [];
    this.powerUps = [];
    this.particles = [];
    this.popups = [];
    this.timer = 99;
    this.powerUpTimer = 11.5;
    this.slowMo = 1;
    this.hitStop = 0;
    this.shake = 0;
    this.superDim = 0;
    this.superFocus = null;
    this.hitComboP1 = 0;
    this.hitComboTimerP1 = 0;

    this.mode = 'countdown';
    this.countdownVal = 4;
    this.countdownTimer = 0.85;

    const dict = window.ELUSHAN_DATA.I18N[this.lang] || window.ELUSHAN_DATA.I18N.id;
    const intro = (roundNum === 1 && this.isBossMatch) ? dict.bossBanner : `${dict.round} ${roundNum}`;
    this.hooks.onCallout?.(intro);
    window.soundEngine?.play(this.isBossMatch && roundNum === 1 ? 'superStart' : 'countdown');
    if (!this.isNetGuest) {
      this.hooks.onNetEvent?.({ ev: 'callout', text: intro });
      this.hooks.onNetEvent?.({ ev: 'sfx', name: this.isBossMatch && roundNum === 1 ? 'superStart' : 'countdown' });
    }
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

  addShake(amount, dirX = 0, dirY = 0) {
    this.shake = Math.max(this.shake, amount);
    this.shakeX += dirX * amount * 0.45;
    this.shakeY += dirY * amount * 0.45;
  }

  spawnPopup(x, y, text, color = '#FFE047', size = 44) {
    this.popups.push({
      x,
      y,
      vy: -115,
      text,
      color,
      size,
      life: 0.72,
      maxLife: 0.72,
      rot: (Math.random() - 0.5) * 0.24,
      scale: 0.32,
      alpha: 1
    });
    if (!this.isNetGuest) {
      this.hooks.onNetEvent?.({ ev: 'popup', x: Math.round(x), y: Math.round(y), text, color, size });
    }
  }

  spawnBurst(x, y, colors, count = 14, speed = 360, shape = 'star') {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = speed * (0.45 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 95,
        size: 7 + Math.random() * 10,
        color: colors[i % colors.length],
        shape: i % 3 === 0 ? 'circle' : shape,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        gravity: 560,
        life: 0.42 + Math.random() * 0.35,
        maxLife: 0.78,
        alpha: 1
      });
    }
  }

  spawnSpeedLines(x, y, dir, color, count = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 40,
        y: y - 20 - Math.random() * 155,
        vx: -dir * (380 + Math.random() * 260),
        vy: (Math.random() - 0.5) * 35,
        size: 36 + Math.random() * 44,
        height: 4 + Math.random() * 5,
        color,
        shape: 'streak',
        gravity: 0,
        life: 0.22 + Math.random() * 0.14,
        maxLife: 0.36,
        alpha: 0.85
      });
    }
  }

  spawnDust(x, y, count = 6, spreadX = 52) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * spreadX,
        y: y - 4,
        vx: (Math.random() - 0.5) * 180,
        vy: -25 - Math.random() * 95,
        size: 7 + Math.random() * 10,
        color: 'rgba(255,255,255,0.88)',
        shape: 'circle',
        gravity: 80,
        life: 0.32 + Math.random() * 0.22,
        maxLife: 0.54,
        alpha: 0.86
      });
    }
  }

  spawnGroundShockwave(x, color) {
    this.spawnRing(x, this.groundY - 6, color, 28, 12);
    this.spawnDust(x, this.groundY, 14, 120);
    // Flying pebbles/sparks bouncing off the stage deck!
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      this.particles.push({
        x: x + side * (16 + Math.random() * 40),
        y: this.groundY - 8,
        vx: side * (180 + Math.random() * 320),
        vy: -190 - Math.random() * 260,
        size: 7 + Math.random() * 8,
        color: i % 3 === 0 ? '#FFE047' : color,
        shape: i % 2 === 0 ? 'rect' : 'star',
        rot: Math.random() * Math.PI,
        vrot: side * 11,
        gravity: 1100,
        life: 0.5 + Math.random() * 0.28,
        maxLife: 0.78,
        alpha: 1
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
      expand: 420,
      lineWidth: lw,
      color,
      shape: 'ring',
      gravity: 0,
      life: 0.34,
      maxLife: 0.34,
      alpha: 0.96
    });
  }

  updateAI(idx, me, foe, dt, isAttract = false) {
    const st = this.aiStates[idx];
    const diff = isAttract ? window.ELUSHAN_DATA.DIFFICULTIES.ceria : this.difficulty;
    const dist = foe.x - me.x;
    const absDist = Math.abs(dist);
    const dir = dist >= 0 ? 1 : -1;

    st.timer -= dt;
    const out = { left: false, right: false, jump: false, attack: false, skill1: false, skill2: false, super: false };

    if (me.onGround && !isAttract) {
      for (const proj of this.projectiles) {
        if (proj.owner !== me.playerIndex) {
          const pdx = me.x - proj.x;
          const movingTowardMe = (proj.vx > 0 && pdx > 0 && pdx < 300) || (proj.vx < 0 && pdx < 0 && pdx > -300);
          if (movingTowardMe && Math.random() < diff.dodgeChance) {
            out.jump = true;
            break;
          }
        }
      }
    }

    if (st.timer <= 0) {
      st.timer = diff.thinkInterval * (0.65 + Math.random() * 0.55);

      if (me.super >= 100 && absDist < 780 && Math.random() < diff.superChance) {
        out.super = true;
      } else if (me.skill2Cd <= 0 && absDist < 210 && Math.random() < diff.skillChance) {
        out.skill2 = true;
      } else if (me.skill1Cd <= 0 && absDist >= 150 && absDist < 430 && Math.random() < diff.skillChance) {
        out.skill1 = true;
      } else if (absDist < me.def.stats.range + 28) {
        if (Math.random() < diff.attackChance) {
          out.attack = true;
          st.action = Math.random() < 0.28 ? 'retreat' : 'hold';
        } else {
          st.action = Math.random() < 0.55 ? 'retreat' : 'approach';
        }
      } else {
        st.action = 'approach';
      }

      if (me.onGround && Math.random() < diff.jumpChance) {
        out.jump = true;
      }
    }

    if (st.action === 'approach' && absDist > 105) {
      if (dir > 0) out.right = true;
      else out.left = true;
    } else if (st.action === 'retreat' && absDist < 245) {
      if (dir > 0) out.left = true;
      else out.right = true;
    }

    if (absDist < me.def.stats.range + 20 && me.comboWindow > 0 && me.attackCooldown <= 0 && Math.random() < diff.attackChance * 0.65) {
      out.attack = true;
    }
    return out;
  }

  triggerBasicAttack(f) {
    const nextStep = f.comboWindow > 0 ? (f.comboStep % 3) + 1 : 1;
    f.comboStep = nextStep;
    f.comboWindow = 0.66;
    f.state = 'attack';
    f.moveKind = `combo${nextStep}`;
    f.bufferedMove = null;

    const isFinisher = nextStep === 3;
    f.stateTimer = isFinisher ? 0.36 : (nextStep === 2 ? 0.27 : 0.23);
    f.attackDuration = f.stateTimer;
    f.attackProgress = 0;
    f.attackCooldown = isFinisher ? 0.34 : 0.20;
    f.attackDidHit = false;
    f.activeMoveDmg = f.def.stats.damage * (nextStep === 1 ? 1 : nextStep === 2 ? 1.22 : 1.58);
    f.activeMoveRange = f.def.stats.range + (isFinisher ? 34 : nextStep === 2 ? 14 : 0);
    f.activeMoveLaunch = isFinisher;
    f.activeMoveHeavy = isFinisher;

    // Snappy anticipation coil!
    f.scaleX = isFinisher ? 0.86 : 0.90;
    f.scaleY = isFinisher ? 1.16 : 1.09;
    f.vx = f.facing * (isFinisher ? 440 : nextStep === 2 ? 310 : 230);
    if (isFinisher && f.onGround) {
      f.vy = -290;
      f.onGround = false;
      this.spawnDust(f.x, this.groundY, 6);
    }
    if (this.mode === 'fighting') window.soundEngine?.play('swing');
  }

  triggerSkill1(f) {
    f.skill1Cd = f.def.stats.skill1Cd;
    f.state = 'skill';
    f.moveKind = 'dash';
    f.bufferedMove = null;
    f.stateTimer = 0.42;
    f.attackDuration = 0.42;
    f.attackProgress = 0;
    f.attackDidHit = false;
    f.activeMoveDmg = f.def.stats.skill1Dmg;
    f.activeMoveRange = f.def.stats.range + 52;
    f.activeMoveLaunch = false;
    f.activeMoveHeavy = true;
    f.invulnTimer = 0.16;
    // Deep coil into rocket dash!
    f.scaleX = 1.32;
    f.scaleY = 0.74;
    f.vx = f.facing * 980;
    this.addShake(6, f.facing, 0);
    this.spawnDust(f.x, this.groundY, 10, 72);
    this.spawnSpeedLines(f.x, f.y, f.facing, f.def.colors.slash[1], 8);
    if (this.mode === 'fighting') {
      window.soundEngine?.play('skill1');
      this.spawnPopup(f.x, f.y - 205, f.def.skills.s1.name.toUpperCase() + '!', f.def.colors.slash[1], 36);
    }
  }

  triggerSkill2(f) {
    f.skill2Cd = f.def.stats.skill2Cd;
    const kind = f.def.skills.s2.kind; // upper | spin | slam
    f.state = 'skill';
    f.moveKind = kind;
    f.bufferedMove = null;
    f.stateTimer = kind === 'slam' ? 0.56 : 0.48;
    f.attackDuration = f.stateTimer;
    f.attackProgress = 0;
    f.attackDidHit = false;
    f.slamArmed = kind === 'slam';
    f.activeMoveDmg = f.def.stats.skill2Dmg;
    f.activeMoveRange = f.def.stats.range + (kind === 'slam' ? 92 : 54);
    f.activeMoveLaunch = true;
    f.activeMoveHeavy = true;
    f.invulnTimer = 0.24;
    f.scaleX = 0.78;
    f.scaleY = 1.34;
    f.vx = f.facing * (kind === 'slam' ? 390 : 280);
    f.vy = kind === 'slam' ? -720 : -650;
    f.onGround = false;
    this.addShake(11, 0, -1);
    this.spawnRing(f.x, f.y - 78, f.def.colors.glow, 24, 12);
    this.spawnBurst(f.x, f.y - 78, f.def.colors.slash, 18, 420, 'star');
    this.spawnDust(f.x, this.groundY, 10, 90);
    if (this.mode === 'fighting') {
      window.soundEngine?.play('skill2');
      this.spawnPopup(f.x, f.y - 220, f.def.skills.s2.name.toUpperCase() + '!', '#FFE047', 40);
    }
  }

  triggerSuper(f) {
    if (f.super < 100) return;
    f.super = 0;
    f.state = 'super';
    f.moveKind = 'super';
    f.bufferedMove = null;
    f.stateTimer = 0.52;
    f.attackDuration = 0.52;
    f.attackProgress = 0;
    f.invulnTimer = 0.68;
    f.scaleX = 1.28;
    f.scaleY = 0.78;
    this.hitStop = 0.14;
    this.superDim = 0.56;
    this.superFocus = { x: f.x, y: f.y - 108, color: f.def.colors.glow };
    this.addShake(22, f.facing, 0);

    if (this.mode === 'fighting') {
      if (f.playerIndex === 0) this.usedSuperP1 = true;
      else this.usedSuperP2 = true;
      window.soundEngine?.play('superStart');
      this.spawnPopup(f.x, f.y - 235, f.def.superWord, '#FFE047', 66);
    }
    this.spawnRing(f.x, f.y - 96, f.def.colors.accent, 36, 18);
    this.spawnRing(f.x, f.y - 96, '#FFFFFF', 18, 10);
    this.spawnBurst(f.x, f.y - 96, f.def.colors.slash, 26, 520, 'star');
    this.spawnSpeedLines(f.x, f.y, f.facing, '#FEF08A', 12);

    const kind = f.def.skills.s3.kind;
    const count = kind === 'shuriken' ? 3 : 1;
    for (let i = 0; i < count; i++) {
      this.projectiles.push({
        owner: f.playerIndex,
        kind,
        x: f.x + f.facing * 98,
        y: f.y - 98 - (i - (count - 1) / 2) * 48,
        vx: f.facing * (kind === 'shuriken' ? 810 : 730),
        vy: kind === 'shuriken' ? (i - 1) * 70 : 0,
        radius: kind === 'shuriken' ? 34 : 56,
        damage: kind === 'shuriken' ? f.def.stats.superDmg / 1.95 : f.def.stats.superDmg,
        glow: f.def.colors.glow,
        spin: true,
        life: 2.2
      });
    }
  }

  applyHit(attacker, defender, rawDamage, opts = {}) {
    if (defender.hp <= 0 || defender.invulnTimer > 0) return;
    const isSuper = !!opts.isSuper;
    const isHeavy = !!opts.isHeavy || isSuper;
    const isLaunch = !!opts.isLaunch || isSuper;
    const comboStep = opts.comboStep || 1;

    const diffMult = (!this.isTwoPlayer && attacker.playerIndex === 1 && this.mode === 'fighting')
      ? this.difficulty.damageMult
      : 1;
    const damage = this.mode === 'attract' ? 0 : Math.max(3, Math.round(rawDamage * diffMult));

    defender.hp = Math.max(0, defender.hp - damage);
    defender.state = 'hurt';
    defender.moveKind = 'idle';
    defender.slamArmed = false;
    defender.bouncedOnce = false;
    defender.stateTimer = isSuper ? 0.44 : isLaunch ? 0.36 : 0.22;
    defender.hitFlash = 0.16;
    defender.invulnTimer = isSuper ? 0.64 : isLaunch ? 0.36 : 0.16;
    defender.vx = attacker.facing * (isSuper ? 620 : isLaunch ? 450 : 280);
    defender.vy = isSuper ? -480 : isLaunch ? -560 : -180;
    defender.onGround = false;
    defender.scaleX = 0.78;
    defender.scaleY = 1.26;

    if (this.mode === 'fighting') {
      if (!isSuper) attacker.super = Math.min(100, attacker.super + (isHeavy ? 18 : 11));
      defender.super = Math.min(100, defender.super + (isHeavy ? 14 : 9));
      if (attacker.playerIndex === 0) {
        this.hitComboP1 += 1;
        this.hitComboTimerP1 = 2.0;
        if (this.hitComboP1 > this.maxComboP1) this.maxComboP1 = this.hitComboP1;
      }
    }

    const fx = opts.hitX ?? (attacker.x + defender.x) / 2;
    const fy = opts.hitY ?? defender.y - 98;

    this.hitStop = isSuper ? 0.115 : isHeavy ? 0.072 : 0.042;
    this.addShake(isSuper ? 26 : isHeavy ? 15 : 8, attacker.facing, isLaunch ? -0.6 : 0);
    this.spawnRing(fx, fy, isSuper ? '#FFE047' : isHeavy ? attacker.def.colors.glow : '#FFFFFF', isSuper ? 36 : 20, isSuper ? 14 : 8);
    this.spawnBurst(fx, fy, attacker.def.colors.slash, isSuper ? 28 : isHeavy ? 20 : 12, isSuper ? 560 : 380, 'star');

    if (this.mode === 'fighting') {
      if (isSuper) {
        window.soundEngine?.play('superBoom');
        if (!this.isNetGuest) this.hooks.onNetEvent?.({ ev: 'sfx', name: 'superBoom' });
      } else if (isHeavy || comboStep >= 3) {
        window.soundEngine?.play('hit3');
        if (!this.isNetGuest) this.hooks.onNetEvent?.({ ev: 'sfx', name: 'hit3' });
      } else if (comboStep === 2) {
        window.soundEngine?.play('hit2');
        if (!this.isNetGuest) this.hooks.onNetEvent?.({ ev: 'sfx', name: 'hit2' });
      } else {
        window.soundEngine?.play('hit1');
        if (!this.isNetGuest) this.hooks.onNetEvent?.({ ev: 'sfx', name: 'hit1' });
      }

      const word = isSuper
        ? 'BOOM!'
        : (comboStep === 3 ? 'KOMBO 3!' : attacker.def.comicWords[Math.floor(Math.random() * attacker.def.comicWords.length)]);
      this.spawnPopup(fx, fy - 48, word, isSuper || isHeavy ? '#FFE047' : '#FFFFFF', isSuper ? 64 : isHeavy ? 50 : 38);
    }

    if (this.mode === 'fighting' && defender.hp <= 0) {
      this.triggerKO(attacker, defender);
    }
  }

  triggerKO(winner, loser) {
    this.slowMo = 0.30;
    this.hitStop = 0.16;
    this.addShake(30, winner ? winner.facing : 1, -0.5);
    if (loser) {
      loser.state = 'ko';
      loser.moveKind = 'idle';
      loser.koBounced = false;
      loser.koGrounded = false;
      loser.koRot = -0.18;
      loser.onGround = false;
      loser.vx = (winner ? winner.facing : -loser.facing) * 390;
      loser.vy = -490;
    }
    if (winner) {
      winner.state = 'win';
      winner.moveKind = 'idle';
      winner.vx = 0;
      if (winner.playerIndex === 0) this.p1Wins += 1;
      else this.p2Wins += 1;
    }

    window.soundEngine?.play('ko');
    this.hooks.onKoFlash?.();
    if (!this.isNetGuest) {
      this.hooks.onNetEvent?.({ ev: 'sfx', name: 'ko' });
      this.hooks.onNetEvent?.({ ev: 'koFlash' });
    }
    if (loser) {
      this.spawnBurst(loser.x, loser.y - 98, ['#FFE047', '#FFFFFF', '#FF4D6D', '#4ADE80'], 36, 580, 'star');
    }

    const matchFinished = this.p1Wins >= this.roundsToWin || this.p2Wins >= this.roundsToWin;
    if (matchFinished) {
      this.mode = 'ko';
      this.koTimer = 2.15;
      this.hooks.onCallout?.('KO!');
      if (!this.isNetGuest) this.hooks.onNetEvent?.({ ev: 'callout', text: 'KO!' });
      this.spawnConfetti(100);
    } else {
      this.mode = 'roundOver';
      this.koTimer = 1.75;
      const winLabel = winner ? (winner.playerIndex === 0 ? 'P1!' : (this.isTwoPlayer ? 'P2!' : 'CPU!')) : 'SERI!';
      this.hooks.onCallout?.(`KO • ${winLabel}`);
      if (!this.isNetGuest) this.hooks.onNetEvent?.({ ev: 'callout', text: `KO • ${winLabel}` });
      this.spawnConfetti(52);
    }
  }

  updateFighterAnimCurves(f, dt) {
    // Smooth procedural secondary motion for real PNG sprites!
    f.animOffsetX *= Math.pow(0.01, dt);
    f.animOffsetY *= Math.pow(0.01, dt);

    if (f.state === 'attack' || f.state === 'skill' || f.state === 'super') {
      const p = f.attackProgress;
      const mk = f.moveKind;

      if (mk === 'combo1') {
        if (p < 0.22) { f.animOffsetX = -12; f.animRot = -0.10; f.scaleX = 0.90; f.scaleY = 1.09; }
        else if (p < 0.62) { f.animOffsetX = 28; f.animRot = 0.16; f.scaleX = 1.16; f.scaleY = 0.92; }
        else { f.animOffsetX = 8; f.animRot = 0.04; f.scaleX = 1.02; f.scaleY = 0.99; }
      } else if (mk === 'combo2') {
        if (p < 0.22) { f.animOffsetX = -18; f.animRot = -0.18; f.scaleX = 0.86; f.scaleY = 1.14; }
        else if (p < 0.65) { f.animOffsetX = 42; f.animRot = 0.24; f.scaleX = 1.22; f.scaleY = 0.88; }
        else { f.animOffsetX = 12; f.animRot = 0.06; f.scaleX = 1.04; f.scaleY = 0.98; }
      } else if (mk === 'combo3') {
        // Big whipping spin-kick arc!
        if (p < 0.18) { f.animRot = -0.24; f.scaleX = 0.84; f.scaleY = 1.18; }
        else if (p < 0.72) {
          const sp = (p - 0.18) / 0.54;
          f.animOffsetX = 34 * Math.sin(sp * Math.PI);
          f.animRot = -0.18 + sp * 0.52;
          f.scaleX = 1.20;
          f.scaleY = 0.90;
        } else { f.animRot = 0.08; f.scaleX = 1.02; f.scaleY = 0.98; }
      } else if (mk === 'dash') {
        if (p < 0.16) {
          f.animOffsetX = -20; f.animRot = -0.16; f.scaleX = 1.22; f.scaleY = 0.74;
        } else if (p < 0.78) {
          f.animOffsetX = 32; f.animRot = 0.28; f.scaleX = 1.28; f.scaleY = 0.84;
          f.trailTimer -= dt;
          if (f.trailTimer <= 0) {
            f.trailTimer = 0.045;
            this.spawnSpeedLines(f.x, f.y, f.facing, f.def.colors.slash[1], 3);
            this.spawnDust(f.x - f.facing * 35, this.groundY, 2, 24);
          }
        } else {
          f.animOffsetX = -8; f.animRot = -0.14; f.scaleX = 0.90; f.scaleY = 1.12;
        }
      } else if (mk === 'upper') {
        if (p < 0.16) { f.animRot = 0.18; f.scaleX = 1.20; f.scaleY = 0.76; }
        else {
          f.animRot = -0.20 + p * 0.14;
          f.scaleX = 0.84;
          f.scaleY = 1.26;
          f.trailTimer -= dt;
          if (f.trailTimer <= 0) {
            f.trailTimer = 0.04;
            this.spawnBurst(f.x, f.y - 40, f.def.colors.slash, 3, 180, 'star');
          }
        }
      } else if (mk === 'spin') {
        // Rapid mid-air tornado spin!
        f.animRot = Math.sin(p * Math.PI * 4) * 0.36;
        f.scaleX = 0.78 + Math.abs(Math.cos(p * Math.PI * 4)) * 0.42;
        f.scaleY = 1.05;
        f.trailTimer -= dt;
        if (f.trailTimer <= 0) {
          f.trailTimer = 0.04;
          this.spawnBurst(f.x, f.y - 90, f.def.colors.slash, 3, 220, 'star');
        }
      } else if (mk === 'slam') {
        if (p < 0.42) {
          f.animRot = -0.26;
          f.scaleX = 0.88;
          f.scaleY = 1.22;
        } else {
          f.animRot = 0.32;
          f.scaleX = 1.14;
          f.scaleY = 0.90;
        }
      } else if (mk === 'super') {
        if (p < 0.25) {
          f.animOffsetX = -16; f.animRot = -0.14; f.scaleX = 1.24; f.scaleY = 0.80;
        } else {
          f.animOffsetX = 24; f.animRot = 0.18; f.scaleX = 1.18; f.scaleY = 0.92;
        }
      }
      return;
    }

    if (f.state === 'hurt') {
      f.animRot = -0.26 - Math.min(0.28, Math.abs(f.vy) / 1400);
      return;
    }
    if (f.state === 'ko') {
      // Smoothly tumble onto the floor and stay knocked down FLAT!
      const targetRot = -Math.PI / 2;
      if (!f.onGround) {
        f.koRot += (-1.25 - f.koRot) * Math.min(1, dt * 8);
      } else {
        f.koRot += (targetRot - f.koRot) * Math.min(1, dt * 13);
      }
      f.animRot = f.koRot;
      const flatProgress = Math.min(1, Math.abs(f.koRot) / (Math.PI / 2));
      f.koLiftY = -30 * flatProgress;
      return;
    }
    if (f.state === 'win') {
      f.animRot = Math.sin(this.time * 10) * 0.08;
      return;
    }

    // Idle / Walk / Jump breathing & velocity squash
    if (!f.onGround) {
      const airTilt = Math.max(-0.18, Math.min(0.18, f.vy * 0.00022));
      f.animRot += (airTilt - f.animRot) * Math.min(1, dt * 12);
    } else if (Math.abs(f.vx) > 25) {
      const strideDir = Math.sign(f.vx) * f.facing; // +1 forward sprint, -1 cautious backstep
      const prevSin = Math.sin(f.walkPhase);
      f.walkPhase += dt * (strideDir >= 0 ? 17 : 13) * strideDir;
      const curSin = Math.sin(f.walkPhase);
      // Puff footstep dust exactly when either foot crosses down!
      if ((prevSin < 0 && curSin >= 0) || (prevSin > 0 && curSin <= 0)) {
        this.spawnDust(f.x - f.facing * (strideDir >= 0 ? 18 : -10), this.groundY, 3, 28);
      }
      const targetTilt = strideDir >= 0 ? 0.14 : -0.07;
      f.animRot += (targetTilt - f.animRot) * Math.min(1, dt * 14);
    } else {
      f.animRot += (0 - f.animRot) * Math.min(1, dt * 12);
    }
  }

  updateFighter(f, foe, input, dt) {
    f.scaleX += (1 - f.scaleX) * Math.min(1, dt * 14);
    f.scaleY += (1 - f.scaleY) * Math.min(1, dt * 14);
    if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
    if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    if (f.attackCooldown > 0) f.attackCooldown = Math.max(0, f.attackCooldown - dt);
    if (f.comboWindow > 0) f.comboWindow = Math.max(0, f.comboWindow - dt);
    if (f.skill1Cd > 0) f.skill1Cd = Math.max(0, f.skill1Cd - dt);
    if (f.skill2Cd > 0) f.skill2Cd = Math.max(0, f.skill2Cd - dt);
    if (f.bufferTimer > 0) {
      f.bufferTimer -= dt;
      if (f.bufferTimer <= 0) f.bufferedMove = null;
    }

    // Input buffering so combos chain smoothly like real Tekken!
    if (f.state === 'attack' || f.state === 'skill') {
      if (input.super && f.super >= 100) { f.bufferedMove = 'super'; f.bufferTimer = 0.25; }
      else if (input.skill2 && f.skill2Cd <= 0) { f.bufferedMove = 'skill2'; f.bufferTimer = 0.22; }
      else if (input.skill1 && f.skill1Cd <= 0) { f.bufferedMove = 'skill1'; f.bufferTimer = 0.22; }
      else if (input.attack && f.attackProgress > 0.35) { f.bufferedMove = 'attack'; f.bufferTimer = 0.24; }
    }

    if (f.state === 'ko' || f.state === 'win') {
      f.vx *= Math.pow(0.08, dt);
    } else if (f.state === 'hurt') {
      f.stateTimer -= dt;
      f.vx *= Math.pow(0.22, dt);
      if (f.stateTimer <= 0) f.state = 'idle';
    } else if (f.state === 'super') {
      f.stateTimer -= dt;
      f.attackProgress = 1 - Math.max(0, f.stateTimer) / Math.max(0.01, f.attackDuration);
      f.vx *= Math.pow(0.08, dt);
      if (f.stateTimer <= 0) {
        f.state = 'idle';
        f.moveKind = 'idle';
      }
    } else if (f.state === 'attack' || f.state === 'skill') {
      f.stateTimer -= dt;
      f.attackProgress = 1 - Math.max(0, f.stateTimer) / Math.max(0.01, f.attackDuration);
      if (f.moveKind === 'dash') {
        f.vx *= Math.pow(0.36, dt);
      } else if (f.moveKind === 'slam' && f.attackProgress > 0.42 && !f.onGround) {
        f.vy += 1800 * dt; // Fast meteor dive slam!
      } else {
        f.vx *= Math.pow(0.18, dt);
      }

      if (!f.attackDidHit && f.attackProgress > 0.14 && f.attackProgress < 0.80) {
        const dx = (foe.x - f.x) * f.facing;
        const dy = Math.abs(foe.y - f.y);
        if (dx > -46 && dx < f.activeMoveRange && dy < 168) {
          f.attackDidHit = true;
          this.applyHit(f, foe, f.activeMoveDmg, {
            isHeavy: f.activeMoveHeavy,
            isLaunch: f.activeMoveLaunch,
            comboStep: f.state === 'attack' ? f.comboStep : 3
          });
        }
      }
      if (f.stateTimer <= 0) {
        f.state = 'idle';
        f.moveKind = 'idle';
        // Execute buffered follow-up immediately!
        if (f.bufferedMove === 'super' && f.super >= 100) this.triggerSuper(f);
        else if (f.bufferedMove === 'skill2' && f.skill2Cd <= 0) this.triggerSkill2(f);
        else if (f.bufferedMove === 'skill1' && f.skill1Cd <= 0) this.triggerSkill1(f);
        else if (f.bufferedMove === 'attack') this.triggerBasicAttack(f);
      }
    } else {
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
        f.scaleX = 0.82;
        f.scaleY = 1.24;
        this.spawnDust(f.x, this.groundY, 7);
        if (this.mode === 'fighting') window.soundEngine?.play('jump');
      }

      if (input.super && f.super >= 100) this.triggerSuper(f);
      else if (input.skill2 && f.skill2Cd <= 0) this.triggerSkill2(f);
      else if (input.skill1 && f.skill1Cd <= 0) this.triggerSkill1(f);
      else if (input.attack) this.triggerBasicAttack(f);
    }

    this.updateFighterAnimCurves(f, dt);

    // Physics
    f.vy += this.gravity * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.y >= this.groundY) {
      if (!f.onGround) {
        // Dramatic KO ground slam + single bounce onto their back!
        if (f.state === 'ko' && !f.koBounced) {
          f.koBounced = true;
          f.y = this.groundY;
          f.vy = -240;
          f.vx *= 0.45;
          f.onGround = false;
          this.addShake(16, 0, 1);
          this.spawnGroundShockwave(f.x, '#FFE047');
          if (this.mode === 'fighting') window.soundEngine?.play('land');
        } else if (f.slamArmed) {
          f.slamArmed = false;
          this.addShake(20, 0, 1);
          this.spawnGroundShockwave(f.x, f.def.colors.glow);
          if (this.mode === 'fighting') window.soundEngine?.play('hit3');
          if (Math.abs(foe.x - f.x) < 250 && Math.abs(foe.y - f.y) < 150) {
            this.applyHit(f, foe, f.activeMoveDmg * 0.9, { isHeavy: true, isLaunch: true, comboStep: 3 });
          }
        } else if (f.state === 'hurt' && !f.bouncedOnce && Math.abs(f.vy) > 460) {
          f.bouncedOnce = true;
          f.y = this.groundY;
          f.vy = -260;
          f.onGround = false;
          f.scaleX = 1.28;
          f.scaleY = 0.72;
          this.spawnDust(f.x, this.groundY, 8);
          this.addShake(6, 0, 1);
        } else if (f.vy > 180) {
          f.scaleX = 1.22;
          f.scaleY = 0.80;
          this.spawnDust(f.x, this.groundY, 7);
          if (this.mode === 'fighting') window.soundEngine?.play('land');
        }
      }
      if ((!f.bouncedOnce || f.vy >= 0) && (f.state !== 'ko' || f.vy >= 0)) {
        f.y = this.groundY;
        f.vy = 0;
        f.onGround = true;
        if (f.state === 'ko') f.koGrounded = true;
      }
    }

    f.x = Math.max(this.wallPad, Math.min(this.worldW - this.wallPad, f.x));
  }

  separateFighters() {
    const a = this.fighters[0];
    const b = this.fighters[1];
    if (!a || !b) return;
    const minDist = 112;
    const dx = b.x - a.x;
    const absDx = Math.abs(dx);
    if (absDx < minDist && Math.abs(a.y - b.y) < 130) {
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

    // On Net Guest device, advance ONLY visuals/camera/particles while Host drives authoritative physics!
    if (this.isNetGuest) {
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 56);
      this.shakeX *= Math.pow(0.004, dt);
      this.shakeY *= Math.pow(0.004, dt);
      if (this.superDim > 0) this.superDim = Math.max(0, this.superDim - dt * 1.15);
      for (const a of this.ambient) {
        a.x += a.vx * dt;
        a.y += a.vy * dt + Math.sin(this.time * 2 + a.rot) * 14 * dt;
        a.rot += a.vrot * dt;
        if (a.y > this.groundY + 20) { a.y = -12; a.x = Math.random() * this.worldW; }
        if (a.x < -20) a.x = this.worldW + 18;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        if (p.shape === 'ring') p.size += p.expand * dt;
        else { p.vy += (p.gravity || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot = (p.rot || 0) + (p.vrot || 0) * dt; }
        p.alpha = Math.min(1, p.life / (p.maxLife * 0.55));
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.life -= dt;
        if (pop.life <= 0) { this.popups.splice(i, 1); continue; }
        pop.y += pop.vy * dt;
        pop.vy *= Math.pow(0.22, dt);
        pop.scale += (1 - pop.scale) * Math.min(1, dt * 18);
        pop.alpha = Math.min(1, pop.life / 0.24);
      }
      const [gp1, gp2] = this.fighters;
      if (gp1 && gp2) {
        const midX = (gp1.x + gp2.x) * 0.5;
        const dist = Math.abs(gp1.x - gp2.x);
        const targetZoom = Math.max(1.03, Math.min(1.22, 1.26 - dist / 2150));
        this.camX += (midX - this.camX) * Math.min(1, dt * 8);
        this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 6);
        const halfVisW = this.worldW / (2 * this.camZoom);
        this.camX = Math.max(halfVisW, Math.min(this.worldW - halfVisW, this.camX));
      }
      this.hooks.onHudUpdate?.(this.getHudSnapshot());
      return;
    }

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 56);
    this.shakeX *= Math.pow(0.004, dt);
    this.shakeY *= Math.pow(0.004, dt);
    if (this.superDim > 0) this.superDim = Math.max(0, this.superDim - dt * 1.15);
    if (this.hitComboTimerP1 > 0) {
      this.hitComboTimerP1 -= dt;
      if (this.hitComboTimerP1 <= 0) this.hitComboP1 = 0;
    }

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
          this.countdownTimer = 0.62;
          this.hooks.onCallout?.(String(this.countdownVal));
          window.soundEngine?.play('countdown');
          this.hooks.onNetEvent?.({ ev: 'callout', text: String(this.countdownVal) });
          this.hooks.onNetEvent?.({ ev: 'sfx', name: 'countdown' });
        } else if (this.countdownVal === 0) {
          this.countdownTimer = 0.58;
          const dict = window.ELUSHAN_DATA.I18N[this.lang] || window.ELUSHAN_DATA.I18N.id;
          this.hooks.onCallout?.(dict.start);
          window.soundEngine?.play('fight');
          this.hooks.onNetEvent?.({ ev: 'callout', text: dict.start });
          this.hooks.onNetEvent?.({ ev: 'sfx', name: 'fight' });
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
          this.mode = 'roundOver';
          this.koTimer = 1.5;
          this.slowMo = 0.55;
          p1.state = 'win';
          p2.state = 'win';
          this.hooks.onCallout?.('SERI!');
          this.spawnConfetti(50);
        }
      }

      this.powerUpTimer -= dt;
      if (this.powerUpTimer <= 0 && this.powerUps.length < 1) {
        this.powerUpTimer = 11 + Math.random() * 5.5;
        this.powerUps.push({
          type: Math.random() < 0.52 ? 'star' : 'heal',
          x: 260 + Math.random() * (this.worldW - 520),
          y: -40,
          vy: 78,
          seed: Math.random() * 10
        });
      }
    }

    if (this.mode === 'roundOver') {
      this.koTimer -= dt;
      this.slowMo = Math.min(1, this.slowMo + dt * 0.65);
      if (this.koTimer <= 0) {
        const [p1, p2] = this.fighters;
        const keep1 = p1 ? Math.max(20, p1.super * 0.45) : 20;
        const keep2 = p2 ? Math.max(20, p2.super * 0.45) : 20;
        this.startRound(this.roundNumber + 1, keep1, keep2);
      }
    }

    if (this.mode === 'ko') {
      this.koTimer -= dt;
      this.slowMo = Math.min(1, this.slowMo + dt * 0.55);
      if (this.koTimer <= 0) {
        this.mode = 'finished';
        const [p1, p2] = this.fighters;
        let winnerIndex = -1;
        if (this.p1Wins > this.p2Wins) winnerIndex = 0;
        else if (this.p2Wins > this.p1Wins) winnerIndex = 1;
        this.hooks.onMatchEnd?.({
          winnerIndex,
          p1: p1.def,
          p2: p2.def,
          isTwoPlayer: this.isTwoPlayer,
          isBossMatch: this.isBossMatch,
          maxComboP1: this.maxComboP1,
          usedSuperP1: this.usedSuperP1,
          usedSuperP2: this.usedSuperP2
        });
      }
    }

    const [p1, p2] = this.fighters;
    if (p1 && p2) {
      let in1 = this.p1Input;
      let in2 = this.p2Input;
      if (this.mode === 'attract') {
        in1 = this.updateAI(0, p1, p2, scaledDt, true);
        in2 = this.updateAI(1, p2, p1, scaledDt, true);
      } else if (this.mode === 'fighting') {
        if (!this.isTwoPlayer) in2 = this.updateAI(1, p2, p1, scaledDt, false);
      } else {
        in1 = { left: false, right: false, jump: false, attack: false, skill1: false, skill2: false, super: false };
        in2 = { left: false, right: false, jump: false, attack: false, skill1: false, skill2: false, super: false };
      }

      this.updateFighter(p1, p2, in1, scaledDt);
      this.updateFighter(p2, p1, in2, scaledDt);
      this.separateFighters();
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * scaledDt;
      p.y += p.vy * scaledDt;
      p.life -= scaledDt;

      // Rich energy ribbon trail!
      this.particles.push({
        x: p.x - Math.sign(p.vx) * 16 + (Math.random() - 0.5) * 20,
        y: p.y + (Math.random() - 0.5) * 26,
        vx: -p.vx * 0.14,
        vy: (Math.random() - 0.5) * 65,
        size: 10 + Math.random() * 10,
        color: i % 2 === 0 ? '#FFFFFF' : p.glow,
        shape: Math.random() < 0.5 ? 'star' : 'circle',
        gravity: 0,
        life: 0.28,
        maxLife: 0.28,
        alpha: 0.9
      });

      const target = this.fighters[p.owner === 0 ? 1 : 0];
      const owner = this.fighters[p.owner];
      if (target && owner) {
        const dx = p.x - target.x;
        const dy = p.y - (target.y - 96);
        if (Math.hypot(dx, dy) < p.radius + 68) {
          this.applyHit(owner, target, p.damage, { isSuper: true, hitX: p.x, hitY: p.y });
          this.projectiles.splice(i, 1);
          continue;
        }
      }
      if (p.life <= 0 || p.x < -120 || p.x > this.worldW + 120) {
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const item = this.powerUps[i];
      item.y = Math.min(this.groundY - 26, item.y + item.vy * dt);
      let taken = false;
      for (const f of this.fighters) {
        if (f.hp > 0 && Math.hypot(f.x - item.x, (f.y - 92) - item.y) < 92) {
          if (item.type === 'heal') {
            f.hp = Math.min(f.maxHp, f.hp + 34);
            this.spawnPopup(item.x, item.y - 42, '+34 ❤️', '#FF4D6D', 42);
          } else {
            f.super = 100;
            this.spawnPopup(item.x, item.y - 42, 'S3 SIAP! ★', '#FFE047', 44);
          }
          this.spawnBurst(item.x, item.y, ['#FFE047', '#FFFFFF', '#FF758F'], 14, 300, 'star');
          window.soundEngine?.play('powerup');
          taken = true;
          break;
        }
      }
      if (taken) this.powerUps.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.shape === 'ring') p.size += p.expand * dt;
      else {
        p.vy += (p.gravity || 0) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot = (p.rot || 0) + (p.vrot || 0) * dt;
      }
      p.alpha = Math.min(1, p.life / (p.maxLife * 0.55));
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.22, dt);
      pop.scale += (1 - pop.scale) * Math.min(1, dt * 18);
      pop.alpha = Math.min(1, pop.life / 0.24);
    }

    if (p1 && p2) {
      const midX = (p1.x + p2.x) * 0.5;
      const dist = Math.abs(p1.x - p2.x);
      const targetZoom = Math.max(1.03, Math.min(1.22, 1.26 - dist / 2150));
      this.camX += (midX - this.camX) * Math.min(1, dt * 6);
      this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 4.5);
      const halfVisW = this.worldW / (2 * this.camZoom);
      this.camX = Math.max(halfVisW, Math.min(this.worldW - halfVisW, this.camX));
    }

    if (this.mode === 'fighting' || this.mode === 'ko' || this.mode === 'roundOver') {
      this.hooks.onHudUpdate?.(this.getHudSnapshot());
    }
  }

  getHudSnapshot() {
    const [p1, p2] = this.fighters;
    const p1Hp = Math.round(p1 ? p1.hp : 0);
    const p2Hp = Math.round(p2 ? p2.hp : 0);
    const p1Max = p1 ? p1.maxHp : this.maxFighterHp;
    const p2Max = p2 ? p2.maxHp : this.maxFighterHp;
    return {
      timer: Math.ceil(this.timer),
      round: this.roundNumber,
      p1Wins: this.p1Wins,
      p2Wins: this.p2Wins,
      p1Hp,
      p2Hp,
      p1HpPct: Math.max(0, Math.min(100, (p1Hp / p1Max) * 100)),
      p2HpPct: Math.max(0, Math.min(100, (p2Hp / p2Max) * 100)),
      p1Super: Math.round(p1 ? p1.super : 0),
      p2Super: Math.round(p2 ? p2.super : 0),
      p1S1Cd: p1 ? p1.skill1Cd : 0,
      p1S2Cd: p1 ? p1.skill2Cd : 0,
      p1S1Max: p1 ? p1.def.stats.skill1Cd : 2.2,
      p1S2Max: p1 ? p1.def.stats.skill2Cd : 4.0,
      p2S1Cd: p2 ? p2.skill1Cd : 0,
      p2S2Cd: p2 ? p2.skill2Cd : 0,
      p2S1Max: p2 ? p2.def.stats.skill1Cd : 2.2,
      p2S2Max: p2 ? p2.def.stats.skill2Cd : 4.0,
      p1Combo: this.hitComboP1
    };
  }

  getNetSnapshot() {
    return {
      mode: this.mode,
      timer: this.timer,
      round: this.roundNumber,
      p1Wins: this.p1Wins,
      p2Wins: this.p2Wins,
      shake: Math.round(this.shake),
      superDim: Number(this.superDim.toFixed(2)),
      superFocus: this.superFocus,
      p1Combo: this.hitComboP1,
      fighters: this.fighters.map((f) => ({
        x: Math.round(f.x),
        y: Math.round(f.y),
        vx: Math.round(f.vx),
        vy: Math.round(f.vy),
        facing: f.facing,
        onGround: f.onGround,
        hp: Math.round(f.hp),
        maxHp: f.maxHp,
        super: Math.round(f.super),
        state: f.state,
        moveKind: f.moveKind,
        attackProgress: Number((f.attackProgress || 0).toFixed(2)),
        hitFlash: Number((f.hitFlash || 0).toFixed(2)),
        invulnTimer: Number((f.invulnTimer || 0).toFixed(2)),
        scaleX: Number((f.scaleX || 1).toFixed(2)),
        scaleY: Number((f.scaleY || 1).toFixed(2)),
        animRot: Number((f.animRot || 0).toFixed(2)),
        animOffsetX: Math.round(f.animOffsetX || 0),
        animOffsetY: Math.round(f.animOffsetY || 0),
        koRot: Number((f.koRot || 0).toFixed(2)),
        koLiftY: Math.round(f.koLiftY || 0),
        walkPhase: Number((f.walkPhase || 0).toFixed(2)),
        skill1Cd: Number((f.skill1Cd || 0).toFixed(2)),
        skill2Cd: Number((f.skill2Cd || 0).toFixed(2))
      })),
      projectiles: this.projectiles.map((p) => ({
        owner: p.owner,
        kind: p.kind,
        x: Math.round(p.x),
        y: Math.round(p.y),
        vx: Math.round(p.vx),
        vy: Math.round(p.vy),
        radius: p.radius,
        glow: p.glow,
        spin: p.spin
      })),
      powerUps: this.powerUps.map((it) => ({
        type: it.type,
        x: Math.round(it.x),
        y: Math.round(it.y),
        seed: it.seed
      }))
    };
  }

  applyNetSnapshot(s) {
    if (!s || !Array.isArray(s.fighters)) return;
    this.mode = s.mode;
    this.timer = s.timer;
    this.roundNumber = s.round;
    this.p1Wins = s.p1Wins;
    this.p2Wins = s.p2Wins;
    this.shake = Math.max(this.shake, s.shake || 0);
    this.superDim = s.superDim || 0;
    this.superFocus = s.superFocus || null;
    this.hitComboP1 = s.p1Combo || 0;

    s.fighters.forEach((nf, i) => {
      const f = this.fighters[i];
      if (!f) return;
      Object.assign(f, nf);
    });
    this.projectiles = s.projectiles || [];
    this.powerUps = s.powerUps || [];
  }

  render() {
    const ctx = this.ctx;
    const vw = this.viewW;
    const vh = this.viewH;
    const dpr = this.dpr;
    const R = window.ElushanRenderer;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const scale = Math.max(vw / this.worldW, vh / this.worldH);
    const totalScale = scale * this.camZoom;
    const visH = vh / totalScale;
    const sx = (Math.random() - 0.5) * this.shake + this.shakeX;
    const sy = (Math.random() - 0.5) * this.shake + this.shakeY;

    const desiredBottom = this.groundY + (vw > vh * 1.85 ? 105 : 134);
    const targetCamY = Math.max(visH / 2, Math.min(this.worldH - visH / 2, desiredBottom - visH / 2));

    ctx.translate(vw / 2 + sx, vh / 2 + sy);
    ctx.scale(totalScale, totalScale);
    ctx.translate(-this.camX, -targetCamY);

    R.drawStage(ctx, this.stage, this.worldW, this.worldH, this.groundY, this.time);

    // Cinematic dramatic dim + radial burst behind Ultimate S3!
    if (this.superDim > 0.01 && this.superFocus) {
      ctx.save();
      ctx.fillStyle = `rgba(12, 16, 40, ${this.superDim})`;
      ctx.fillRect(0, 0, this.worldW, this.worldH);
      ctx.translate(this.superFocus.x, this.superFocus.y);
      ctx.rotate(this.time * 2.4);
      ctx.globalAlpha = this.superDim * 0.9;
      for (let i = 0; i < 16; i++) {
        ctx.rotate((Math.PI * 2) / 16);
        ctx.fillStyle = i % 2 === 0 ? this.superFocus.color : '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-22, -620);
        ctx.lineTo(22, -620);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    for (const a of this.ambient) R.drawParticle(ctx, a);
    for (const item of this.powerUps) R.drawPowerUp(ctx, item, this.time);
    for (const f of this.fighters) R.drawFighter(ctx, f, this.time);
    for (const p of this.projectiles) R.drawProjectile(ctx, p, this.time);
    for (const p of this.particles) R.drawParticle(ctx, p);
    for (const pop of this.popups) R.drawPopup(ctx, pop);

    ctx.restore();
  }
}

window.BattleEngine = BattleEngine;
