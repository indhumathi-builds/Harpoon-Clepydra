/* Harpoon Clepsydra — Central configuration & tuning */
(function (root) {
  const HC = (root.HC = root.HC || {});

  HC.CONFIG = {
    STORAGE_KEY: 'harpoon_clepsydra_highscore_v1',

    // Layout proportions
    RAIL_Y_RATIO: 0.14,
    WATER_Y_RATIO: 0.21,
    RAIL_MARGIN: 64,

    // Carriage & Harpoon
    CARRIAGE_SPEED: 380,
    HARPOON_LAUNCH_SPEED: 920,
    HARPOON_BASE_REEL_SPEED: 620,
    HARPOON_BOOST_MULTIPLIER: 1.55,
    HARPOON_EMPTY_REEL_SPEED: 980,
    MIN_AIM_ANGLE: 0.16, // radians from horizontal
    MAX_AIM_ANGLE: Math.PI - 0.16,

    // Clepsydra Timer
    MAX_TIME: 45,
    BASE_DRAIN_RATE: 1.0,
    CYCLE_DRAIN_STEP: 0.16,
    FREEZE_DURATION: 4.0,
    BASE_TARGET_SCORE: 350,
    CYCLE_TARGET_STEP: 240,

    // Visual Palette
    COLORS: {
      brass: '#d4a657',
      brassBright: '#f2cf83',
      brassDark: '#6b4d20',
      aether: '#4be4e0',
      aetherBright: '#bffcfb',
      gold: '#ffd666',
      danger: '#e25858',
      dangerDark: '#5b1e23',
      obsidian: '#1a232b',
    },

    // Target archetypes
    TARGETS: {
      ampoule: {
        id: 'ampoule',
        label: 'Aether Ampoule',
        radius: 19,
        points: 60,
        timeBonus: 6.5,
        weight: 0.85,
        color: '#4be4e0',
        glow: 'rgba(75, 228, 224, 0.45)',
        speedMin: 18,
        speedMax: 44,
      },
      gearSmall: {
        id: 'gearSmall',
        label: 'Brass Gear',
        radius: 21,
        points: 95,
        timeBonus: 1.5,
        weight: 1.25,
        color: '#d4a657',
        glow: 'rgba(212, 166, 87, 0.35)',
        speedMin: 12,
        speedMax: 30,
      },
      gearLarge: {
        id: 'gearLarge',
        label: 'Relic Wheel',
        radius: 31,
        points: 185,
        timeBonus: 2.5,
        weight: 2.05,
        color: '#e6b85c',
        glow: 'rgba(242, 207, 131, 0.4)',
        speedMin: 8,
        speedMax: 20,
      },
      pendulum: {
        id: 'pendulum',
        label: 'Chronos Core',
        radius: 17,
        points: 220,
        timeBonus: 9.0,
        weight: 0.9,
        freeze: true,
        color: '#fff0a6',
        glow: 'rgba(255, 232, 130, 0.7)',
        speedMin: 75,
        speedMax: 125,
      },
      mine: {
        id: 'mine',
        label: 'Depth Mine',
        radius: 22,
        points: 0,
        timeBonus: -7.0,
        weight: 0.6,
        hazard: true,
        color: '#e25858',
        glow: 'rgba(226, 88, 88, 0.45)',
        speedMin: 20,
        speedMax: 48,
      },
    },
  };
})(window);
