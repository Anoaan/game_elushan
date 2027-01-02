// UI controller, screen router, keyboard + touch bindings, Sticker Album (localStorage), and RAF loop.
(function () {
  const DATA = window.ELUSHAN_DATA;
  const SOUND = window.soundEngine;
  const R = window.ElushanRenderer;
  const NET = window.netManager;
  const SAVE_KEY = 'elushan_arena_save_v1';

  const defaultSave = {
    stars: 0,
    wins: 0,
    stickers: [],
    lang: 'id',
    skin: 'classic'
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { ...defaultSave, stickers: [] };
      const parsed = JSON.parse(raw);
      return {
        stars: Number(parsed.stars) || 0,
        wins: Number(parsed.wins) || 0,
        stickers: Array.isArray(parsed.stickers) ? parsed.stickers : [],
        lang: parsed.lang === 'en' ? 'en' : 'id',
        skin: parsed.skin || 'classic'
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

  const loadedSave = loadSave();
  const state = {
    screen: 'title', // title | select | battle
    mode: '1p', // 1p | tour | 2p
    isTwoPlayer: false,
    diffId: 'ceria',
    p1Id: 'kai',
    p2Id: 'zed',
    stageId: 'dino',
    p1Skin: loadedSave.skin || 'classic',
    p2Skin: 'classic',
    lang: loadedSave.lang || 'id',
    tourIndex: 0,
    tourOpponents: [],
    netRole: null, // 'host' | 'guest' | null
    pickingSlot: 'p1', // p1 | p2
    touchVisible: window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window,
    winnerId: 'kai',
    winnerSkin: 'classic',
    save: loadedSave
  };

  function t(key) {
    return (DATA.I18N[state.lang] && DATA.I18N[state.lang][key]) || DATA.I18N.id[key] || key;
  }

  // DOM refs
  const el = {
    canvas: document.getElementById('gameCanvas'),
    koFlash: document.getElementById('koFlash'),
    menuUtilities: document.getElementById('menuUtilities'),
    btnLang: document.getElementById('btnLang'),
    btnFullscreen: document.getElementById('btnFullscreen'),
    fsIcon: document.getElementById('fsIcon'),
    btnSound: document.getElementById('btnSound'),
    btnMusic: document.getElementById('btnMusic'),
    btnSettings: document.getElementById('btnSettings'),
    soundIcon: document.getElementById('soundIcon'),
    musicIcon: document.getElementById('musicIcon'),
    trophyIcon: document.getElementById('trophyIcon'),
    btnAlbum: document.getElementById('btnAlbum'),
    totalStarsBadge: document.getElementById('totalStarsBadge'),

    screenTitle: document.getElementById('screenTitle'),
    screenSelect: document.getElementById('screenSelect'),
    screenBattle: document.getElementById('screenBattle'),

    mode1P: document.getElementById('mode1P'),
    modeTour: document.getElementById('modeTour'),
    mode2P: document.getElementById('mode2P'),
    lblMode1P: document.getElementById('lblMode1P'),
    lblModeTour: document.getElementById('lblModeTour'),
    lblMode2P: document.getElementById('lblMode2P'),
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
    lblSkin: document.getElementById('lblSkin'),
    skinGrid: document.getElementById('skinGrid'),
    arenaRow: document.getElementById('arenaRow'),
    lblArena: document.getElementById('lblArena'),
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
    comboBadge: document.getElementById('comboBadge'),
    comboNum: document.getElementById('comboNum'),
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
    btnNextTour: document.getElementById('btnNextTour'),
    btnRematch: document.getElementById('btnRematch'),
    btnChangeHero: document.getElementById('btnChangeHero'),
    btnResultHome: document.getElementById('btnResultHome'),

    modalTour: document.getElementById('modalTour'),
    tourTitle: document.getElementById('tourTitle'),
    tourLadder: document.getElementById('tourLadder'),
    btnTourFight: document.getElementById('btnTourFight'),

    modalParentGate: document.getElementById('modalParentGate'),
    gateQuestion: document.getElementById('gateQuestion'),
    gateOptions: document.getElementById('gateOptions'),

    modalSettings: document.getElementById('modalSettings'),
    masterVolSlider: document.getElementById('masterVolSlider'),
    btnResetProgress: document.getElementById('btnResetProgress'),

    modalOnline: document.getElementById('modalOnline'),
    onlineChoices: document.getElementById('onlineChoices'),
    onlineWaiting: document.getElementById('onlineWaiting'),
    onlineError: document.getElementById('onlineError'),
    btnHostRoom: document.getElementById('btnHostRoom'),
    btnJoinRoom: document.getElementById('btnJoinRoom'),
    inputRoomCode: document.getElementById('inputRoomCode'),
    roomCodeDisplay: document.getElementById('roomCodeDisplay'),
    btnCopyRoom: document.getElementById('btnCopyRoom'),
    onlineStatus: document.getElementById('onlineStatus'),
    btnCancelRoom: document.getElementById('btnCancelRoom'),
    btnLocal2P: document.getElementById('btnLocal2P'),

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
    onMatchEnd: handleMatchEnd,
    onNetEvent: (ev) => {
      if (state.netRole === 'host' && NET && NET.isOnline()) {
        NET.send({ type: 'ev', ...ev });
      }
    }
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
        if (state.netRole === 'host') {
          state.p1Id = f.id;
          state.pickingSlot = 'p1';
          NET?.send({ type: 'pick', role: 'host', id: f.id, skin: state.p1Skin, stageId: state.stageId });
        } else if (state.netRole === 'guest') {
          state.p2Id = f.id;
          state.pickingSlot = 'p2';
          NET?.send({ type: 'pick', role: 'guest', id: f.id, skin: state.p1Skin });
        } else if (state.mode === 'tour') {
          state.p1Id = f.id;
          state.pickingSlot = 'p1';
        } else if (state.pickingSlot === 'p1') {
          state.p1Id = f.id;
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
      const stageLabel = (state.lang === 'en' && s.nameEn) ? s.nameEn : s.name;
      btn.style.backgroundImage = s.bgImage
        ? `url('${s.bgImage}'), linear-gradient(180deg, ${s.skyTop}, ${s.groundTop})`
        : `linear-gradient(180deg, ${s.skyTop}, ${s.skyBottom} 68%, ${s.groundTop})`;
      btn.innerHTML = `<span class="stage-chip-label">${stageLabel}</span>`;
      btn.addEventListener('click', () => {
        if (state.netRole === 'guest') return;
        SOUND.play('click');
        state.stageId = s.id;
        if (state.netRole === 'host') {
          NET?.send({ type: 'pick', role: 'host', id: state.p1Id, skin: state.p1Skin, stageId: state.stageId });
        }
        renderSelectUI();
      });
      el.stageGrid.appendChild(btn);
    });

    renderSkinGrid();
  }

  function renderSkinGrid() {
    el.skinGrid.innerHTML = '';
    DATA.SKINS.forEach((sk) => {
      const unlocked = state.save.stars >= sk.cost;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `skin-chip ${state.p1Skin === sk.id ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
      const lbl = state.lang === 'en' ? sk.labelEn : sk.labelId;
      btn.textContent = unlocked ? lbl : `🔒 ${lbl} (${sk.cost}⭐)`;
      btn.addEventListener('click', () => {
        if (!unlocked) {
          SOUND.play('click');
          return;
        }
        SOUND.play('select');
        state.p1Skin = sk.id;
        state.save.skin = sk.id;
        writeSave(state.save);
        if (state.netRole === 'host') {
          NET?.send({ type: 'pick', role: 'host', id: state.p1Id, skin: state.p1Skin, stageId: state.stageId });
        } else if (state.netRole === 'guest') {
          state.p2Skin = sk.id;
          NET?.send({ type: 'pick', role: 'guest', id: state.p2Id, skin: state.p2Skin });
        }
        renderSkinGrid();
      });
      el.skinGrid.appendChild(btn);
    });
  }

  function applyLanguage() {
    el.btnLang.textContent = state.lang.toUpperCase();
    document.querySelector('.logo-tagline').textContent = t('tagline');
    el.lblMode1P.textContent = t('mode1p');
    el.lblModeTour.textContent = t('modeTour');
    el.lblMode2P.textContent = t('mode2p');
    el.btnPlay.querySelector('.btn-label').textContent = `▶ ${t('play')}`;
    el.btnControlsInfo.textContent = `🎮 ${t('howToPlay')}`;
    el.btnInstallApp.textContent = `📲 ${t('installApp')}`;
    document.querySelector('.select-title').textContent = t('pickHero');
    el.lblSkin.textContent = t('skin');
    el.lblArena.textContent = t('arena');
    el.btnStartBattle.querySelector('.btn-label').textContent = `⚡ ${t('fightBtn')}`;
    el.btnRematch.querySelector('.btn-label').textContent = `🔄 ${t('rematch')}`;
    el.btnNextTour.querySelector('.btn-label').textContent = `🏆 ${t('nextMatch')}`;
    el.btnChangeHero.querySelector('.btn-label').textContent = `🎭 ${t('changeHero')}`;
    el.btnResultHome.querySelector('.btn-label').textContent = `🏠 ${t('menu')}`;
    document.querySelectorAll('.diff-btn').forEach((b) => {
      if (b.dataset.diff === 'santai') b.textContent = `⭐ ${t('diffSantai')}`;
      if (b.dataset.diff === 'ceria') b.textContent = `⭐⭐ ${t('diffCeria')}`;
      if (b.dataset.diff === 'jagoan') b.textContent = `⭐⭐⭐ ${t('diffJagoan')}`;
    });
    buildFighterAndStageGrids();
    renderSelectUI();
  }

  function renderSelectUI() {
    const p1 = DATA.FIGHTERS.find((f) => f.id === state.p1Id) || DATA.FIGHTERS[0];
    const p2 = DATA.FIGHTERS.find((f) => f.id === state.p2Id) || DATA.FIGHTERS[1];

    el.selectModeBadge.textContent = state.netRole
      ? `🌐 ${state.netRole.toUpperCase()} (${NET?.roomCode || ''})`
      : (state.mode === 'tour'
        ? `🏆 ${t('modeTour').toUpperCase()}`
        : (state.isTwoPlayer ? '2P BERDUA' : '1P vs CPU'));
    el.badgeP2.textContent = state.isTwoPlayer ? 'P2' : 'CPU';

    el.btnStartBattle.disabled = state.netRole === 'guest';
    el.btnStartBattle.querySelector('.btn-label').textContent = state.netRole === 'guest'
      ? '⏳ Menunggu Host...'
      : `⚡ ${t('fightBtn')}`;

    el.nameP1.textContent = p1.name;
    el.skillP1.textContent = `★ ${p1.skillName}`;
    el.nameP2.textContent = p2.name;
    el.skillP2.textContent = `★ ${p2.skillName}`;

    el.arenaRow.style.display = state.mode === 'tour' ? 'none' : 'flex';
    el.slotP2.style.display = state.mode === 'tour' ? 'none' : 'flex';
    document.querySelector('.vs-emblem').style.display = state.mode === 'tour' ? 'none' : 'grid';

    el.slotP1.classList.toggle('active-slot', state.pickingSlot === 'p1');
    el.slotP2.classList.toggle('active-slot', state.pickingSlot === 'p2');
    el.slotHint.textContent = state.mode === 'tour'
      ? t('pickHintTour')
      : (state.pickingSlot === 'p1'
        ? t('pickHintP1')
        : `${t('pickHintP2')} (${state.isTwoPlayer ? 'P2' : 'CPU'})`);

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

  function prepareTournament() {
    const others = DATA.FIGHTERS.filter((f) => f.id !== state.p1Id);
    // Shuffle the 3 other heroes + Final Boss Bima/Kai Golden Champion!
    const pool = others.sort(() => Math.random() - 0.5);
    const bossId = state.p1Id === 'bima' ? 'kai' : 'bima';
    state.tourOpponents = [pool[0].id, pool[1].id, pool[2].id, bossId];
    state.tourIndex = 0;
  }

  function openTournamentLadder() {
    el.tourTitle.textContent = `🏆 ${t('modeTour').toUpperCase()}`;
    el.tourLadder.innerHTML = '';
    DATA.TOURNAMENT.forEach((step, idx) => {
      const opp = DATA.FIGHTERS.find((f) => f.id === state.tourOpponents[idx]) || DATA.FIGHTERS[idx % 4];
      const div = document.createElement('div');
      const cls = idx < state.tourIndex ? 'done' : idx === state.tourIndex ? 'current' : '';
      div.className = `tour-step ${cls} ${step.isBoss ? 'boss' : ''}`;
      const label = state.lang === 'en' ? step.titleEn : step.titleId;
      const mark = idx < state.tourIndex ? '✅ ' : (step.isBoss ? '👑 ' : '');
      div.innerHTML = `
        <img class="tour-step-img" src="${opp.portrait}" alt="${opp.name}" />
        <div class="tour-step-lbl">${mark}${label}</div>
        <div class="tour-step-name">${step.isBoss ? 'BOSS ' : ''}${opp.name}</div>
      `;
      el.tourLadder.appendChild(div);
    });
    openModal(el.modalTour);
  }

  function startBattle() {
    closeAllModals();
    const isTour = state.mode === 'tour';
    const tStep = isTour ? DATA.TOURNAMENT[state.tourIndex] : null;
    const p2Id = isTour ? (state.tourOpponents[state.tourIndex] || 'bima') : state.p2Id;
    const stageId = isTour ? tStep.stage : state.stageId;
    const diffId = isTour ? tStep.diff : state.diffId;
    const p2Skin = state.netRole ? state.p2Skin : (isTour ? tStep.skin : 'classic');
    const p2Hp = isTour ? tStep.hp : engine.maxFighterHp;
    const p2Scale = isTour ? tStep.scale : engine.fighterScale;
    const isBoss = isTour ? tStep.isBoss : false;

    const p1 = DATA.FIGHTERS.find((f) => f.id === state.p1Id) || DATA.FIGHTERS[0];
    const p2 = DATA.FIGHTERS.find((f) => f.id === p2Id) || DATA.FIGHTERS[1];
    const localHero = state.netRole === 'guest' ? p2 : p1;

    applyPortraitWithFallback(el.hudAvatarP1, p1);
    applyPortraitWithFallback(el.hudAvatarP2, p2);
    el.hudNameP1.textContent = p1.name;
    el.hudNameP2.textContent = isBoss ? `👑 BOSS ${p2.name}` : p2.name;
    el.hudTagP2.textContent = isBoss ? 'BOSS' : (state.isTwoPlayer ? 'P2' : 'CPU');
    el.touchS1Icon.textContent = localHero.skills.s1.icon;
    el.touchS2Icon.textContent = localHero.skills.s2.icon;
    el.touchS3Icon.textContent = localHero.skills.s3.icon;

    el.hudHpFillP1.style.width = '100%';
    el.hudHpFillP2.style.width = '100%';
    el.hudHpTrailP1.style.width = '100%';
    el.hudHpTrailP2.style.width = '100%';
    el.hudHpTextP1.textContent = engine.maxFighterHp;
    el.hudHpTextP2.textContent = p2Hp;
    el.hudHpFillP1.classList.remove('low-hp');
    el.hudHpFillP2.classList.remove('low-hp');
    el.comboBadge.classList.remove('show');
    updateRoundPips(0, 0);

    setScreen('battle');
    if (state.netRole === 'host') {
      NET?.send({
        type: 'start',
        p1Id: state.p1Id,
        p2Id,
        stageId,
        p1Skin: state.p1Skin,
        p2Skin: state.p2Skin
      });
    }
    engine.startMatch({
      p1Id: state.p1Id,
      p2Id,
      stageId,
      isTwoPlayer: state.isTwoPlayer,
      diffId,
      p1Skin: state.p1Skin,
      p2Skin,
      p2Hp,
      p2Scale,
      isBoss,
      lang: state.lang,
      isNetGuest: state.netRole === 'guest'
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

    // Mobile Legends radial conic-gradient cooldown & charge rings (shows P2's own skills on Guest phone!)
    const isGuest = state.netRole === 'guest';
    const localSuper = isGuest ? (snap.p2Super || 0) : (snap.p1Super || 0);
    const c1 = isGuest ? (snap.p2S1Cd || 0) : (snap.p1S1Cd || 0);
    const c2 = isGuest ? (snap.p2S2Cd || 0) : (snap.p1S2Cd || 0);
    const m1 = isGuest ? (snap.p2S1Max || 2.2) : (snap.p1S1Max || 2.2);
    const m2 = isGuest ? (snap.p2S2Max || 4.0) : (snap.p1S2Max || 4.0);
    el.touchSuperBtn.classList.toggle('ready', localSuper >= 100);
    const deg1 = Math.round(Math.max(0, Math.min(1, 1 - c1 / m1)) * 360);
    const deg2 = Math.round(Math.max(0, Math.min(1, 1 - c2 / m2)) * 360);
    const deg3 = Math.round(Math.max(0, Math.min(1, localSuper / 100)) * 360);

    el.touchS1Ring.style.background = `conic-gradient(#38bdf8 ${deg1}deg, rgba(15, 23, 42, 0.62) 0deg)`;
    el.touchS2Ring.style.background = `conic-gradient(#f472b6 ${deg2}deg, rgba(15, 23, 42, 0.62) 0deg)`;
    el.touchS3Ring.style.background = `conic-gradient(#facc15 ${deg3}deg, rgba(15, 23, 42, 0.62) 0deg)`;

    el.touchS1Btn.classList.toggle('cooling', c1 > 0);
    el.touchS2Btn.classList.toggle('cooling', c2 > 0);
    el.touchS1Cd.classList.toggle('show', c1 > 0);
    el.touchS2Cd.classList.toggle('show', c2 > 0);
    if (c1 > 0) el.touchS1Cd.textContent = c1.toFixed(1);
    if (c2 > 0) el.touchS2Cd.textContent = c2.toFixed(1);

    // Live hit combo badge (shows on 2+ hits!)
    const combo = snap.p1Combo || 0;
    if (combo >= 2) {
      el.comboNum.textContent = combo;
      el.comboBadge.classList.add('show');
    } else {
      el.comboBadge.classList.remove('show');
    }
  }

  function unlockSticker(id, newlyUnlocked) {
    if (!state.save.stickers.includes(id)) {
      state.save.stickers.push(id);
      const st = DATA.STICKERS.find((x) => x.id === id);
      if (st) newlyUnlocked.push(st);
    }
  }

  function handleMatchEnd(payload) {
    if (state.netRole === 'host' && NET && NET.isOnline()) {
      NET.send({ type: 'matchEnd', payload });
    }
    const { winnerIndex, p1, p2, isTwoPlayer, isBossMatch, maxComboP1, usedSuperP1, usedSuperP2 } = payload;
    const newlyUnlocked = [];
    let earnedStars = 1;
    let showNextTour = false;
    el.comboBadge.classList.remove('show');

    if (winnerIndex === 0) {
      state.winnerId = p1.id;
      state.winnerSkin = state.p1Skin;
      earnedStars = isBossMatch ? 6 : 3;
      state.save.wins += 1;
      el.resultCrown.textContent = isBossMatch ? '🏆' : '👑';
      el.resultTitle.textContent = isBossMatch ? t('winTour') : t('winBig');
      el.resultSubtitle.textContent = isTwoPlayer ? `P1 (${p1.name}) WIN!` : `${p1.name} JUARA!`;
      SOUND.play('win');
      unlockSticker('first_win', newlyUnlocked);
      unlockSticker(`${p1.id}_fan`, newlyUnlocked);

      if (state.mode === 'tour') {
        if (state.tourIndex < DATA.TOURNAMENT.length - 1) {
          state.tourIndex += 1;
          showNextTour = true;
        } else {
          unlockSticker('boss_slayer', newlyUnlocked);
          unlockSticker('tour_cup', newlyUnlocked);
        }
      }
    } else if (winnerIndex === 1) {
      state.winnerId = p2.id;
      state.winnerSkin = state.p2Skin || 'classic';
      if (isTwoPlayer) {
        earnedStars = 3;
        state.save.wins += 1;
        el.resultCrown.textContent = '👑';
        el.resultTitle.textContent = t('winP2');
        el.resultSubtitle.textContent = `P2 (${p2.name}) WIN!`;
        SOUND.play('win');
        unlockSticker('first_win', newlyUnlocked);
        unlockSticker(`${p2.id}_fan`, newlyUnlocked);
      } else {
        earnedStars = 1;
        el.resultCrown.textContent = '💪';
        el.resultTitle.textContent = t('lose');
        el.resultSubtitle.textContent = `${p2.name} — ${state.lang === 'en' ? 'Try again!' : 'Ayo coba lagi!'}`;
        SOUND.play('encourage');
      }
    } else {
      state.winnerId = p1.id;
      state.winnerSkin = state.p1Skin;
      earnedStars = 2;
      el.resultCrown.textContent = '🎉';
      el.resultTitle.textContent = t('draw');
      el.resultSubtitle.textContent = `${p1.name} = ${p2.name}`;
      SOUND.play('win');
    }

    if (usedSuperP1 || (isTwoPlayer && usedSuperP2)) unlockSticker('super_hero', newlyUnlocked);
    if (isTwoPlayer) unlockSticker('two_player', newlyUnlocked);
    if ((maxComboP1 || 0) >= 4) unlockSticker('combo_master', newlyUnlocked);

    state.save.stars += earnedStars;
    if (state.save.stars >= 10) unlockSticker('skin_gold', newlyUnlocked);
    if (state.save.stars >= 15) unlockSticker('champion', newlyUnlocked);
    writeSave(state.save);
    updateSoundUI();
    renderSkinGrid();

    el.btnNextTour.classList.toggle('hidden', !showNextTour);
    el.btnRematch.classList.toggle('hidden', showNextTour);

    el.resultStars.innerHTML = `${'⭐'.repeat(Math.min(5, earnedStars))} <span>+${earnedStars} ${t('stars')}!</span>`;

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
    [el.modalResult, el.modalPause, el.modalAlbum, el.modalControls, el.modalTour, el.modalParentGate, el.modalSettings, el.modalOnline].forEach(closeModal);
  }

  function resetOnlineUI() {
    el.onlineChoices.classList.remove('hidden');
    el.onlineWaiting.classList.add('hidden');
    el.onlineError.classList.add('hidden');
    el.onlineError.textContent = '';
  }

  function showOnlineError(msg) {
    el.onlineError.textContent = msg;
    el.onlineError.classList.remove('hidden');
  }

  function leaveOnlineIfAny() {
    if (state.netRole) {
      NET?.disconnect();
      state.netRole = null;
      el.btnStartBattle.disabled = false;
    }
  }

  if (NET) {
    NET.on('status', ({ text }) => {
      el.onlineChoices.classList.add('hidden');
      el.onlineWaiting.classList.remove('hidden');
      el.onlineError.classList.add('hidden');
      el.onlineStatus.textContent = text;
    });
    NET.on('hosting', ({ code }) => {
      el.roomCodeDisplay.textContent = code;
      el.onlineStatus.textContent = state.lang === 'en' ? 'Waiting for friend...' : 'Menunggu lawan masuk...';
    });
    NET.on('error', ({ message }) => {
      showOnlineError(message);
      el.onlineChoices.classList.remove('hidden');
      el.onlineWaiting.classList.add('hidden');
    });
    NET.on('connected', ({ role }) => {
      SOUND.play('powerup');
      state.netRole = role;
      state.mode = '2p';
      state.isTwoPlayer = true;
      state.pickingSlot = role === 'guest' ? 'p2' : 'p1';
      closeAllModals();
      // Sync initial hero picks!
      if (role === 'host') {
        NET.send({ type: 'pick', role: 'host', id: state.p1Id, skin: state.p1Skin, stageId: state.stageId });
      } else {
        NET.send({ type: 'pick', role: 'guest', id: state.p2Id, skin: state.p2Skin });
      }
      setScreen('select');
    });
    NET.on('disconnected', () => {
      const wasPlaying = state.netRole !== null;
      leaveOnlineIfAny();
      if (wasPlaying) {
        closeAllModals();
        setScreen('title');
        showCallout(state.lang === 'en' ? 'DISCONNECTED' : 'TERPUTUS');
      }
    });
    NET.on('data', (msg) => {
      if (!msg || !msg.type) return;
      if (msg.type === 'pick') {
        if (msg.role === 'host') {
          state.p1Id = msg.id;
          state.p1Skin = msg.skin || 'classic';
          if (msg.stageId) state.stageId = msg.stageId;
        } else {
          state.p2Id = msg.id;
          state.p2Skin = msg.skin || 'classic';
        }
        renderSelectUI();
      } else if (msg.type === 'start' && state.netRole === 'guest') {
        state.p1Id = msg.p1Id;
        state.p2Id = msg.p2Id;
        state.stageId = msg.stageId;
        state.p1Skin = msg.p1Skin || 'classic';
        state.p2Skin = msg.p2Skin || 'classic';
        startBattle();
      } else if (msg.type === 'input' && state.netRole === 'host') {
        Object.assign(engine.p2Input, msg.inp);
      } else if (msg.type === 'snap' && state.netRole === 'guest') {
        engine.applyNetSnapshot(msg.snap);
      } else if (msg.type === 'ev' && state.netRole === 'guest') {
        if (msg.ev === 'sfx') SOUND.play(msg.name);
        else if (msg.ev === 'callout') showCallout(msg.text);
        else if (msg.ev === 'koFlash') triggerKoFlash();
        else if (msg.ev === 'popup') engine.spawnPopup(msg.x, msg.y, msg.text, msg.color, msg.size);
      } else if (msg.type === 'matchEnd' && state.netRole === 'guest') {
        handleMatchEnd(msg.payload);
      }
    });
  }

  el.btnHostRoom.addEventListener('click', () => {
    SOUND.play('click');
    NET?.hostRoom();
  });

  el.btnJoinRoom.addEventListener('click', () => {
    SOUND.play('click');
    NET?.joinRoom(el.inputRoomCode.value);
  });

  el.btnCopyRoom.addEventListener('click', () => {
    SOUND.play('click');
    const code = el.roomCodeDisplay.textContent;
    if (navigator.clipboard && code && code !== '----') {
      navigator.clipboard.writeText(code).catch(() => {});
      el.btnCopyRoom.textContent = '✅ Tersalin!';
      setTimeout(() => { el.btnCopyRoom.textContent = '📋 Salin Kode'; }, 1400);
    }
  });

  el.btnCancelRoom.addEventListener('click', () => {
    SOUND.play('click');
    leaveOnlineIfAny();
    resetOnlineUI();
  });

  el.btnLocal2P.addEventListener('click', () => {
    SOUND.play('select');
    leaveOnlineIfAny();
    closeAllModals();
    state.pickingSlot = 'p1';
    setScreen('select');
  });

  function openParentGate() {
    const a = 3 + Math.floor(Math.random() * 5);
    const b = 2 + Math.floor(Math.random() * 4);
    const ans = a + b;
    el.gateQuestion.textContent = state.lang === 'en' ? `What is ${a} + ${b} = ?` : `Berapa ${a} + ${b} = ?`;
    el.gateOptions.innerHTML = '';
    const opts = [ans, ans + 2, Math.max(1, ans - 1)].sort(() => Math.random() - 0.5);
    opts.forEach((n) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-candy btn-blue btn-sm';
      btn.innerHTML = `<span class="btn-gloss"></span><span class="btn-label">${n}</span>`;
      btn.addEventListener('click', () => {
        if (n === ans) {
          SOUND.play('select');
          closeModal(el.modalParentGate);
          openModal(el.modalSettings);
        } else {
          SOUND.play('click');
          closeModal(el.modalParentGate);
        }
      });
      el.gateOptions.appendChild(btn);
    });
    openModal(el.modalParentGate);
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

  el.btnLang.addEventListener('click', () => {
    SOUND.play('click');
    state.lang = state.lang === 'id' ? 'en' : 'id';
    state.save.lang = state.lang;
    writeSave(state.save);
    applyLanguage();
  });

  el.btnSettings.addEventListener('click', () => {
    SOUND.play('click');
    openParentGate();
  });

  el.masterVolSlider.addEventListener('input', () => {
    SOUND.unlock();
    SOUND.setMasterVolume(Number(el.masterVolSlider.value) / 100);
  });

  el.btnResetProgress.addEventListener('click', () => {
    SOUND.play('click');
    state.save = { stars: 0, wins: 0, stickers: [], lang: state.lang, skin: 'classic' };
    state.p1Skin = 'classic';
    writeSave(state.save);
    updateSoundUI();
    renderSkinGrid();
    closeModal(el.modalSettings);
  });

  el.btnNextTour.addEventListener('click', () => {
    SOUND.play('click');
    closeAllModals();
    openTournamentLadder();
  });

  el.btnTourFight.addEventListener('click', () => {
    SOUND.play('fight');
    startBattle();
  });

  // Title mode & difficulty
  [el.mode1P, el.modeTour, el.mode2P].forEach((btn) => {
    btn.addEventListener('click', () => {
      SOUND.play('click');
      state.mode = btn.dataset.mode;
      state.isTwoPlayer = state.mode === '2p';
      el.mode1P.classList.toggle('active', state.mode === '1p');
      el.modeTour.classList.toggle('active', state.mode === 'tour');
      el.mode2P.classList.toggle('active', state.mode === '2p');
      el.difficultyBar.classList.toggle('is-hidden', state.mode !== '1p');

      // Immediately open Buat / Gabung Room popup when tapping "Berdua"!
      if (state.mode === '2p' && !state.netRole) {
        resetOnlineUI();
        openModal(el.modalOnline);
      }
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
    if (state.mode === '2p' && !state.netRole) {
      resetOnlineUI();
      openModal(el.modalOnline);
      return;
    }
    state.pickingSlot = 'p1';
    setScreen('select');
  });

  el.btnSelectBack.addEventListener('click', () => {
    SOUND.play('click');
    leaveOnlineIfAny();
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
    if (state.mode === 'tour') {
      SOUND.play('select');
      prepareTournament();
      openTournamentLadder();
    } else {
      SOUND.play('fight');
      startBattle();
    }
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
    if (state.netRole === 'guest') return;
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
    leaveOnlineIfAny();
    setScreen('title');
  });

  el.btnRematch.addEventListener('click', () => {
    if (state.netRole === 'guest') {
      SOUND.play('click');
      return;
    }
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
    leaveOnlineIfAny();
    setScreen('title');
  });

  // ==================== KEYBOARD INPUT ====================
  const pressedKeys = new Set();

  function sendGuestInputIfNeeded() {
    if (state.netRole !== 'guest' || !NET || !NET.isOnline()) return;
    const inp = {
      left: pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') || touchState.left,
      right: pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') || touchState.right,
      jump: pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') || touchState.jump,
      attack: pressedKeys.has('Space') || pressedKeys.has('KeyF') || pressedKeys.has('KeyJ') || pressedKeys.has('Enter') || touchState.attack,
      skill1: pressedKeys.has('KeyU') || pressedKeys.has('Digit1') || touchState.skill1,
      skill2: pressedKeys.has('KeyI') || pressedKeys.has('Digit2') || touchState.skill2,
      super: pressedKeys.has('KeyO') || pressedKeys.has('KeyE') || pressedKeys.has('KeyK') || pressedKeys.has('Digit3') || touchState.super
    };
    NET.send({ type: 'input', inp });
  }

  function syncKeyboardToEngine() {
    if (state.netRole === 'guest') {
      sendGuestInputIfNeeded();
      return;
    }
    const p1 = engine.p1Input;
    const p2 = engine.p2Input;

    // Online Host controls ONLY P1 (touch OR keyboard) while remote Guest drives P2!
    if (state.netRole === 'host') {
      p1.left = pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') || touchState.left;
      p1.right = pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') || touchState.right;
      p1.jump = pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') || touchState.jump;
      p1.attack = pressedKeys.has('Space') || pressedKeys.has('KeyF') || pressedKeys.has('KeyJ') || pressedKeys.has('Enter') || touchState.attack;
      p1.skill1 = pressedKeys.has('KeyU') || pressedKeys.has('Digit1') || touchState.skill1;
      p1.skill2 = pressedKeys.has('KeyI') || pressedKeys.has('Digit2') || touchState.skill2;
      p1.super = pressedKeys.has('KeyO') || pressedKeys.has('KeyE') || pressedKeys.has('KeyK') || pressedKeys.has('Digit3') || touchState.super;
      return;
    }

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
  applyLanguage();
  updateSoundUI();

  let lastTs = performance.now();
  let netSnapAccum = 0;
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    engine.update(dt);
    engine.render();

    // Host broadcasts compact live state snapshot (~25 Hz) to Guest!
    if (state.netRole === 'host' && state.screen === 'battle' && NET && NET.isOnline()) {
      netSnapAccum += dt;
      if (netSnapAccum >= 0.04) {
        netSnapAccum = 0;
        NET.send({ type: 'snap', snap: engine.getNetSnapshot() });
      }
    }

    if (state.screen === 'select') {
      R.drawPreviewFighter(el.previewP1, state.p1Id, engine.time, 'happy', state.p1Skin);
      R.drawPreviewFighter(el.previewP2, state.p2Id, engine.time + 1.2, 'happy', state.netRole ? state.p2Skin : 'classic');
    }

    if (el.modalResult.classList.contains('open')) {
      R.drawPreviewFighter(el.resultCanvas, state.winnerId, engine.time, 'win', state.winnerSkin);
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
