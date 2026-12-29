/* Harpoon Clepsydra — Core game engine & state machine */
(function (root) {
  const HC = (root.HC = root.HC || {});
  const CFG = HC.CONFIG;
  const { clamp, rand, dist, loadHighScore, saveHighScore } = HC.Utils;

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.renderer = new HC.Renderer(this.ctx);
      this.sound = new HC.SoundEngine();

      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.railY = this.height * CFG.RAIL_Y_RATIO;
      this.waterY = this.height * CFG.WATER_Y_RATIO;

      this.mode = 'title'; // 'title' | 'playing' | 'paused' | 'gameover'
      this.elapsed = 0;
      this.lastFrame = 0;
      this.rafId = null;

      this.score = 0;
      this.highScore = loadHighScore(CFG.STORAGE_KEY);
      this.cycle = 1;
      this.unlockedLevel = clamp(loadHighScore('harpoon_clepsydra_unlocked_v1') || 1, 1, 4);
      this.lives = 3;
      this.targetScore = CFG.BASE_TARGET_SCORE;
      this.caughtCount = 0;
      this.combo = 0;
      this.comboTimer = 0;

      this.timeLeft = CFG.MAX_TIME;
      this.displayTimeRatio = 1;
      this.freezeTimer = 0;
      this.tickCooldown = 0;

      this.carriageX = this.width / 2;
      this.player = new HC.Character(this.carriageX, this.railY - 10);
      this.harpoon = new HC.Harpoon();
      this.mechanisms = [
        new HC.DockMechanism('winch', 0.18, 12.0),
        new HC.DockMechanism('siphon', 0.70, 10.0),
      ];
      this.gates = [
        new HC.Gate('AQUEDUCT GATE', 0.86, 'siphon', 0.75, 0.16),
      ];
      this.polarityBlocks = [
        new HC.PolarityBlock('+', 0.34),
        new HC.PolarityBlock('-', 0.52),
      ];
      this.bridgeActive = false;
      this.bridgeProgress = 0;
      this.bridgeRewarded = false;
      this.winchBoostTimer = 0;
      this.cables = [];
      this.cableSpawnTimer = 6.0;

      this.targets = [];
      this.particles = [];
      this.floatingTexts = [];
      this.bubbles = [];

      this.shakeTime = 0;
      this.shakeIntensity = 0;

      this.keys = {};
      this.pointerX = this.width / 2;
      this.pointerY = this.height * 0.6;
      this.pointerDown = false;

      this._bindUI();
      this._bindEvents();
      this.resize();
      this._initBubbles();
      this._populateTargets(true);
      this.harpoon.syncTip(this.carriageX, this.railY);
      this._syncTitleHighScore();
      this._startLoop();
    }

    get timeRatio() {
      return clamp(this.timeLeft / CFG.MAX_TIME, 0, 1);
    }

    _bindUI() {
      this.ui = {
        hud: document.getElementById('hud'),
        score: document.getElementById('hud-score'),
        cycle: document.getElementById('hud-cycle'),
        lives: document.getElementById('hud-lives'),
        target: document.getElementById('hud-target'),
        missionFill: document.getElementById('hud-mission-fill'),
        timerSec: document.getElementById('hud-timer-sec'),
        vesselClock: document.getElementById('hud-vessel-clock'),
        vesselSiphon: document.getElementById('hud-vessel-siphon'),
        objectiveTracker: document.getElementById('objective-tracker'),
        objVessel: document.getElementById('obj-vessel'),
        objVesselText: document.getElementById('obj-vessel-text'),
        objGate: document.getElementById('obj-gate'),
        objGateText: document.getElementById('obj-gate-text'),
        objBridge: document.getElementById('obj-bridge'),
        objBridgeText: document.getElementById('obj-bridge-text'),
        beginnerHint: document.getElementById('beginner-hint'),
        beginnerHintText: document.getElementById('beginner-hint-text'),
        combo: document.getElementById('hud-combo'),
        timerFill: document.getElementById('hud-timer-fill'),
        btnMute: document.getElementById('btn-mute'),
        btnPause: document.getElementById('btn-pause'),
        overlayTitle: document.getElementById('overlay-title'),
        overlayPause: document.getElementById('overlay-pause'),
        overlayGameOver: document.getElementById('overlay-gameover'),
        overlayVictory: document.getElementById('overlay-victory'),
        victoryHeading: document.getElementById('victory-heading'),
        victorySubtitle: document.getElementById('victory-subtitle'),
        vicScore: document.getElementById('vic-score'),
        vicUnlocked: document.getElementById('vic-unlocked'),
        btnContinue: document.getElementById('btn-continue'),
        btnRetryVictory: document.getElementById('btn-retry-victory'),
        btnMenuVictory: document.getElementById('btn-menu-victory'),
        btnMenuGameOver: document.getElementById('btn-menu-gameover'),
        titleHighScore: document.getElementById('title-highscore'),
        cycleBanner: document.getElementById('cycle-banner'),
        cycleBannerText: document.getElementById('cycle-banner-text'),
        goScore: document.getElementById('go-score'),
        goBest: document.getElementById('go-best'),
        goCycle: document.getElementById('go-cycle'),
        goCaught: document.getElementById('go-caught'),
        btnStart: document.getElementById('btn-start'),
        btnInstructions: document.getElementById('btn-instructions'),
        btnCloseInstructions: document.getElementById('btn-close-instructions'),
        btnTitleSound: document.getElementById('btn-title-sound'),
        overlayInstructions: document.getElementById('overlay-instructions'),
        btnResume: document.getElementById('btn-resume'),
        btnRestartPause: document.getElementById('btn-restart-pause'),
        btnRestart: document.getElementById('btn-restart'),
        touchControls: document.getElementById('touch-controls'),
        touchLeft: document.getElementById('touch-left'),
        touchRight: document.getElementById('touch-right'),
        touchJump: document.getElementById('touch-jump'),
        touchInteract: document.getElementById('touch-interact'),
      };

      this.ui.btnStart.addEventListener('click', () => this.start());
      this.ui.btnRestart.addEventListener('click', () => this.retryCurrentLevel());
      this.ui.btnRestartPause.addEventListener('click', () => this.retryCurrentLevel());
      if (this.ui.btnContinue) {
        this.ui.btnContinue.addEventListener('click', () => this.continueNextLevel());
      }
      if (this.ui.btnRetryVictory) {
        this.ui.btnRetryVictory.addEventListener('click', () => this.retryCurrentLevel());
      }
      if (this.ui.btnMenuVictory) {
        this.ui.btnMenuVictory.addEventListener('click', () => this.goToMainMenu());
      }
      if (this.ui.btnMenuGameOver) {
        this.ui.btnMenuGameOver.addEventListener('click', () => this.goToMainMenu());
      }
      this.ui.btnResume.addEventListener('click', () => this.togglePause());
      this.ui.btnPause.addEventListener('click', () => this.togglePause());
      this.ui.btnMute.addEventListener('click', () => this.toggleMute());
      if (this.ui.btnTitleSound) {
        this.ui.btnTitleSound.addEventListener('click', () => this.toggleMute());
      }
      if (this.ui.btnInstructions) {
        this.ui.btnInstructions.addEventListener('click', () => {
          this.ui.overlayTitle.classList.add('hidden');
          this.ui.overlayInstructions.classList.remove('hidden');
        });
      }
      if (this.ui.btnCloseInstructions) {
        this.ui.btnCloseInstructions.addEventListener('click', () => {
          this.ui.overlayInstructions.classList.add('hidden');
          this.ui.overlayTitle.classList.remove('hidden');
        });
      }

      // Mobile touch carriage movement, jump, and interact buttons
      this._bindTouchHold(this.ui.touchLeft, 'touchLeft');
      this._bindTouchHold(this.ui.touchRight, 'touchRight');
      if (this.ui.touchJump) {
        this.ui.touchJump.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (this.mode === 'playing' && this.player.jump()) {
            this.sound.jump();
            this._spawnBurst(this.player.x, this.railY - 6, 'rgba(235, 245, 250, 0.85)', 5, 65);
          }
        });
        this.ui.touchJump.addEventListener('pointerup', () => this.player.cutJump());
        this.ui.touchJump.addEventListener('pointercancel', () => this.player.cutJump());
      }
      if (this.ui.touchInteract) {
        this.ui.touchInteract.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.sound.unlock();
          if (this.mode === 'playing') {
            this.interactMechanism();
          }
        });
      }
    }

    _bindTouchHold(el, keyName) {
      if (!el) return;
      const startHold = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.keys[keyName] = true;
        el.classList.add('active');
      };
      const endHold = (e) => {
        e.preventDefault();
        this.keys[keyName] = false;
        el.classList.remove('active');
      };
      el.addEventListener('pointerdown', startHold);
      el.addEventListener('pointerup', endHold);
      el.addEventListener('pointercancel', endHold);
      el.addEventListener('pointerleave', endHold);
    }

    _bindEvents() {
      const scheduleResize = () => {
        if (this._resizeRaf) cancelAnimationFrame(this._resizeRaf);
        this._resizeRaf = requestAnimationFrame(() => this.resize());
      };
      window.addEventListener('resize', scheduleResize);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', scheduleResize);
      }
      if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
        this._resizeObserver = new ResizeObserver(scheduleResize);
        this._resizeObserver.observe(this.canvas.parentElement);
      }

      window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        this.keys[key] = true;

        if (key === 'm') {
          this.toggleMute();
          return;
        }
        if ((key === 'p' || key === 'escape') && (this.mode === 'playing' || this.mode === 'paused')) {
          this.togglePause();
          return;
        }
        if (key === 'r' && (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'gameover')) {
          this.start();
          return;
        }
        if (key === ' ' && this.mode === 'playing') {
          e.preventDefault();
          this.sound.unlock();
          this.fireHarpoon();
        }
        if ((key === 'w' || key === 'arrowup') && this.mode === 'playing') {
          e.preventDefault();
          if (this.player.jump()) {
            this.sound.jump();
            this._spawnBurst(this.player.x, this.railY - 6, 'rgba(235, 245, 250, 0.85)', 5, 65);
          }
        }
        if (key === 'e' && this.mode === 'playing') {
          this.sound.unlock();
          this.interactMechanism();
        }
      });

      window.addEventListener('keyup', (e) => {
        const key = e.key.toLowerCase();
        this.keys[key] = false;
        if ((key === 'w' || key === 'arrowup') && this.mode === 'playing') {
          this.player.cutJump();
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.pointerX = e.clientX - rect.left;
        this.pointerY = e.clientY - rect.top;
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        this.sound.unlock();
        this.pointerDown = true;
        if (this.mode === 'playing') {
          const rect = this.canvas.getBoundingClientRect();
          this.pointerX = e.clientX - rect.left;
          this.pointerY = e.clientY - rect.top;
          this._updateAimAngle();
          this.fireHarpoon();
        }
      });

      window.addEventListener('pointerup', () => {
        this.pointerDown = false;
      });
    }

    resize() {
      const prevW = this.width || window.innerWidth;
      const prevH = this.height || window.innerHeight;
      const rect = this.canvas.parentElement
        ? this.canvas.parentElement.getBoundingClientRect()
        : { width: window.innerWidth, height: window.innerHeight };

      const newW = Math.max(240, Math.round(rect.width || window.innerWidth));
      const newH = Math.max(240, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.width = newW;
      this.height = newH;
      this.canvas.width = Math.round(newW * dpr);
      this.canvas.height = Math.round(newH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Keep rail and water cleanly proportioned on compact/portrait screens
      const isCompact = newW <= 640;
      this.railY = newH * (isCompact ? Math.max(CFG.RAIL_Y_RATIO, 0.19) : CFG.RAIL_Y_RATIO);
      this.waterY = newH * (isCompact ? Math.max(CFG.WATER_Y_RATIO, 0.25) : CFG.WATER_Y_RATIO);
      this.railMargin = isCompact ? 38 : CFG.RAIL_MARGIN;

      const scaleX = newW / prevW;
      const scaleY = newH / prevH;
      this.carriageX = clamp(this.carriageX * scaleX, this.railMargin, newW - this.railMargin);

      // Proportionally reposition existing targets inside the new viewport
      const minY = this.waterY + 55;
      const maxY = Math.max(minY + 40, newH - 56);
      for (const t of this.targets) {
        t.x = clamp(t.x * scaleX, t.radius + 20, Math.max(t.radius + 24, newW - t.radius - 20));
        t.baseY = clamp(t.baseY * scaleY, minY, maxY);
        t.y = clamp(t.y * scaleY, minY, maxY);
      }

      this.harpoon.syncTip(this.carriageX, this.railY);
    }

    _initBubbles() {
      this.bubbles = [];
      for (let i = 0; i < 28; i++) {
        this.bubbles.push(new HC.Bubble(this.width, this.height, this.waterY));
      }
    }

    _syncTitleHighScore() {
      this.ui.titleHighScore.textContent = `BEST: ${this.highScore}`;
    }

    toggleMute() {
      this.sound.unlock();
      const muted = this.sound.toggleMute();
      this.ui.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
      if (this.ui.btnTitleSound) {
        this.ui.btnTitleSound.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
      }
    }

    togglePause() {
      if (this.mode === 'playing') {
        this.mode = 'paused';
        this.ui.overlayPause.classList.remove('hidden');
      } else if (this.mode === 'paused') {
        this.mode = 'playing';
        this.ui.overlayPause.classList.add('hidden');
        this.lastFrame = performance.now();
      }
    }

    goToMainMenu() {
      this.mode = 'title';
      this.ui.overlayVictory?.classList.add('hidden');
      this.ui.overlayGameOver?.classList.add('hidden');
      this.ui.overlayPause?.classList.add('hidden');
      this.ui.hud?.classList.add('hidden');
      this.ui.objectiveTracker?.classList.add('hidden');
      this.ui.beginnerHint?.classList.add('hidden');
      this.ui.touchControls?.classList.add('hidden');
      this.ui.overlayTitle?.classList.remove('hidden');
      this._syncTitleHighScore();
    }

    start() {
      this.sound.unlock();
      this.mode = 'playing';
      this.score = 0;
      this.cycle = 1;
      this.unlockedLevel = clamp(loadHighScore('harpoon_clepsydra_unlocked_v1') || 1, 1, 4);
      this.lives = 3;
      this.targetScore = CFG.BASE_TARGET_SCORE;
      this.caughtCount = 0;
      this.combo = 0;
      this.comboTimer = 0;
      this.timeLeft = CFG.MAX_TIME;
      this.displayTimeRatio = 1;
      this.freezeTimer = 0;
      this.shakeTime = 0;
      this.carriageX = this.width / 2;
      this.player.x = this.carriageX;
      this.player.y = this.railY - 10;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.grounded = true;
      this.winchBoostTimer = 0;
      for (const m of this.mechanisms) {
        m.timer = 0;
        m.activeTimer = 0;
      }
      for (const g of this.gates) {
        g.open = false;
        g.openProgress = 0;
        g.rewarded = false;
      }
      if (this.polarityBlocks) {
        this.polarityBlocks[0].targetXRatio = 0.34;
        this.polarityBlocks[1].targetXRatio = 0.52;
        for (const b of this.polarityBlocks) b.paired = false;
      }
      this.bridgeActive = false;
      this.bridgeProgress = 0;
      this.bridgeRewarded = false;
      this.cables = [];
      this.cableSpawnTimer = 5.5;
      this._setupCycleLayout(1);
      this.harpoon.reset();
      this.harpoon.syncTip(this.carriageX, this.railY);
      this.particles = [];
      this.floatingTexts = [];
      this.targets = [];
      this._populateTargets(false);

      this.ui.overlayTitle.classList.add('hidden');
      this.ui.overlayPause.classList.add('hidden');
      this.ui.overlayGameOver.classList.add('hidden');
      if (this.ui.overlayVictory) this.ui.overlayVictory.classList.add('hidden');
      this.ui.hud.classList.remove('hidden');
      if (this.ui.objectiveTracker) this.ui.objectiveTracker.classList.remove('hidden');
      if (this.ui.beginnerHint) this.ui.beginnerHint.classList.remove('hidden');
      if (this.ui.touchControls) this.ui.touchControls.classList.remove('hidden');
      // Update live victory check ONLY after manual player updates (never on title/paused)
      if (this._allObjectivesComplete()) {
        this._checkCycleAdvance();
      }

      this._updateHUD();
    }

    _resolvePlayerCollisions(prevX) {
      const p = this.player;
      const pHalf = 10;

      // 1. Closed gate collision (solid barrier until opened by connected vessel)
      if (this.gates) {
        for (const g of this.gates) {
          if (g.openProgress < 0.7) {
            const gHalf = 16;
            const overlap = pHalf + gHalf - Math.abs(p.x - g.x);
            if (overlap > 0 && p.y > this.railY - 42) {
              p.x = prevX <= g.x ? g.x - (pHalf + gHalf) : g.x + (pHalf + gHalf);
              p.vx = 0;
            }
          }
        }
      }

      // 2. Polarity block collision (walk into blocks cleanly or jump over them)
      if (this.polarityBlocks) {
        for (const b of this.polarityBlocks) {
          const bHalf = b.size * 0.5;
          const bTop = b.y - b.size;
          const withinX = Math.abs(p.x - b.x) < pHalf + bHalf;
          if (!withinX) continue;

          // Landing on top of a polarity block
          if (p.vy >= 0 && p.y >= bTop && p.y <= bTop + 14) {
            p.y = bTop;
            p.vy = 0;
            if (!p.grounded) {
              p.grounded = true;
              p.justLanded = true;
              p.scaleX = 1.2;
              p.scaleY = 0.82;
            }
          } else if (p.y > bTop + 8) {
            // Side pushback to prevent overlapping
            p.x = prevX <= b.x ? b.x - (pHalf + bHalf) : b.x + (pHalf + bHalf);
            p.vx = 0;
          }
        }
      }

      // 3. Active magical bridge landing surface
      if (this.bridgeActive && this.polarityBlocks && this.polarityBlocks.length === 2) {
        const [a, b] = this.polarityBlocks;
        const left = Math.min(a.x, b.x);
        const right = Math.max(a.x, b.x);
        const bridgeY = a.y - 12;
        if (p.x >= left && p.x <= right && p.vy >= 0 && p.y >= bridgeY && p.y <= bridgeY + 12) {
          p.y = bridgeY;
          p.vy = 0;
          if (!p.grounded) {
            p.grounded = true;
            p.justLanded = true;
          }
        }
      }
    }

    interactMechanism() {
      // Check timed gates first (press E nearby to open for a few seconds)
      if (this.gates) {
        for (const g of this.gates) {
          if (g.timedDuration > 0 && Math.abs(this.player.x - g.x) <= 52) {
            const state = g.activateTimed();
            if (state === 'opened') {
              this.sound.gateOpen();
              this._spawnBurst(g.x, g.y - 16, CFG.COLORS.aetherBright, 12, 110);
              this._addFloatingText(g.x, g.y - 48, `OPEN ${g.timedDuration.toFixed(1)}s`, CFG.COLORS.aetherBright, 1.05);
            } else {
              this.sound.mechanism();
              this._spawnBurst(g.x, g.y - 16, CFG.COLORS.brass, 8, 80);
              this._addFloatingText(g.x, g.y - 48, 'CLOSED', CFG.COLORS.brassBright, 1.0);
            }
            return true;
          }
        }
      }

      // Check polarity blocks (slide opposite blocks together to activate bridge)
      if (this.polarityBlocks) {
        for (const b of this.polarityBlocks) {
          if (Math.abs(this.player.x - b.x) <= 44) {
            const partner = this.polarityBlocks.find((other) => other !== b);
            if (partner && b.polarity !== partner.polarity) {
              const dir = Math.sign(partner.targetXRatio - b.targetXRatio) || 1;
              b.targetXRatio = clamp(b.targetXRatio + dir * 0.055, 0.28, 0.56);
              this.sound.catchItem(false);
              this._spawnBurst(
                b.x,
                b.y - 10,
                b.polarity === '+' ? CFG.COLORS.gold : CFG.COLORS.aether,
                8,
                80
              );
              return true;
            }
          }
        }
      }

      for (const m of this.mechanisms) {
        if (Math.abs(this.player.x - m.x) <= m.radius + 16 && m.ready) {
          m.trigger();
          if (m.type === 'winch') {
            this.winchBoostTimer = 6.0;
            this.sound.mechanism();
            this._spawnBurst(m.x, m.y - 10, CFG.COLORS.brassBright, 14, 130);
            this._addFloatingText(m.x, m.y - 36, 'WINCH BOOST +50%!', CFG.COLORS.brassBright, 1.15);
          } else {
            this.timeLeft = Math.min(CFG.MAX_TIME, this.timeLeft + 8);
            this.score += 40;
            this.sound.waterSiphon();
            this._spawnBurst(m.x, m.y - 12, CFG.COLORS.aether, 16, 135);
            this._addFloatingText(m.x, m.y - 36, '+8s SIPHON  +40', CFG.COLORS.aetherBright, 1.15);
            this._checkCycleAdvance();
          }
          return true;
        }
      }
      return false;
    }

    fireHarpoon() {
      if (this.harpoon.state !== 'idle') return;
      this.harpoon.state = 'extending';
      this.sound.launch();
      this._spawnBurst(this.harpoon.tipX, this.harpoon.tipY, CFG.COLORS.aetherBright, 6, 95);
    }

    _populateTargets(isTitlePreview) {
      const desired = isTitlePreview ? 10 : Math.min(13, 8 + this.cycle);
      while (this.targets.length < desired) {
        this._spawnTarget();
      }
    }

    _spawnTarget() {
      const roll = Math.random();
      let spec;
      const mineChance = Math.min(0.24, 0.1 + (this.cycle - 1) * 0.03);
      if (roll < 0.08) {
        spec = CFG.TARGETS.pendulum;
      } else if (roll < 0.08 + mineChance) {
        spec = CFG.TARGETS.mine;
      } else if (roll < 0.56) {
        spec = CFG.TARGETS.ampoule;
      } else if (roll < 0.8) {
        spec = CFG.TARGETS.gearSmall;
      } else {
        spec = CFG.TARGETS.gearLarge;
      }

      const minY = this.waterY + 75;
      const maxY = this.height - 62;
      const y = rand(minY, Math.max(minY + 40, maxY));
      const x = rand(spec.radius + 36, Math.max(spec.radius + 60, this.width - spec.radius - 36));
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.targets.push(new HC.Target(spec, x, y, dir, this.cycle));
    }

    _updateAimAngle() {
      if (this.harpoon.state !== 'idle') return;
      const dx = this.pointerX - this.carriageX;
      const dy = Math.max(12, this.pointerY - this.railY);
      const raw = Math.atan2(dy, dx);
      this.harpoon.angle = clamp(raw, CFG.MIN_AIM_ANGLE, CFG.MAX_AIM_ANGLE);
    }

    _spawnBurst(x, y, color, count = 12, speed = 150) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = rand(speed * 0.35, speed);
        this.particles.push(
          new HC.Particle(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(2, 4.5), color, rand(0.35, 0.75))
        );
      }
    }

    _addFloatingText(x, y, text, color, scale = 1) {
      this.floatingTexts.push(new HC.FloatingText(x, y, text, color, scale));
    }

    _triggerShake(intensity, duration = 0.28) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    _showCycleBanner(cycleNum) {
      this.ui.cycleBannerText.textContent = `CYCLE ${cycleNum}`;
      this.ui.cycleBanner.classList.remove('hidden');
      // Restart CSS animation
      void this.ui.cycleBanner.offsetWidth;
      this.ui.cycleBanner.style.animation = 'none';
      void this.ui.cycleBanner.offsetWidth;
      this.ui.cycleBanner.style.animation = '';
      clearTimeout(this._bannerTimeout);
      this._bannerTimeout = setTimeout(() => {
        this.ui.cycleBanner.classList.add('hidden');
      }, 1600);
    }

    _setupCycleLayout(cycleNum) {
      if (cycleNum >= 4) {
        // Final Level 4: hardest timings, shortest timed gate (2.6s), tightest vessel tolerances
        this.gates = [
          new HC.Gate('CHRONOS GATE', 0.10, 'clepsydra', 0.50, 0.10),
          new HC.Gate('PULSE GATE', 0.42, 'timed', 1, 0, 2.6),
          new HC.Gate('AQUEDUCT GATE', 0.82, 'siphon', 0.48, 0.10),
          new HC.Gate('VAULT GATE', 0.91, 'siphon', 0.32, 0.10),
        ];
        if (this.polarityBlocks && this.polarityBlocks.length === 2) {
          this.polarityBlocks[0].targetXRatio = 0.25;
          this.polarityBlocks[1].targetXRatio = 0.59;
          this.polarityBlocks[0].paired = false;
          this.polarityBlocks[1].paired = false;
        }
        this.cableSpawnTimer = 2.0;
      } else if (cycleNum === 3) {
        // Hard Level 3: timed gate (3.2s), 3 vessel-linked gates
        this.gates = [
          new HC.Gate('CHRONOS GATE', 0.10, 'clepsydra', 0.55, 0.12),
          new HC.Gate('PULSE GATE', 0.42, 'timed', 1, 0, 3.2),
          new HC.Gate('AQUEDUCT GATE', 0.82, 'siphon', 0.52, 0.12),
          new HC.Gate('VAULT GATE', 0.91, 'siphon', 0.35, 0.12),
        ];
        if (this.polarityBlocks && this.polarityBlocks.length === 2) {
          this.polarityBlocks[0].targetXRatio = 0.27;
          this.polarityBlocks[1].targetXRatio = 0.57;
          this.polarityBlocks[0].paired = false;
          this.polarityBlocks[1].paired = false;
        }
        this.cableSpawnTimer = 2.8;
      } else if (cycleNum === 2) {
        // Medium Level 2: timed gate (3.8s), 2 vessel-linked gates
        this.gates = [
          new HC.Gate('CHRONOS GATE', 0.10, 'clepsydra', 0.65, 0.14),
          new HC.Gate('PULSE GATE', 0.42, 'timed', 1, 0, 3.8),
          new HC.Gate('AQUEDUCT GATE', 0.86, 'siphon', 0.60, 0.14),
        ];
        if (this.polarityBlocks && this.polarityBlocks.length === 2) {
          this.polarityBlocks[0].targetXRatio = 0.29;
          this.polarityBlocks[1].targetXRatio = 0.55;
          this.polarityBlocks[0].paired = false;
          this.polarityBlocks[1].paired = false;
        }
        this.cableSpawnTimer = 4.0;
      } else {
        // Beginner Level 1: timed gate (4.5s), Aqueduct Gate
        this.gates = [
          new HC.Gate('PULSE GATE', 0.43, 'timed', 1, 0, 4.5),
          new HC.Gate('AQUEDUCT GATE', 0.86, 'siphon', 0.75, 0.16),
        ];
        if (this.polarityBlocks && this.polarityBlocks.length === 2) {
          this.polarityBlocks[0].targetXRatio = 0.34;
          this.polarityBlocks[1].targetXRatio = 0.52;
          this.polarityBlocks[0].paired = false;
          this.polarityBlocks[1].paired = false;
        }
        this.cableSpawnTimer = 6.5;
      }
      this.bridgeActive = false;
      this.bridgeProgress = 0;
      this.bridgeRewarded = false;
    }

    retryCurrentLevel() {
      this.sound.unlock();
      this.mode = 'playing';
      this.score = 0;
      this.lives = 3;
      this.targetScore = CFG.BASE_TARGET_SCORE + (this.cycle - 1) * CFG.CYCLE_TARGET_STEP;
      this.caughtCount = 0;
      this.combo = 0;
      this.comboTimer = 0;
      this.timeLeft = CFG.MAX_TIME;
      this.displayTimeRatio = 1;
      this.freezeTimer = 0;
      this.shakeTime = 0;
      this.carriageX = this.width / 2;
      this.player.x = this.carriageX;
      this.player.y = this.railY - 10;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.grounded = true;
      this.winchBoostTimer = 0;
      for (const m of this.mechanisms) {
        m.timer = 0;
        m.activeTimer = 0;
        m.displayLevel = 1;
      }
      this.cables = [];
      this._setupCycleLayout(this.cycle);
      this.harpoon.reset();
      this.harpoon.syncTip(this.carriageX, this.railY);
      this.particles = [];
      this.floatingTexts = [];
      this.targets = [];
      this._populateTargets(false);

      this.ui.overlayTitle?.classList.add('hidden');
      this.ui.overlayPause?.classList.add('hidden');
      this.ui.overlayGameOver?.classList.add('hidden');
      this.ui.overlayVictory?.classList.add('hidden');
      this.ui.hud?.classList.remove('hidden');
      this.ui.objectiveTracker?.classList.remove('hidden');
      this.ui.touchControls?.classList.remove('hidden');
      this._updateHUD();
    }

    continueNextLevel() {
      if (this.cycle >= 4) {
        this.start();
        return;
      }
      this.cycle += 1;
      this.score = 0;
      this.lives = 3;
      this.targetScore = CFG.BASE_TARGET_SCORE + (this.cycle - 1) * CFG.CYCLE_TARGET_STEP;
      this.timeLeft = CFG.MAX_TIME;
      this.displayTimeRatio = 1;
      this.cables = [];
      this._setupCycleLayout(this.cycle);
      if (this.ui.overlayVictory) this.ui.overlayVictory.classList.add('hidden');
      this.mode = 'playing';
      this.lastFrame = performance.now();
      this._showCycleBanner(this.cycle);
      this._updateHUD();
    }

    _allObjectivesComplete() {
      const scoreMet = this.score >= this.targetScore;
      const bridgeMet = this.bridgeActive === true;
      const gatesMet = Array.isArray(this.gates) && this.gates.length > 0 && this.gates.every((g) => g.open);
      return scoreMet && bridgeMet && gatesMet;
    }

    _checkCycleAdvance() {
      if (this.mode !== 'playing') return;
      if (this.score < this.targetScore || !this.bridgeActive) return;

      const isFinalLevel = this.cycle >= 4;
      const nextLevel = Math.min(4, this.cycle + 1);
      this.unlockedLevel = clamp(Math.max(this.unlockedLevel, nextLevel), 1, 4);
      saveHighScore('harpoon_clepsydra_unlocked_v1', this.unlockedLevel);
      if (isFinalLevel && this.score > this.highScore) {
        this.highScore = Math.floor(this.score);
        saveHighScore(CFG.STORAGE_KEY, this.highScore);
      }
      this.sound.cycleUp();
      this.mode = 'paused';
      if (this.ui.victoryHeading) {
        this.ui.victoryHeading.textContent = isFinalLevel ? 'ALL 4 LEVELS COMPLETE!' : `LEVEL ${this.cycle} COMPLETE`;
      }
      if (this.ui.victorySubtitle) {
        this.ui.victorySubtitle.textContent = isFinalLevel
          ? 'You conquered the Sky-Whale Cloud Dock and restored the Harpoon Clepsydra!'
          : `Level ${nextLevel} unlocked! Ready for the next sky-dock challenge?`;
      }
      if (this.ui.vicScore) this.ui.vicScore.textContent = Math.floor(this.score);
      if (this.ui.vicUnlocked) this.ui.vicUnlocked.textContent = isFinalLevel ? 'MAX' : `LVL ${this.unlockedLevel}`;
      if (this.ui.btnContinue) {
        this.ui.btnContinue.classList.toggle('hidden', isFinalLevel);
      }
      if (this.ui.overlayVictory) this.ui.overlayVictory.classList.remove('hidden');
      this._updateHUD();
    }

    _endGame() {
      this.mode = 'gameover';
      if (this.score > this.highScore) {
        this.highScore = Math.floor(this.score);
        saveHighScore(CFG.STORAGE_KEY, this.highScore);
      }
      this._syncTitleHighScore();
      this.ui.goScore.textContent = Math.floor(this.score);
      this.ui.goBest.textContent = this.highScore;
      this.ui.goCycle.textContent = this.cycle;
      this.ui.goCaught.textContent = this.caughtCount;
      this.ui.overlayGameOver.classList.remove('hidden');
      if (this.ui.objectiveTracker) this.ui.objectiveTracker.classList.add('hidden');
      if (this.ui.beginnerHint) this.ui.beginnerHint.classList.add('hidden');
      if (this.ui.touchControls) this.ui.touchControls.classList.add('hidden');
    }

    _updateHUD() {
      this.ui.score.textContent = Math.floor(this.score);
      this.ui.cycle.textContent = this.cycle;
      this.ui.target.textContent = this.targetScore;
      if (this.ui.lives) {
        this.ui.lives.textContent = '♥'.repeat(Math.max(0, this.lives)) + '♡'.repeat(Math.max(0, 3 - this.lives));
      }
      if (this.ui.missionFill) {
        const pct = clamp((this.score / Math.max(1, this.targetScore)) * 100, 0, 100);
        this.ui.missionFill.style.width = `${pct}%`;
      }
      if (this.ui.timerSec) {
        this.ui.timerSec.textContent = `${Math.ceil(this.timeLeft)}s`;
      }
      if (this.ui.vesselClock) {
        this.ui.vesselClock.textContent = `${Math.round((this.displayTimeRatio ?? this.timeRatio) * 100)}%`;
      }
      if (this.ui.vesselSiphon && this.mechanisms) {
        const siphon = this.mechanisms.find((m) => m.type === 'siphon');
        if (siphon) {
          this.ui.vesselSiphon.textContent = `${Math.round(siphon.displayLevel * 100)}%`;
        }
      }
      this.ui.timerFill.style.width = `${this.timeRatio * 100}%`;
      this.ui.timerFill.classList.toggle('low', this.timeRatio < 0.25 && this.freezeTimer <= 0);
      this.ui.timerFill.classList.toggle('frozen', this.freezeTimer > 0);

      if (this.ui.combo && this.combo >= 2) {
        this.ui.combo.textContent = `x${this.combo}`;
        this.ui.combo.classList.remove('hidden');
      } else if (this.ui.combo) {
        this.ui.combo.classList.add('hidden');
      }

      // Live Objective Tracker updates
      if (this.ui.objVessel && this.gates && this.gates[0]) {
        const g = this.gates[0];
        const siphon = this.mechanisms ? this.mechanisms.find((m) => m.type === 'siphon') : null;
        const pct = siphon ? Math.round(siphon.displayLevel * 100) : 0;
        const targetPct = Math.round(g.targetRatio * 100);
        this.ui.objVesselText.textContent = `${pct}% / ${targetPct}%`;
        this.ui.objVessel.classList.toggle('done', g.open);

        this.ui.objGateText.textContent = g.open ? 'OPEN' : 'LOCKED';
        this.ui.objGate.classList.toggle('done', g.open);
      }
      if (this.ui.objBridge) {
        this.ui.objBridgeText.textContent = this.bridgeActive ? 'ACTIVE' : 'UNPAIRED';
        this.ui.objBridge.classList.toggle('done', this.bridgeActive);
      }

      // Beginner guided hint for Level 1
      if (this.ui.beginnerHint && this.ui.beginnerHintText) {
        if (this.cycle > 1) {
          this.ui.beginnerHint.classList.add('hidden');
        } else {
          this.ui.beginnerHint.classList.remove('hidden');
          const gateOpen = this.gates && this.gates[0] && this.gates[0].open;
          if (!this.bridgeActive) {
            this.ui.beginnerHintText.innerHTML =
              'Step 1: Walk to the <strong>+ / −</strong> blocks and press <strong>E</strong> to pair the bridge';
          } else if (!gateOpen) {
            this.ui.beginnerHintText.innerHTML =
              'Step 2: Use the <strong>Siphon (E)</strong> to match the <strong>75%</strong> vessel target and open the gate';
          } else {
            this.ui.beginnerHintText.innerHTML =
              'Great! Click or press <strong>Space</strong> to fire your harpoon and reach the mission target';
          }
        }
      }
    }

    update(dt) {
      this.elapsed += dt;

      // Ambient bubbles always animate
      for (const b of this.bubbles) {
        b.update(dt, this.width, this.height, this.waterY, this.elapsed);
      }

      // Targets animate softly on title screen too
      for (const t of this.targets) {
        t.update(dt, this.width, this.elapsed);
      }

      if (this.mode !== 'playing') {
        return;
      }

      // Carriage & character movement (A/D, Left/Right, or mobile touch buttons)
      let move = 0;
      if (this.keys['a'] || this.keys['arrowleft'] || this.keys['touchLeft']) move -= 1;
      if (this.keys['d'] || this.keys['arrowright'] || this.keys['touchRight']) move += 1;
      const margin = this.railMargin || CFG.RAIL_MARGIN;
      const prevPlayerX = this.player.x;
      this.player.update(dt, move, margin, this.width - margin, this.railY - 10);
      this._resolvePlayerCollisions(prevPlayerX);
      this.carriageX = this.player.x;
      if (this.player.justLanded) {
        this._spawnBurst(this.player.x, this.railY - 4, 'rgba(242, 222, 178, 0.8)', 7, 75);
      }

      // Aim update
      this._updateAimAngle();

      // Combo decay
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 0;
        }
      }

      // Clepsydra drain
      if (this.freezeTimer > 0) {
        this.freezeTimer = Math.max(0, this.freezeTimer - dt);
      } else {
        const drain = CFG.BASE_DRAIN_RATE + (this.cycle - 1) * CFG.CYCLE_DRAIN_STEP;
        this.timeLeft = Math.max(0, this.timeLeft - drain * dt);
        if (this.timeLeft <= 8 && this.timeLeft > 0) {
          this.tickCooldown -= dt;
          if (this.tickCooldown <= 0) {
            this.sound.tick();
            this.tickCooldown = 0.85;
          }
        }
        if (this.timeLeft <= 0) {
          // Update live victory check ONLY after manual player updates (never on title/paused)
      if (this._allObjectivesComplete()) {
        this._checkCycleAdvance();
      }

      this._updateHUD();
          this._endGame();
          return;
        }
      }

      // Harpoon boost flag (hold click, Space, S, or Down while retracting)
      this.harpoon.boosting =
        this.harpoon.state === 'retracting' &&
        (this.pointerDown || this.keys[' '] || this.keys['s'] || this.keys['arrowdown']);

      // Smoothly interpolate visual Clepsydra water level
      this.displayTimeRatio += (this.timeRatio - this.displayTimeRatio) * Math.min(1, dt * 5.5);

      // Update dock mechanisms (winch-tether & water drip siphon)
      for (const m of this.mechanisms) {
        m.update(dt, this.width, this.railY);
      }
      // Update polarity blocks & check opposite-polarity bridge pairing
      if (this.polarityBlocks && this.polarityBlocks.length === 2) {
        const [a, b] = this.polarityBlocks;
        a.update(dt, this.width, this.railY);
        b.update(dt, this.width, this.railY);
        const opposite = a.polarity !== b.polarity;
        const close = Math.abs(a.x - b.x) <= Math.max(76, this.width * 0.11);
        this.bridgeActive = opposite && close;
        a.paired = this.bridgeActive;
        b.paired = this.bridgeActive;
        const goal = this.bridgeActive ? 1 : 0;
        this.bridgeProgress += (goal - this.bridgeProgress) * Math.min(1, dt * 6);
        if (this.bridgeActive && !this.bridgeRewarded) {
          this.bridgeRewarded = true;
          this.score += 120;
          this.sound.collectFreeze();
          const midX = (a.x + b.x) / 2;
          this._spawnBurst(midX, this.railY - 18, CFG.COLORS.aetherBright, 18, 130);
          this._addFloatingText(midX, this.railY - 46, 'BRIDGE ACTIVE! +120', CFG.COLORS.aetherBright, 1.15);
          this._checkCycleAdvance();
        }
      }

      // Update vessel-linked gates
      const siphon = this.mechanisms.find((m) => m.type === 'siphon');
      for (const g of this.gates) {
        const level = g.vesselKey === 'siphon' && siphon ? siphon.displayLevel : this.displayTimeRatio;
        const justOpened = g.update(dt, this.width, this.railY, level);
        if (justOpened) {
          this.sound.gateOpen();
          this._spawnBurst(g.x, g.y - 16, CFG.COLORS.gold, 14, 120);
          if (!g.rewarded) {
            g.rewarded = true;
            this.score += 150;
            this._addFloatingText(g.x, g.y - 44, 'GATE OPEN! +150', CFG.COLORS.gold, 1.15);
            this._checkCycleAdvance();
          }
        }
      }
      if (this.winchBoostTimer > 0) {
        this.winchBoostTimer = Math.max(0, this.winchBoostTimer - dt);
      }

      // Harpoon state machine
      const winchMult = this.winchBoostTimer > 0 ? 1.5 : 1.0;
      if (this.harpoon.state === 'extending') {
        this.harpoon.length += CFG.HARPOON_LAUNCH_SPEED * winchMult * dt;
        this.harpoon.syncTip(this.carriageX, this.railY);

        // Out of bounds?
        if (
          this.harpoon.tipX < 12 ||
          this.harpoon.tipX > this.width - 12 ||
          this.harpoon.tipY > this.height - 12
        ) {
          this.harpoon.state = 'retracting';
        } else {
          // Collision check with targets
          for (let i = 0; i < this.targets.length; i++) {
            const t = this.targets[i];
            if (dist(this.harpoon.tipX, this.harpoon.tipY, t.x, t.y) <= t.radius + 9) {
              this.targets.splice(i, 1);
              if (t.hazard) {
                // Depth Mine hit!
                this.sound.mineHit();
                this.combo = 0;
                this.lives = Math.max(0, this.lives - 1);
                this.timeLeft = Math.max(0, this.timeLeft + t.timeBonus);
                this._triggerShake(10, 0.3);
                this._spawnBurst(t.x, t.y, CFG.COLORS.danger, 22, 220);
                this._addFloatingText(t.x, t.y - 10, `-1 LIFE  ${t.timeBonus}s`, CFG.COLORS.danger, 1.25);
                this.harpoon.state = 'retracting';
                if (this.lives <= 0) {
                  this._updateHUD();
                  this._endGame();
                  return;
                }
              } else {
                t.caught = true;
                this.harpoon.caughtTarget = t;
                this.harpoon.state = 'retracting';
                this.sound.catchItem(t.weight > 1.3);
                this._spawnBurst(t.x, t.y, t.color, 10, 120);
              }
              break;
            }
          }
        }
      } else if (this.harpoon.state === 'retracting') {
        let reelSpeed = CFG.HARPOON_EMPTY_REEL_SPEED;
        if (this.harpoon.caughtTarget) {
          reelSpeed = CFG.HARPOON_BASE_REEL_SPEED / this.harpoon.caughtTarget.weight;
        }
        if (this.harpoon.boosting) {
          reelSpeed *= CFG.HARPOON_BOOST_MULTIPLIER;
        }
        reelSpeed *= winchMult;
        this.harpoon.length = Math.max(this.harpoon.baseLength, this.harpoon.length - reelSpeed * dt);
        this.harpoon.syncTip(this.carriageX, this.railY);

        if (this.harpoon.caughtTarget) {
          this.harpoon.caughtTarget.x = this.harpoon.tipX;
          this.harpoon.caughtTarget.y = this.harpoon.tipY;
        }

        if (this.harpoon.length <= this.harpoon.baseLength) {
          if (this.harpoon.caughtTarget) {
            const c = this.harpoon.caughtTarget;
            this.harpoon.caughtTarget = null;
            this.caughtCount += 1;
            this.combo = Math.min(5, this.combo + 1);
            this.comboTimer = 4.5;

            const mult = 1 + (this.combo - 1) * 0.25;
            const pts = Math.round(c.points * mult);
            this.score += pts;
            this.timeLeft = Math.min(CFG.MAX_TIME, this.timeLeft + c.timeBonus);

            if (c.freeze) {
              this.freezeTimer = CFG.FREEZE_DURATION;
              this.sound.collectFreeze();
              this._addFloatingText(this.carriageX, this.railY + 42, 'CHRONOS FREEZE!', '#d8fbff', 1.25);
            } else {
              this.sound.collect(this.combo >= 2);
            }

            this._spawnBurst(this.carriageX, this.railY + 18, c.color, 14, 150);
            const bonusLabel = c.timeBonus > 0 ? `+${pts}  +${c.timeBonus}s` : `+${pts}`;
            this._addFloatingText(this.carriageX, this.railY + 22, bonusLabel, c.color, this.combo >= 2 ? 1.15 : 1);
            this._checkCycleAdvance();
          }
          this.harpoon.state = 'idle';
        }
      } else {
        this.harpoon.syncTip(this.carriageX, this.railY);
      }

      // Snapping winch cables hazard spawning & collision
      this.cableSpawnTimer -= dt;
      if (this.cableSpawnTimer <= 0 && this.cables.length < Math.min(3, this.cycle)) {
        const margin = (this.railMargin || CFG.RAIL_MARGIN) + 28;
        const cx = rand(margin, Math.max(margin + 20, this.width - margin));
        this.cables.push(new HC.SnappingCable(cx, this.railY - 40, this.height - 20));
        this.cableSpawnTimer = Math.max(4.5, 9.5 - (this.cycle - 1) * 0.9);
      }
      for (let i = this.cables.length - 1; i >= 0; i--) {
        const c = this.cables[i];
        const evt = c.update(dt);
        if (evt === 'snapped') {
          this.sound.mineHit();
          this._triggerShake(7, 0.22);
          this._spawnBurst(c.x, this.railY, CFG.COLORS.danger, 14, 160);
        }
        if (c.phase === 'snap' && !c.hitPlayer && Math.abs(this.player.x - c.x) < 18 && this.player.y > this.railY - 28) {
          c.hitPlayer = true;
          this.lives = Math.max(0, this.lives - 1);
          this.timeLeft = Math.max(0, this.timeLeft - 5);
          this.combo = 0;
          this._triggerShake(11, 0.28);
          this._spawnBurst(this.player.x, this.player.y - 14, CFG.COLORS.danger, 18, 190);
          this._addFloatingText(this.player.x, this.player.y - 44, 'SNAPPED! -1 LIFE', CFG.COLORS.danger, 1.2);
          if (this.lives <= 0) {
            // Update live victory check ONLY after manual player updates (never on title/paused)
      if (this._allObjectivesComplete()) {
        this._checkCycleAdvance();
      }

      this._updateHUD();
            this._endGame();
            return;
          }
        }
        if (c.done) this.cables.splice(i, 1);
      }

      // Keep targets populated
      this._populateTargets(false);

      // Update particles & floating texts
      for (let i = this.particles.length - 1; i >= 0; i--) {
        this.particles[i].update(dt);
        if (this.particles[i].life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        this.floatingTexts[i].update(dt);
        if (this.floatingTexts[i].life <= 0) this.floatingTexts.splice(i, 1);
      }

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }

      // Update live victory check ONLY after manual player updates (never on title/paused)
      if (this._allObjectivesComplete()) {
        this._checkCycleAdvance();
      }

      this._updateHUD();
    }

    _startLoop() {
      this.lastFrame = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
        this.lastFrame = now;
        this.update(dt);
        this.renderer.render(this);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
  }

  HC.Game = Game;
})(window);
