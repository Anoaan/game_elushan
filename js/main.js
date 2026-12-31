// UI controller, screen router, keyboard + touch bindings, Sticker Album (localStorage), and RAF loop.
(function () {
  const DATA = window.ELUSHAN_DATA;
  const SOUND = window.soundEngine;
  const R = window.ElushanRenderer;
  const SAVE_KEY = 'elushan_arena_save_v1';

  const defaultSave = {
    stars: 0,
    wins: 0,
    stickers: []
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { ...defaultSave, stickers: [] };
      const parsed = JSON.parse(raw);
      return {
        stars: Number(parsed.stars) || 0,
        wins: Number(parsed.wins) || 0,
        stickers: Array.isArray(parsed.stickers) ? parsed.stickers : []
      };
    } catch {
      return { ...defaultSave, stickers: [] };
    }
  }

  function writeSave(s) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    } catch {
      // ignore storage errors
    }
  }

  const state = {
    screen: 'title', // title | select | battle
    isTwoPlayer: false,
    diffId: 'ceria',
    p1Id: 'kai',
    p2Id: 'zed',
    stageId: 'dino',
    pickingSlot: 'p1', // p1 | p2
    touchVisible: window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window,
    winnerId: 'kai',
    save: loadSave()
  };

  // DOM refs
  const el = {
    canvas: document.getElementById('gameCanvas'),
    koFlash: document.getElementById('koFlash'),
    menuUtilities: document.getElementById('menuUtilities'),
    btnFullscreen: document.getElementById('btnFullscreen'),
    fsIcon: document.getElementById('fsIcon'),
    btnSound: document.getElementById('btnSound'),
    btnMusic: document.getElementById('btnMusic'),
    soundIcon: document.getElementById('soundIcon'),
    musicIcon: document.getElementById('musicIcon'),
    trophyIcon: document.getElementById('trophyIcon'),
    btnAlbum: document.getElementById('btnAlbum'),
    totalStarsBadge: document.getElementById('totalStarsBadge'),

    screenTitle: document.getElementById('screenTitle'),
    screenSelect: document.getElementById('screenSelect'),
    screenBattle: document.getElementById('screenBattle'),

    mode1P: document.getElementById('mode1P'),
    mode2P: document.getElementById('mode2P'),
    difficultyBar: document.getElementById('difficultyBar'),
    btnPlay: document.getElementById('btnPlay'),
    btnControlsInfo: document.getElementById('btnControlsInfo'),
    btnInstallApp: document.getElementById('btnInstallApp'),

    btnSelectBack: document.getElementById('btnSelectBack'),
    selectModeBadge: document.getElementById('selectModeBadge'),
    slotP1: document.getElementById('slotP1'),
    slotP2: document.getElementById('slotP2'),
    badgeP2: document.getElementById('badgeP2'),
    previewP1: document.getElementById('previewP1'),
    previewP2: document.getElementById('previewP2'),
    nameP1: document.getElementById('nameP1'),
    nameP2: document.getElementById('nameP2'),
    skillP1: document.getElementById('skillP1'),
    skillP2: document.getElementById('skillP2'),
    slotHint: document.getElementById('slotHint'),
    fighterGrid: document.getElementById('fighterGrid'),
    stageGrid: document.getElementById('stageGrid'),
    btnStartBattle: document.getElementById('btnStartBattle'),

    hudAvatarP1: document.getElementById('hudAvatarP1'),
    hudAvatarP2: document.getElementById('hudAvatarP2'),
    hudNameP1: document.getElementById('hudNameP1'),
    hudNameP2: document.getElementById('hudNameP2'),
    hudTagP2: document.getElementById('hudTagP2'),
    hudRoundsP1: document.getElementById('hudRoundsP1'),
    hudRoundsP2: document.getElementById('hudRoundsP2'),
    hudHpTextP1: document.getElementById('hudHpTextP1'),
    hudHpTextP2: document.getElementById('hudHpTextP2'),
    hudHpFillP1: document.getElementById('hudHpFillP1'),
    hudHpFillP2: document.getElementById('hudHpFillP2'),
    hudHpTrailP1: document.getElementById('hudHpTrailP1'),
    hudHpTrailP2: document.getElementById('hudHpTrailP2'),
    hudSuperP1: document.getElementById('hudSuperP1'),
    hudSuperP2: document.getElementById('hudSuperP2'),
    hudSuperReadyP1: document.getElementById('hudSuperReadyP1'),
    hudSuperReadyP2: document.getElementById('hudSuperReadyP2'),
    hudTimer: document.getElementById('hudTimer'),
    btnPause: document.getElementById('btnPause'),
    btnBattleMute: document.getElementById('btnBattleMute'),
    btnToggleTouch: document.getElementById('btnToggleTouch'),
    calloutBanner: document.getElementById('calloutBanner'),
    keyHints: document.getElementById('keyHints'),
    keyHintP2: document.getElementById('keyHintP2'),
    touchControls: document.getElementById('touchControls'),
    mlJoystick: document.getElementById('mlJoystick'),
    mlJoyKnob: document.getElementById('mlJoyKnob'),
    joyArrLeft: document.getElementById('joyArrLeft'),
    joyArrRight: document.getElementById('joyArrRight'),
    joyArrUp: document.getElementById('joyArrUp'),
    touchS1Btn: document.getElementById('touchS1Btn'),
    touchS2Btn: document.getElementById('touchS2Btn'),
    touchS1Icon: document.getElementById('touchS1Icon'),
    touchS2Icon: document.getElementById('touchS2Icon'),
    touchS3Icon: document.getElementById('touchS3Icon'),
    touchS1Ring: document.getElementById('touchS1Ring'),
    touchS2Ring: document.getElementById('touchS2Ring'),
    touchS3Ring: document.getElementById('touchS3Ring'),
    touchS1Cd: document.getElementById('touchS1Cd'),
    touchS2Cd: document.getElementById('touchS2Cd'),
    touchSuperBtn: document.getElementById('touchSuperBtn'),

    modalResult: document.getElementById('modalResult'),
    resultCrown: document.getElementById('resultCrown'),
    resultTitle: document.getElementById('resultTitle'),
    resultSubtitle: document.getElementById('resultSubtitle'),
    resultCanvas: document.getElementById('resultCanvas'),
    resultStars: document.getElementById('resultStars'),
    resultUnlock: document.getElementById('resultUnlock'),
    btnRematch: document.getElementById('btnRematch'),
    btnChangeHero: document.getElementById('btnChangeHero'),
    btnResultHome: document.getElementById('btnResultHome'),

    modalPause: document.getElementById('modalPause'),
    btnResume: document.getElementById('btnResume'),
    btnPauseRestart: document.getElementById('btnPauseRestart'),
    btnPauseSelect: document.getElementById('btnPauseSelect'),
    btnPauseHome: document.getElementById('btnPauseHome'),

    modalAlbum: document.getElementById('modalAlbum'),
    albumStars: document.getElementById('albumStars'),
    albumWins: document.getElementById('albumWins'),
    stickerGrid: document.getElementById('stickerGrid'),

    modalControls: document.getElementById('modalControls')
  };

  // Crisp inline icons
  el.fsIcon.innerHTML = `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/></svg>`;
  el.soundIcon.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>`;
  el.musicIcon.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
  el.trophyIcon.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4a2 2 0 0 1-2-2V5h4"/><path d="M18 9h2a2 2 0 0 0 2-2V5h-4"/><path d="M6 5h12v4a6 6 0 0 1-12 0V5z"/><path d="M12 15v4"/><path d="M8 19h8"/></svg>`;

  R.preloadAll();

  const engine = new window.BattleEngine(el.canvas, {
    onCallout: showCallout,
    onKoFlash: triggerKoFlash,
    onHudUpdate: updateBattleHud,
    onMatchEnd: handleMatchEnd
  });

  function showCallout(text) {
    el.calloutBanner.textContent = text;
    el.calloutBanner.classList.remove('pop');
    void el.calloutBanner.offsetWidth;
    el.calloutBanner.classList.add('pop');
  }

  function triggerKoFlash() {
    el.koFlash.classList.add('show');
    setTimeout(() => el.koFlash.classList.remove('show'), 260);
  }

  function updateSoundUI() {
    el.btnSound.classList.toggle('muted', !SOUND.sfxEnabled);
    el.btnMusic.classList.toggle('muted', !SOUND.musicEnabled);
    el.btnBattleMute.textContent = SOUND.sfxEnabled ? '🔊' : '🔇';
    el.totalStarsBadge.textContent = state.save.stars;
  }

  function setScreen(name) {
    state.screen = name;
    el.screenTitle.classList.toggle('active', name === 'title');
    el.screenSelect.classList.toggle('active', name === 'select');
    el.screenBattle.classList.toggle('active', name === 'battle');
    el.menuUtilities.classList.toggle('hidden-util', name === 'battle');

    if (name === 'title') {
      engine.setupAttract();
      SOUND.startMusic(false);
    } else if (name === 'select') {
      renderSelectUI();
      SOUND.startMusic(false);
    } else if (name === 'battle') {
      applyTouchVisibility();
      SOUND.startMusic(true);
    }
  }

  function applyTouchVisibility() {
    el.touchControls.classList.toggle('visible', state.touchVisible);
    el.keyHints.style.display = state.touchVisible ? 'none' : 'flex';
    el.keyHintP2.style.display = state.isTwoPlayer ? 'flex' : 'none';
  }

  const portraitFallbackCache = {};
  function getFallbackPortrait(fighterId) {
    if (!portraitFallbackCache[fighterId]) {
      portraitFallbackCache[fighterId] = R.drawPortraitDataUrl(fighterId);
    }
    return portraitFallbackCache[fighterId];
  }

  function applyPortraitWithFallback(imgEl, fighter) {
    imgEl.onerror = () => {
      imgEl.onerror = null;
      imgEl.src = getFallbackPortrait(fighter.id);
    };
    imgEl.src = fighter.portrait;
  }

  function buildFighterAndStageGrids() {
    el.fighterGrid.innerHTML = '';
    DATA.FIGHTERS.forEach((f) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'fighter-card';
      card.dataset.id = f.id;
      card.innerHTML = `
        <div class="card-portrait-wrap" style="background: ${f.colors.cardBg}">
          <img alt="${f.name}" />
          <div class="card-badges"></div>
        </div>
        <div class="card-name">${f.name}</div>
        <div class="card-role">${f.role}</div>
      `;
      applyPortraitWithFallback(card.querySelector('img'), f);
      card.addEventListener('click', () => {
        SOUND.play('select');
        if (state.pickingSlot === 'p1') {
          state.p1Id = f.id;
          // Auto-advance slot so kids tap twice and immediately pick both!
          if (!state.isTwoPlayer && state.p2Id === f.id) {
            const alt = DATA.FIGHTERS.find((x) => x.id !== f.id);
            if (alt) state.p2Id = alt.id;
          }
          state.pickingSlot = 'p2';
        } else {
          state.p2Id = f.id;
          state.pickingSlot = 'p1';
        }
        renderSelectUI();
      });
      el.fighterGrid.appendChild(card);
    });

    el.stageGrid.innerHTML = '';
    DATA.STAGES.forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-chip';
      btn.dataset.id = s.id;
      btn.style.backgroundImage = `url('${s.bgImage}'), linear-gradient(180deg, ${s.skyTop}, ${s.groundTop})`;
      btn.innerHTML = `<span class="stage-chip-label">${s.name}</span>`;
      btn.addEventListener('click', () => {
        SOUND.play('click');
        state.stageId = s.id;
        renderSelectUI();
      });
      el.stageGrid.appendChild(btn);
    });
  }

  function renderSelectUI() {
    const p1 = DATA.FIGHTERS.find((f) => f.id === state.p1Id) || DATA.FIGHTERS[0];
    const p2 = DATA.FIGHTERS.find((f) => f.id === state.p2Id) || DATA.FIGHTERS[1];

    el.selectModeBadge.textContent = state.isTwoPlayer ? '2P BERDUA' : '1P vs CPU';
    el.badgeP2.textContent = state.isTwoPlayer ? 'P2' : 'CPU';

    el.nameP1.textContent = p1.name;
    el.skillP1.textContent = `★ ${p1.skillName}`;
    el.nameP2.textContent = p2.name;
    el.skillP2.textContent = `★ ${p2.skillName}`;

    el.slotP1.classList.toggle('active-slot', state.pickingSlot === 'p1');
    el.slotP2.classList.toggle('active-slot', state.pickingSlot === 'p2');
    el.slotHint.textContent = state.pickingSlot === 'p1'
      ? 'Ketuk kartu untuk memilih Jagoan P1'
      : `Ketuk kartu untuk memilih Lawan (${state.isTwoPlayer ? 'P2' : 'CPU'})`;

    Array.from(el.fighterGrid.children).forEach((card) => {
      const id = card.dataset.id;
      const isP1 = id === state.p1Id;
      const isP2 = id === state.p2Id;
      card.classList.toggle('selected-p1', isP1 && !isP2);
      card.classList.toggle('selected-p2', isP2 && !isP1);
      card.classList.toggle('selected-both', isP1 && isP2);
      const badgeWrap = card.querySelector('.card-badges');
      badgeWrap.innerHTML = `${isP1 ? '<span class="mini-p-tag p1">P1</span>' : ''}${isP2 ? `<span class="mini-p-tag p2">${state.isTwoPlayer ? 'P2' : 'CPU'}</span>` : ''}`;
    });

    Array.from(el.stageGrid.children).forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.id === state.stageId);
    });
  }

  function startBattle() {
    closeAllModals();
    const p1 = DATA.FIGHTERS.find((f) => f.id === state.p1Id) || DATA.FIGHTERS[0];
    const p2 = DATA.FIGHTERS.find((f) => f.id === state.p2Id) || DATA.FIGHTERS[1];

    applyPortraitWithFallback(el.hudAvatarP1, p1);
    applyPortraitWithFallback(el.hudAvatarP2, p2);
    el.hudNameP1.textContent = p1.name;
    el.hudNameP2.textContent = p2.name;
    el.hudTagP2.textContent = state.isTwoPlayer ? 'P2' : 'CPU';
    el.touchS1Icon.textContent = p1.skills.s1.icon;
    el.touchS2Icon.textContent = p1.skills.s2.icon;
    el.touchS3Icon.textContent = p1.skills.s3.icon;

    el.hudHpFillP1.style.width = '100%';
    el.hudHpFillP2.style.width = '100%';
    el.hudHpTrailP1.style.width = '100%';
    el.hudHpTrailP2.style.width = '100%';
    el.hudHpTextP1.textContent = engine.maxFighterHp;
    el.hudHpTextP2.textContent = engine.maxFighterHp;
    el.hudHpFillP1.classList.remove('low-hp');
    el.hudHpFillP2.classList.remove('low-hp');
    updateRoundPips(0, 0);

    setScreen('battle');
    engine.startMatch({
      p1Id: state.p1Id,
      p2Id: state.p2Id,
      stageId: state.stageId,
      isTwoPlayer: state.isTwoPlayer,
      diffId: state.diffId
    });
  }

  function updateRoundPips(p1Wins, p2Wins) {
    Array.from(el.hudRoundsP1.children).forEach((pip, i) => {
      pip.classList.toggle('won', i < p1Wins);
    });
    Array.from(el.hudRoundsP2.children).forEach((pip, i) => {
      pip.classList.toggle('won', i < p2Wins);
    });
  }

  function updateBattleHud(snap) {
    el.hudTimer.textContent = snap.timer;
    el.hudHpTextP1.textContent = snap.p1Hp;
    el.hudHpTextP2.textContent = snap.p2Hp;

    const pct1 = snap.p1HpPct ?? snap.p1Hp;
    const pct2 = snap.p2HpPct ?? snap.p2Hp;

    el.hudHpFillP1.style.width = `${pct1}%`;
    el.hudHpFillP2.style.width = `${pct2}%`;
    el.hudHpTrailP1.style.width = `${pct1}%`;
    el.hudHpTrailP2.style.width = `${pct2}%`;

    el.hudHpFillP1.classList.toggle('low-hp', pct1 <= 25);
    el.hudHpFillP2.classList.toggle('low-hp', pct2 <= 25);

    updateRoundPips(snap.p1Wins || 0, snap.p2Wins || 0);

    el.hudSuperP1.style.width = `${snap.p1Super}%`;
    el.hudSuperP2.style.width = `${snap.p2Super}%`;
    const r1 = snap.p1Super >= 100;
    const r2 = snap.p2Super >= 100;
    el.hudSuperP1.classList.toggle('ready', r1);
    el.hudSuperP2.classList.toggle('ready', r2);
    el.hudSuperReadyP1.classList.toggle('show', r1);
    el.hudSuperReadyP2.classList.toggle('show', r2);
    el.touchSuperBtn.classList.toggle('ready', r1);

    // Mobile Legends radial conic-gradient cooldown & charge rings!
    const c1 = snap.p1S1Cd || 0;
    const c2 = snap.p1S2Cd || 0;
    const m1 = snap.p1S1Max || 2.2;
    const m2 = snap.p1S2Max || 4.0;
    const deg1 = Math.round(Math.max(0, Math.min(1, 1 - c1 / m1)) * 360);
    const deg2 = Math.round(Math.max(0, Math.min(1, 1 - c2 / m2)) * 360);
    const deg3 = Math.round(Math.max(0, Math.min(1, (snap.p1Super || 0) / 100)) * 360);

    el.touchS1Ring.style.background = `conic-gradient(#38bdf8 ${deg1}deg, rgba(15, 23, 42, 0.62) 0deg)`;
    el.touchS2Ring.style.background = `conic-gradient(#f472b6 ${deg2}deg, rgba(15, 23, 42, 0.62) 0deg)`;
    el.touchS3Ring.style.background = `conic-gradient(#facc15 ${deg3}deg, rgba(15, 23, 42, 0.62) 0deg)`;

    el.touchS1Btn.classList.toggle('cooling', c1 > 0);
    el.touchS2Btn.classList.toggle('cooling', c2 > 0);
    el.touchS1Cd.classList.toggle('show', c1 > 0);
    el.touchS2Cd.classList.toggle('show', c2 > 0);
    if (c1 > 0) el.touchS1Cd.textContent = c1.toFixed(1);
    if (c2 > 0) el.touchS2Cd.textContent = c2.toFixed(1);
  }

  function unlockSticker(id, newlyUnlocked) {
    if (!state.save.stickers.includes(id)) {
      state.save.stickers.push(id);
      const st = DATA.STICKERS.find((x) => x.id === id);
      if (st) newlyUnlocked.push(st);
    }
  }

  function handleMatchEnd({ winnerIndex, p1, p2, isTwoPlayer, usedSuperP1, usedSuperP2 }) {
    const newlyUnlocked = [];
    let earnedStars = 1; // Always reward kids with at least 1 encouragement star!

    if (winnerIndex === 0) {
      state.winnerId = p1.id;
      earnedStars = 3;
      state.save.wins += 1;
      el.resultCrown.textContent = '👑';
      el.resultTitle.textContent = 'HEBAT SEKALI!';
      el.resultSubtitle.textContent = isTwoPlayer ? `P1 (${p1.name}) MENANG!` : `${p1.name} JUARA!`;
      SOUND.play('win');
      unlockSticker('first_win', newlyUnlocked);
      unlockSticker(`${p1.id}_fan`, newlyUnlocked);
    } else if (winnerIndex === 1) {
      state.winnerId = p2.id;
      if (isTwoPlayer) {
        earnedStars = 3;
        state.save.wins += 1;
        el.resultCrown.textContent = '👑';
        el.resultTitle.textContent = 'KEREN BANGET!';
        el.resultSubtitle.textContent = `P2 (${p2.name}) MENANG!`;
        SOUND.play('win');
        unlockSticker('first_win', newlyUnlocked);
        unlockSticker(`${p2.id}_fan`, newlyUnlocked);
      } else {
        earnedStars = 1;
        el.resultCrown.textContent = '💪';
        el.resultTitle.textContent = 'HAMPIR MENANG!';
        el.resultSubtitle.textContent = `${p2.name} Menang Kali Ini — Ayo Coba Lagi!`;
        SOUND.play('encourage');
      }
    } else {
      state.winnerId = p1.id;
      earnedStars = 2;
      el.resultCrown.textContent = '🎉';
      el.resultTitle.textContent = 'SERI SERU!';
      el.resultSubtitle.textContent = 'Keduanya Sama Kuat!';
      SOUND.play('win');
    }

    if (usedSuperP1 || (isTwoPlayer && usedSuperP2)) {
      unlockSticker('super_hero', newlyUnlocked);
    }
    if (isTwoPlayer) {
      unlockSticker('two_player', newlyUnlocked);
    }

    state.save.stars += earnedStars;
    if (state.save.stars >= 15) {
      unlockSticker('champion', newlyUnlocked);
    }
    writeSave(state.save);
    updateSoundUI();

    el.resultStars.innerHTML = `${'⭐'.repeat(earnedStars)} <span>+${earnedStars} Bintang!</span>`;

    if (newlyUnlocked.length > 0) {
      const first = newlyUnlocked[0];
      el.resultUnlock.textContent = `Stiker Baru: ${first.icon} ${first.name}!`;
      el.resultUnlock.classList.remove('hidden');
      setTimeout(() => SOUND.play('sticker'), 450);
    } else {
      el.resultUnlock.classList.add('hidden');
    }

    openModal(el.modalResult);
  }

  function renderAlbum() {
    el.albumStars.textContent = state.save.stars;
    el.albumWins.textContent = state.save.wins;
    el.stickerGrid.innerHTML = '';
    DATA.STICKERS.forEach((s) => {
      const unlocked = state.save.stickers.includes(s.id);
      const tile = document.createElement('div');
      tile.className = `sticker-tile ${unlocked ? 'unlocked' : ''}`;
      tile.innerHTML = `
        <div class="sticker-icon">${s.icon}</div>
        <div class="sticker-name">${s.name}</div>
        <div class="sticker-desc">${unlocked ? '✓ Didapat!' : s.desc}</div>
      `;
      el.stickerGrid.appendChild(tile);
    });
  }

  function openModal(modal) {
    modal.classList.add('open');
  }

  function closeModal(modal) {
    modal.classList.remove('open');
  }

  function closeAllModals() {
    [el.modalResult, el.modalPause, el.modalAlbum, el.modalControls].forEach(closeModal);
  }

  // ==================== EVENT LISTENERS ====================
  function unlockAudioOnce() {
    SOUND.unlock();
    if (SOUND.musicEnabled && !SOUND.bgmTimer) {
      SOUND.startMusic(state.screen === 'battle');
    }
  }
  window.addEventListener('pointerdown', unlockAudioOnce, { once: true });
  window.addEventListener('keydown', unlockAudioOnce, { once: true });

  el.btnFullscreen.addEventListener('click', async () => {
    SOUND.play('click');
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').catch(() => {});
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if browser blocks fullscreen or orientation lock
    }
    setTimeout(() => engine.resize(), 120);
  });

  el.btnSound.addEventListener('click', () => {
    SOUND.setSfxEnabled(!SOUND.sfxEnabled);
    updateSoundUI();
    SOUND.play('click');
  });

  el.btnBattleMute.addEventListener('click', () => {
    const next = !SOUND.sfxEnabled;
    SOUND.setSfxEnabled(next);
    SOUND.setMusicEnabled(next);
    updateSoundUI();
  });

  el.btnMusic.addEventListener('click', () => {
    SOUND.unlock();
    SOUND.setMusicEnabled(!SOUND.musicEnabled);
    updateSoundUI();
    SOUND.play('click');
  });

  el.btnAlbum.addEventListener('click', () => {
    SOUND.play('click');
    renderAlbum();
    openModal(el.modalAlbum);
  });

  el.btnControlsInfo.addEventListener('click', () => {
    SOUND.play('click');
    openModal(el.modalControls);
  });

  // PWA Service Worker & One-Tap Install App prompt (Android/Chrome + iOS helper)
  let deferredInstallPrompt = null;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    el.btnInstallApp.classList.remove('hidden');
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    el.btnInstallApp.classList.add('hidden');
  });

  el.btnInstallApp.addEventListener('click', async () => {
    SOUND.play('click');
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try {
        await deferredInstallPrompt.userChoice;
      } catch {
        // ignore
      }
      deferredInstallPrompt = null;
      el.btnInstallApp.classList.add('hidden');
    }
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      SOUND.play('click');
      closeModal(document.getElementById(btn.dataset.close));
    });
  });

  // Title mode & difficulty
  [el.mode1P, el.mode2P].forEach((btn) => {
    btn.addEventListener('click', () => {
      SOUND.play('click');
      state.isTwoPlayer = btn.dataset.mode === '2p';
      el.mode1P.classList.toggle('active', !state.isTwoPlayer);
      el.mode2P.classList.toggle('active', state.isTwoPlayer);
      el.difficultyBar.classList.toggle('is-hidden', state.isTwoPlayer);
    });
  });

  document.querySelectorAll('.diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      SOUND.play('click');
      state.diffId = btn.dataset.diff;
      document.querySelectorAll('.diff-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  el.btnPlay.addEventListener('click', () => {
    SOUND.play('select');
    state.pickingSlot = 'p1';
    setScreen('select');
  });

  el.btnSelectBack.addEventListener('click', () => {
    SOUND.play('click');
    setScreen('title');
  });

  el.slotP1.addEventListener('click', () => {
    SOUND.play('click');
    state.pickingSlot = 'p1';
    renderSelectUI();
  });

  el.slotP2.addEventListener('click', () => {
    SOUND.play('click');
    state.pickingSlot = 'p2';
    renderSelectUI();
  });

  el.btnStartBattle.addEventListener('click', () => {
    SOUND.play('fight');
    startBattle();
  });

  // Pause & Result buttons
  el.btnPause.addEventListener('click', () => {
    SOUND.play('click');
    engine.setPaused(true);
    openModal(el.modalPause);
  });

  el.btnToggleTouch.addEventListener('click', () => {
    SOUND.play('click');
    state.touchVisible = !state.touchVisible;
    applyTouchVisibility();
  });

  el.btnResume.addEventListener('click', () => {
    SOUND.play('click');
    closeModal(el.modalPause);
    engine.setPaused(false);
  });

  el.btnPauseRestart.addEventListener('click', () => {
    SOUND.play('click');
    startBattle();
  });

  el.btnPauseSelect.addEventListener('click', () => {
    SOUND.play('click');
    closeAllModals();
    engine.setPaused(false);
    setScreen('select');
  });

  el.btnPauseHome.addEventListener('click', () => {
    SOUND.play('click');
    closeAllModals();
    engine.setPaused(false);
    setScreen('title');
  });

  el.btnRematch.addEventListener('click', () => {
    SOUND.play('fight');
    startBattle();
  });

  el.btnChangeHero.addEventListener('click', () => {
    SOUND.play('click');
    closeAllModals();
    setScreen('select');
  });

  el.btnResultHome.addEventListener('click', () => {
    SOUND.play('click');
    closeAllModals();
    setScreen('title');
  });

  // ==================== KEYBOARD INPUT ====================
  const pressedKeys = new Set();

  function syncKeyboardToEngine() {
    const p1 = engine.p1Input;
    const p2 = engine.p2Input;

    // In 1P mode, allow BOTH WASD and Arrow keys for effortless kid play!
    if (state.isTwoPlayer) {
      p1.left = pressedKeys.has('KeyA') || touchState.left;
      p1.right = pressedKeys.has('KeyD') || touchState.right;
      p1.jump = pressedKeys.has('KeyW') || touchState.jump;
      p1.attack = pressedKeys.has('Space') || pressedKeys.has('KeyF') || pressedKeys.has('KeyJ') || touchState.attack;
      p1.skill1 = pressedKeys.has('KeyU') || pressedKeys.has('Digit1') || touchState.skill1;
      p1.skill2 = pressedKeys.has('KeyI') || pressedKeys.has('Digit2') || touchState.skill2;
      p1.super = pressedKeys.has('KeyO') || pressedKeys.has('KeyE') || pressedKeys.has('KeyG') || pressedKeys.has('Digit3') || touchState.super;

      p2.left = pressedKeys.has('ArrowLeft');
      p2.right = pressedKeys.has('ArrowRight');
      p2.jump = pressedKeys.has('ArrowUp');
      p2.attack = pressedKeys.has('KeyL') || pressedKeys.has('Enter') || pressedKeys.has('Slash');
      p2.skill1 = pressedKeys.has('Digit7') || pressedKeys.has('Numpad1');
      p2.skill2 = pressedKeys.has('Digit8') || pressedKeys.has('Numpad2');
      p2.super = pressedKeys.has('KeyK') || pressedKeys.has('Digit9') || pressedKeys.has('Numpad3') || pressedKeys.has('ShiftRight') || pressedKeys.has('Period');
    } else {
      p1.left = pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') || touchState.left;
      p1.right = pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') || touchState.right;
      p1.jump = pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') || touchState.jump;
      p1.attack = pressedKeys.has('Space') || pressedKeys.has('KeyF') || pressedKeys.has('KeyJ') || pressedKeys.has('Enter') || touchState.attack;
      p1.skill1 = pressedKeys.has('KeyU') || pressedKeys.has('Digit1') || pressedKeys.has('KeyZ') || touchState.skill1;
      p1.skill2 = pressedKeys.has('KeyI') || pressedKeys.has('Digit2') || pressedKeys.has('KeyX') || touchState.skill2;
      p1.super = pressedKeys.has('KeyO') || pressedKeys.has('KeyE') || pressedKeys.has('KeyG') || pressedKeys.has('KeyK') || pressedKeys.has('Digit3') || pressedKeys.has('KeyC') || touchState.super;
    }
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'Escape' && state.screen === 'battle' && !el.modalResult.classList.contains('open')) {
      const open = el.modalPause.classList.contains('open');
      if (open) {
        closeModal(el.modalPause);
        engine.setPaused(false);
      } else {
        engine.setPaused(true);
        openModal(el.modalPause);
      }
      return;
    }
    pressedKeys.add(e.code);
    syncKeyboardToEngine();
  });

  window.addEventListener('keyup', (e) => {
    pressedKeys.delete(e.code);
    syncKeyboardToEngine();
  });

  window.addEventListener('blur', () => {
    pressedKeys.clear();
    jumpBtnHeld = false;
    Object.keys(touchState).forEach((k) => { touchState[k] = false; });
    resetJoystick();
  });

  // ==================== TOUCH CONTROLS (Mobile Legends Analog + Curved Arc) ====================
  const touchState = { left: false, right: false, jump: false, attack: false, skill1: false, skill2: false, super: false };
  const joyState = { pointerId: null, centerX: 0, centerY: 0, maxR: 40, upHeld: false };

  function resetJoystick() {
    joyState.pointerId = null;
    joyState.upHeld = false;
    touchState.left = false;
    touchState.right = false;
    if (!jumpBtnHeld) touchState.jump = false;
    el.mlJoyKnob.classList.remove('dragging');
    el.mlJoyKnob.style.transform = 'translate(0px, 0px)';
    el.joyArrLeft.classList.remove('lit');
    el.joyArrRight.classList.remove('lit');
    el.joyArrUp.classList.remove('lit');
    syncKeyboardToEngine();
  }

  function updateJoystickFromPoint(clientX, clientY) {
    const dx = clientX - joyState.centerX;
    const dy = clientY - joyState.centerY;
    const dist = Math.hypot(dx, dy);
    const maxR = joyState.maxR;
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 0 ? Math.sin(ang) * clamped : 0;

    el.mlJoyKnob.style.transform = `translate(${kx}px, ${ky}px)`;

    const dead = 11;
    const goLeft = dx < -dead;
    const goRight = dx > dead;
    const goUp = dy < -24 && Math.abs(dy) >= Math.abs(dx) * 0.55;

    touchState.left = goLeft;
    touchState.right = goRight;
    joyState.upHeld = goUp;
    touchState.jump = goUp || jumpBtnHeld;

    el.joyArrLeft.classList.toggle('lit', goLeft);
    el.joyArrRight.classList.toggle('lit', goRight);
    el.joyArrUp.classList.toggle('lit', goUp);
    syncKeyboardToEngine();
  }

  let jumpBtnHeld = false;

  el.mlJoystick.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    SOUND.unlock();
    if (joyState.pointerId !== null) return;
    const rect = el.mlJoystick.getBoundingClientRect();
    joyState.pointerId = e.pointerId;
    joyState.centerX = rect.left + rect.width / 2;
    joyState.centerY = rect.top + rect.height / 2;
    joyState.maxR = Math.max(32, Math.min(44, rect.width * 0.28));
    el.mlJoyKnob.classList.add('dragging');
    try { el.mlJoystick.setPointerCapture(e.pointerId); } catch {}
    updateJoystickFromPoint(e.clientX, e.clientY);
  });

  el.mlJoystick.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyState.pointerId) return;
    e.preventDefault();
    updateJoystickFromPoint(e.clientX, e.clientY);
  });

  const endJoy = (e) => {
    if (e.pointerId !== joyState.pointerId) return;
    e.preventDefault();
    resetJoystick();
  };
  el.mlJoystick.addEventListener('pointerup', endJoy);
  el.mlJoystick.addEventListener('pointercancel', endJoy);
  el.mlJoystick.addEventListener('lostpointercapture', endJoy);

  document.querySelectorAll('.touch-btn').forEach((btn) => {
    const action = btn.dataset.action;
    if (!action) return;
    const press = (e) => {
      e.preventDefault();
      SOUND.unlock();
      if (action === 'jump') jumpBtnHeld = true;
      touchState[action] = true;
      btn.classList.add('pressed');
      syncKeyboardToEngine();
    };
    const release = (e) => {
      e.preventDefault();
      if (action === 'jump') {
        jumpBtnHeld = false;
        touchState.jump = joyState.upHeld;
      } else {
        touchState[action] = false;
      }
      btn.classList.remove('pressed');
      syncKeyboardToEngine();
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });

  // Resize handling
  window.addEventListener('resize', () => engine.resize());

  // Initialize UI & main animation loop
  buildFighterAndStageGrids();
  updateSoundUI();
  renderSelectUI();

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    engine.update(dt);
    engine.render();

    if (state.screen === 'select') {
      R.drawPreviewFighter(el.previewP1, state.p1Id, engine.time, 'happy');
      R.drawPreviewFighter(el.previewP2, state.p2Id, engine.time + 1.2, 'happy');
    }

    if (el.modalResult.classList.contains('open')) {
      R.drawPreviewFighter(el.resultCanvas, state.winnerId, engine.time, 'win');
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
