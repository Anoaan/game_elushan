// Game configuration: human fighters with Tekken-style move kits, arenas, difficulties, and stickers.
window.ELUSHAN_DATA = {
  FIGHTERS: [
    {
      id: 'kai',
      name: 'KAI',
      role: 'Karate Api',
      skillName: 'Ombak Api',
      portrait: 'assets/char-kai.jpg',
      spriteIdle: 'assets/sprite-kai-idle.png',
      spriteAtk: 'assets/sprite-kai-atk.png',
      colors: {
        skin: '#FCD5B5',
        skinShade: '#E6B18A',
        hair: '#3B2314',
        hairLight: '#6B4226',
        top: '#FFFFFF',
        topShade: '#CBD5E1',
        pants: '#F1F5F9',
        pantsShade: '#94A3B8',
        belt: '#EF4444',
        gear: '#EF4444',
        gearDark: '#991B1B',
        accent: '#FACC15',
        shoes: '#1E293B',
        outline: '#1E223D',
        glow: '#FB923C',
        slash: ['#FEF08A', '#FB923C', '#EF4444'],
        cardBg: 'linear-gradient(135deg, #fb7185, #f59e0b)'
      },
      stats: {
        speed: 415,
        jump: 775,
        damage: 9,
        range: 162,
        skill1Dmg: 16,
        skill1Cd: 2.2,
        skill2Dmg: 21,
        skill2Cd: 4.0,
        superDmg: 36,
        cooldown: 0.25
      },
      skills: {
        s1: { label: 'S1', name: 'Dash Tinju', icon: '👊', kind: 'dash' },
        s2: { label: 'S2', name: 'Tendangan Naga', icon: '🔥', kind: 'upper' },
        s3: { label: 'S3', name: 'Ombak Api', icon: '☄️', kind: 'fire' }
      },
      comicWords: ['HIYAA!', 'BAP!', 'POW!', 'BAM!'],
      superWord: 'OMBAK API!'
    },
    {
      id: 'zed',
      name: 'ZED',
      role: 'Tinju Petir',
      skillName: 'Badai Petir',
      portrait: 'assets/char-zed.jpg',
      spriteIdle: 'assets/sprite-zed-idle.png',
      spriteAtk: 'assets/sprite-zed-atk.png',
      colors: {
        skin: '#F8D0B0',
        skinShade: '#DFAA84',
        hair: '#0EA5E9',
        hairLight: '#7DD3FC',
        top: '#1D4ED8',
        topShade: '#1E3A8A',
        pants: '#0F172A',
        pantsShade: '#334155',
        belt: '#FACC15',
        gear: '#38BDF8',
        gearDark: '#0369A1',
        accent: '#FDE047',
        shoes: '#0284C7',
        outline: '#141B38',
        glow: '#7DD3FC',
        slash: ['#FFFFFF', '#7DD3FC', '#FDE047'],
        cardBg: 'linear-gradient(135deg, #38bdf8, #4f46e5)'
      },
      stats: {
        speed: 435,
        jump: 790,
        damage: 8.5,
        range: 166,
        skill1Dmg: 15,
        skill1Cd: 2.0,
        skill2Dmg: 20,
        skill2Cd: 3.8,
        superDmg: 34,
        cooldown: 0.24
      },
      skills: {
        s1: { label: 'S1', name: 'Kilat Maju', icon: '⚡', kind: 'dash' },
        s2: { label: 'S2', name: 'Tinju Guntur', icon: '🌩️', kind: 'upper' },
        s3: { label: 'S3', name: 'Badai Petir', icon: '💥', kind: 'volt' }
      },
      comicWords: ['ZAP!', 'CRACK!', 'KOW!', 'WHAM!'],
      superWord: 'BADAI PETIR!'
    },
    {
      id: 'hana',
      name: 'HANA',
      role: 'Ninja Angin',
      skillName: 'Bintang Badai',
      portrait: 'assets/char-hana.jpg',
      spriteIdle: 'assets/sprite-hana-idle.png',
      spriteAtk: 'assets/sprite-hana-atk.png',
      colors: {
        skin: '#FDE2CC',
        skinShade: '#E8BC9A',
        hair: '#6D28D9',
        hairLight: '#A78BFA',
        top: '#4338CA',
        topShade: '#312E81',
        pants: '#1E1B4B',
        pantsShade: '#3730A3',
        belt: '#F472B6',
        gear: '#EC4899',
        gearDark: '#9D174D',
        accent: '#FDE047',
        shoes: '#EC4899',
        outline: '#1F163B',
        glow: '#F472B6',
        slash: ['#FFFFFF', '#F9A8D4', '#A5B4FC'],
        cardBg: 'linear-gradient(135deg, #f472b6, #7c3aed)'
      },
      stats: {
        speed: 465,
        jump: 820,
        damage: 8,
        range: 158,
        skill1Dmg: 14,
        skill1Cd: 1.9,
        skill2Dmg: 19,
        skill2Cd: 3.6,
        superDmg: 33,
        cooldown: 0.22
      },
      skills: {
        s1: { label: 'S1', name: 'Tendang Kilat', icon: '💨', kind: 'dash' },
        s2: { label: 'S2', name: 'Putar Sakura', icon: '🌸', kind: 'spin' },
        s3: { label: 'S3', name: 'Bintang Badai', icon: '⭐', kind: 'shuriken' }
      },
      comicWords: ['WUSH!', 'SLASH!', 'PING!', 'ZING!'],
      superWord: 'BINTANG!'
    },
    {
      id: 'bima',
      name: 'BIMA',
      role: 'Pendekar Emas',
      skillName: 'Meteor Emas',
      portrait: 'assets/char-bima.jpg',
      spriteIdle: 'assets/sprite-bima-idle.png',
      spriteAtk: 'assets/sprite-bima-atk.png',
      colors: {
        skin: '#F3C196',
        skinShade: '#D49A6E',
        hair: '#F59E0B',
        hairLight: '#FDE68A',
        top: '#DC2626',
        topShade: '#991B1B',
        pants: '#1E293B',
        pantsShade: '#334155',
        belt: '#FACC15',
        gear: '#FACC15',
        gearDark: '#B45309',
        accent: '#FEF08A',
        shoes: '#92400E',
        outline: '#271717',
        glow: '#FACC15',
        slash: ['#FFFFFF', '#FEF08A', '#F59E0B'],
        cardBg: 'linear-gradient(135deg, #facc15, #ef4444)'
      },
      stats: {
        speed: 398,
        jump: 765,
        damage: 10,
        range: 170,
        skill1Dmg: 18,
        skill1Cd: 2.4,
        skill2Dmg: 23,
        skill2Cd: 4.2,
        superDmg: 38,
        cooldown: 0.27
      },
      skills: {
        s1: { label: 'S1', name: 'Tabrak Bahu', icon: '🛡️', kind: 'dash' },
        s2: { label: 'S2', name: 'Hentak Bumi', icon: '🌋', kind: 'slam' },
        s3: { label: 'S3', name: 'Meteor Emas', icon: '🌟', kind: 'meteor' }
      },
      comicWords: ['DUG!', 'BOOM!', 'SMASH!', 'BRAK!'],
      superWord: 'METEOR!'
    }
  ],

  STAGES: [
    {
      id: 'dino',
      name: 'Lembah Dino',
      bgImage: 'assets/bg-dino.jpg',
      skyTop: '#56CCF2',
      skyBottom: '#FFF6C8',
      groundTop: '#8BE06A',
      groundBottom: '#4BA145',
      floorTrim: '#F5D06B',
      ambient: 'pollen',
      ambientColors: ['#FFF9C4', '#FFFFFF', '#A7F3D0']
    },
    {
      id: 'city',
      name: 'Kota Mainan',
      bgImage: 'assets/bg-city.jpg',
      skyTop: '#38BDF8',
      skyBottom: '#E0F7FF',
      groundTop: '#A5E3FF',
      groundBottom: '#5BA4E5',
      floorTrim: '#FFD166',
      ambient: 'sparkles',
      ambientColors: ['#FFFFFF', '#FDE047', '#F9A8D4', '#7DD3FC']
    },
    {
      id: 'dojo',
      name: 'Dojo Awan',
      bgImage: 'assets/bg-dojo.jpg',
      skyTop: '#FDA4AF',
      skyBottom: '#FEF3C7',
      groundTop: '#EAB36E',
      groundBottom: '#B5733A',
      floorTrim: '#FDE68A',
      ambient: 'sakura',
      ambientColors: ['#FBCFE8', '#F9A8D4', '#FFF1F2']
    }
  ],

  DIFFICULTIES: {
    santai: {
      id: 'santai',
      label: 'Santai',
      thinkInterval: 0.42,
      attackChance: 0.54,
      skillChance: 0.25,
      jumpChance: 0.22,
      superChance: 0.58,
      dodgeChance: 0.22,
      moveSpeedMult: 0.85,
      damageMult: 0.80
    },
    ceria: {
      id: 'ceria',
      label: 'Ceria',
      thinkInterval: 0.24,
      attackChance: 0.76,
      skillChance: 0.46,
      jumpChance: 0.32,
      superChance: 0.82,
      dodgeChance: 0.45,
      moveSpeedMult: 0.97,
      damageMult: 0.98
    },
    jagoan: {
      id: 'jagoan',
      label: 'Jagoan',
      thinkInterval: 0.14,
      attackChance: 0.92,
      skillChance: 0.68,
      jumpChance: 0.42,
      superChance: 0.94,
      dodgeChance: 0.70,
      moveSpeedMult: 1.08,
      damageMult: 1.15
    }
  },

  STICKERS: [
    { id: 'first_win', icon: '🌟', name: 'Bintang Pertama', desc: 'Menangkan 1 duel' },
    { id: 'super_hero', icon: '⚡', name: 'Jurus Hebat', desc: 'Pakai Skill 3 Ultimate' },
    { id: 'kai_fan', icon: '🔥', name: 'Jawara Karate', desc: 'Menang pakai KAI' },
    { id: 'zed_fan', icon: '⚡', name: 'Petinju Petir', desc: 'Menang pakai ZED' },
    { id: 'hana_fan', icon: '🌸', name: 'Ninja Angin', desc: 'Menang pakai HANA' },
    { id: 'bima_fan', icon: '🛡️', name: 'Pendekar Emas', desc: 'Menang pakai BIMA' },
    { id: 'two_player', icon: '🤝', name: 'Main Bareng', desc: 'Selesaikan mode 2P' },
    { id: 'champion', icon: '👑', name: 'Juara Arena', desc: 'Kumpulkan 15 Bintang' }
  ]
};
