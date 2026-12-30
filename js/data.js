// Game configuration: fighters, arenas, difficulties, and collectible stickers.
window.ELUSHAN_DATA = {
  FIGHTERS: [
    {
      id: 'rexo',
      name: 'REX-O',
      role: 'Dino Pemberani',
      skillName: 'Meteor Pelangi',
      portrait: 'assets/char-rexo.jpg',
      colors: {
        body: '#22C55E',
        bodyLight: '#6EE7B7',
        bodyDark: '#15803D',
        belly: '#FEF3C7',
        accent: '#FFD166',
        gear: '#EF4444',
        gearDark: '#991B1B',
        outline: '#16302B',
        glow: '#4ADE80',
        slash: ['#FDE047', '#4ADE80', '#FFFFFF'],
        cardBg: 'linear-gradient(135deg, #4ade80, #facc15)'
      },
      stats: {
        speed: 365,
        jump: 700,
        damage: 11,
        range: 118,
        superDmg: 26,
        cooldown: 0.36
      },
      comicWords: ['ROAR!', 'BONK!', 'CHOMP!', 'BAM!'],
      superWord: 'METEOR!'
    },
    {
      id: 'volt9',
      name: 'VOLT-9',
      role: 'Robot Ceria',
      skillName: 'Lompatan Petir',
      portrait: 'assets/char-volt9.jpg',
      colors: {
        body: '#38BDF8',
        bodyLight: '#E0F2FE',
        bodyDark: '#0284C7',
        belly: '#F8FAFC',
        accent: '#FACC15',
        gear: '#0F172A',
        gearDark: '#1E293B',
        outline: '#172554',
        glow: '#7DD3FC',
        slash: ['#7DD3FC', '#FDE047', '#FFFFFF'],
        cardBg: 'linear-gradient(135deg, #38bdf8, #818cf8)'
      },
      stats: {
        speed: 385,
        jump: 730,
        damage: 10,
        range: 122,
        superDmg: 25,
        cooldown: 0.34
      },
      comicWords: ['ZAP!', 'BZZT!', 'PING!', 'POW!'],
      superWord: 'PETIR!'
    },
    {
      id: 'kiko',
      name: 'KIKO',
      role: 'Kucing Ninja',
      skillName: 'Badai Bintang',
      portrait: 'assets/char-kiko.jpg',
      colors: {
        body: '#FF8A3D',
        bodyLight: '#FFD3A8',
        bodyDark: '#EA580C',
        belly: '#FFF7ED',
        accent: '#FDE047',
        gear: '#4338CA',
        gearDark: '#312E81',
        outline: '#2D1B36',
        glow: '#FDBA74',
        slash: ['#FFFFFF', '#A5B4FC', '#FDBA74'],
        cardBg: 'linear-gradient(135deg, #fb923c, #facc15)'
      },
      stats: {
        speed: 425,
        jump: 745,
        damage: 9.5,
        range: 112,
        superDmg: 24,
        cooldown: 0.30
      },
      comicWords: ['WUSH!', 'NYAA!', 'SWISH!', 'ZING!'],
      superWord: 'BINTANG!'
    },
    {
      id: 'pyro',
      name: 'PYRO',
      role: 'Naga Api Mini',
      skillName: 'Api Pelangi',
      portrait: 'assets/char-pyro.jpg',
      colors: {
        body: '#FF4D6D',
        bodyLight: '#FF9AB0',
        bodyDark: '#BE123C',
        belly: '#FDE68A',
        accent: '#FFB703',
        gear: '#F59E0B',
        gearDark: '#92400E',
        outline: '#3B1221',
        glow: '#FF758F',
        slash: ['#FEF08A', '#FB923C', '#FF4D6D'],
        cardBg: 'linear-gradient(135deg, #ff4d6d, #fbbf24)'
      },
      stats: {
        speed: 375,
        jump: 755,
        damage: 10.5,
        range: 120,
        superDmg: 27,
        cooldown: 0.35
      },
      comicWords: ['FWOOSH!', 'PUFF!', 'BOOM!', 'POP!'],
      superWord: 'API!'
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
      thinkInterval: 0.72,
      attackChance: 0.32,
      jumpChance: 0.14,
      superChance: 0.25,
      moveSpeedMult: 0.68,
      damageMult: 0.55
    },
    ceria: {
      id: 'ceria',
      label: 'Ceria',
      thinkInterval: 0.42,
      attackChance: 0.52,
      jumpChance: 0.25,
      superChance: 0.55,
      moveSpeedMult: 0.85,
      damageMult: 0.80
    },
    jagoan: {
      id: 'jagoan',
      label: 'Jagoan',
      thinkInterval: 0.22,
      attackChance: 0.74,
      jumpChance: 0.36,
      superChance: 0.82,
      moveSpeedMult: 1.0,
      damageMult: 1.0
    }
  },

  STICKERS: [
    { id: 'first_win', icon: '🌟', name: 'Bintang Pertama', desc: 'Menangkan 1 duel' },
    { id: 'super_hero', icon: '⚡', name: 'Jurus Hebat', desc: 'Pakai Jurus Super' },
    { id: 'rexo_fan', icon: '🦖', name: 'Sahabat Dino', desc: 'Menang pakai REX-O' },
    { id: 'volt9_fan', icon: '🤖', name: 'Pilot Robot', desc: 'Menang pakai VOLT-9' },
    { id: 'kiko_fan', icon: '🐱', name: 'Ninja Lincah', desc: 'Menang pakai KIKO' },
    { id: 'pyro_fan', icon: '🐉', name: 'Naga Ceria', desc: 'Menang pakai PYRO' },
    { id: 'two_player', icon: '🤝', name: 'Main Bareng', desc: 'Selesaikan mode 2P' },
    { id: 'champion', icon: '👑', name: 'Juara Arena', desc: 'Kumpulkan 15 Bintang' }
  ]
};
