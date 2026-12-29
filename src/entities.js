/* Harpoon Clepsydra — Game entities */
(function (root) {
  const HC = (root.HC = root.HC || {});
  const { rand, clamp } = HC.Utils;

  class Particle {
    constructor(x, y, vx, vy, size, color, life) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.size = size;
      this.color = color;
      this.life = life;
      this.maxLife = life;
    }

    update(dt) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vy += 45 * dt;
      this.vx *= 0.985;
      this.life -= dt;
    }

    get alpha() {
      return clamp(this.life / this.maxLife, 0, 1);
    }
  }

  class FloatingText {
    constructor(x, y, text, color, scale = 1) {
      this.x = x;
      this.y = y;
      this.text = text;
      this.color = color;
      this.scale = scale;
      this.life = 1.05;
      this.maxLife = 1.05;
    }

    update(dt) {
      this.y -= 48 * dt;
      this.life -= dt;
    }

    get alpha() {
      return clamp(this.life / this.maxLife, 0, 1);
    }
  }

  class Bubble {
    constructor(width, height, waterY) {
      this.reset(width, height, waterY, true);
    }

    reset(width, height, waterY, randomY = false) {
      this.x = rand(0, width);
      this.y = randomY ? rand(waterY + 10, height) : height + rand(10, 40);
      this.radius = rand(1.6, 5.2);
      this.speed = rand(22, 68);
      this.wobbleAmp = rand(6, 22);
      this.wobbleFreq = rand(1.2, 3.0);
      this.phase = rand(0, Math.PI * 2);
      this.alpha = rand(0.12, 0.38);
    }

    update(dt, width, height, waterY, time) {
      this.y -= this.speed * dt;
      this.x += Math.sin(time * this.wobbleFreq + this.phase) * this.wobbleAmp * dt;
      if (this.y < waterY + 6) {
        this.reset(width, height, waterY, false);
      }
    }
  }

  class Target {
    constructor(spec, x, y, dir, cycle) {
      this.id = spec.id;
      this.label = spec.label;
      this.radius = spec.radius;
      this.points = spec.points;
      this.timeBonus = spec.timeBonus;
      this.weight = spec.weight;
      this.color = spec.color;
      this.glow = spec.glow;
      this.hazard = !!spec.hazard;
      this.freeze = !!spec.freeze;

      this.x = x;
      this.y = y;
      this.baseY = y;
      this.dir = dir;
      const cycleBoost = 1 + (cycle - 1) * 0.1;
      this.speed = rand(spec.speedMin, spec.speedMax) * cycleBoost;
      this.phase = rand(0, Math.PI * 2);
      this.bobAmp = spec.id === 'pendulum' ? 22 : rand(4, 12);
      this.bobFreq = spec.id === 'pendulum' ? 2.4 : rand(0.8, 1.8);
      this.rotation = rand(0, Math.PI * 2);
      this.rotSpeed = spec.id.startsWith('gear') ? rand(0.35, 0.9) * (Math.random() < 0.5 ? 1 : -1) : rand(-0.4, 0.4);
      this.caught = false;
    }

    update(dt, width, time) {
      if (this.caught) return;
      this.x += this.dir * this.speed * dt;
      this.y = this.baseY + Math.sin(time * this.bobFreq + this.phase) * this.bobAmp;
      this.rotation += this.rotSpeed * dt;

      const margin = this.radius + 24;
      if (this.x < margin && this.dir < 0) {
        this.dir = 1;
      } else if (this.x > width - margin && this.dir > 0) {
        this.dir = -1;
      }
    }
  }

  class Harpoon {
    constructor() {
      this.state = 'idle'; // 'idle' | 'extending' | 'retracting'
      this.angle = Math.PI / 2;
      this.length = 34;
      this.baseLength = 34;
      this.tipX = 0;
      this.tipY = 0;
      this.caughtTarget = null;
      this.boosting = false;
    }

    reset() {
      this.state = 'idle';
      this.length = this.baseLength;
      this.caughtTarget = null;
    }

    syncTip(originX, originY) {
      this.tipX = originX + Math.cos(this.angle) * this.length;
      this.tipY = originY + Math.sin(this.angle) * this.length;
    }
  }

  class Character {
    constructor(x, groundY) {
      this.x = x;
      this.y = groundY;
      this.groundY = groundY;
      this.vx = 0;
      this.vy = 0;
      this.maxSpeed = 385;
      this.accel = 3000;
      this.airAccel = 2000;
      this.friction = 1900;
      this.gravity = 1380;
      this.fallGravityMult = 1.38;
      this.maxFallSpeed = 820;
      this.jumpVel = -490;
      this.coyoteTime = 0.11;
      this.coyoteTimer = 0;
      this.jumpBufferTime = 0.12;
      this.jumpBufferTimer = 0;
      this.grounded = true;
      this.facing = 1;
      this.runPhase = 0;
      this.scaleX = 1;
      this.scaleY = 1;
      this.justLanded = false;
    }

    jump() {
      this.jumpBufferTimer = this.jumpBufferTime;
      if (this.grounded || this.coyoteTimer > 0) {
        this.vy = this.jumpVel;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.scaleX = 0.8;
        this.scaleY = 1.24;
        return true;
      }
      return false;
    }

    cutJump() {
      if (this.vy < -160) {
        this.vy *= 0.55;
      }
    }

    update(dt, moveDir, minX, maxX, groundY) {
      this.groundY = groundY;
      this.justLanded = false;

      // Update coyote & jump buffer timers
      if (this.grounded) {
        this.coyoteTimer = this.coyoteTime;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        if (this.grounded || this.coyoteTimer > 0) {
          this.jump();
        }
      }

      // Smooth horizontal acceleration & friction (softer in mid-air)
      const activeAccel = this.grounded ? this.accel : this.airAccel;
      if (moveDir !== 0) {
        this.vx += moveDir * activeAccel * dt;
        this.facing = moveDir > 0 ? 1 : -1;
      } else if (this.grounded) {
        if (Math.abs(this.vx) <= this.friction * dt) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * this.friction * dt;
        }
      } else {
        this.vx *= Math.pow(0.88, dt * 60);
      }
      this.vx = clamp(this.vx, -this.maxSpeed, this.maxSpeed);
      this.x = clamp(this.x + this.vx * dt, minX, maxX);

      // Vertical physics (asymmetric gravity + terminal fall speed)
      if (!this.grounded) {
        const g = this.vy > 0 ? this.gravity * this.fallGravityMult : this.gravity;
        this.vy = Math.min(this.maxFallSpeed, this.vy + g * dt);
        this.y += this.vy * dt;
        if (this.y >= this.groundY) {
          this.y = this.groundY;
          this.vy = 0;
          this.grounded = true;
          this.justLanded = true;
          // Landing squash
          this.scaleX = 1.26;
          this.scaleY = 0.76;
        }
      } else {
        this.y = this.groundY;
      }

      // Recover squash-and-stretch smoothly back to (1, 1)
      this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
      this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);

      // Run animation phase
      if (this.grounded && Math.abs(this.vx) > 20) {
        this.runPhase += dt * (Math.abs(this.vx) / 34);
      } else {
        this.runPhase += dt * 1.4; // subtle idle breathing
      }
    }
  }

  class DockMechanism {
    constructor(type, xRatio, cooldown) {
      this.type = type; // 'winch' | 'siphon'
      this.xRatio = xRatio;
      this.x = 0;
      this.y = 0;
      this.radius = 48;
      this.cooldown = cooldown;
      this.timer = 0; // 0 = ready
      this.activeTimer = 0; // visual spin / glow timer
      this.spinAngle = 0;
      this.displayLevel = 1; // smoothly interpolated visual water level
    }

    get ready() {
      return this.timer <= 0;
    }

    get fillRatio() {
      if (this.cooldown <= 0) return 1;
      return clamp(1 - this.timer / this.cooldown, 0, 1);
    }

    update(dt, width, railY) {
      this.x = width * this.xRatio;
      this.y = railY;
      if (this.timer > 0) {
        this.timer = Math.max(0, this.timer - dt);
      }
      // Smoothly ease visual water level toward target fillRatio
      const target = this.fillRatio;
      this.displayLevel += (target - this.displayLevel) * Math.min(1, dt * 6);
      if (this.activeTimer > 0) {
        this.activeTimer = Math.max(0, this.activeTimer - dt);
        this.spinAngle += dt * 7.5;
      } else {
        this.spinAngle += dt * 0.4;
      }
    }

    trigger() {
      if (!this.ready) return false;
      this.timer = this.cooldown;
      this.activeTimer = this.type === 'winch' ? 6.0 : 1.4;
      return true;
    }
  }

  class Gate {
    constructor(label, xRatio, vesselKey, targetRatio, tolerance = 0.14, timedDuration = 0) {
      this.label = label;
      this.xRatio = xRatio;
      this.x = 0;
      this.y = 0;
      this.vesselKey = vesselKey; // 'siphon' | 'clepsydra' | 'timed'
      this.targetRatio = targetRatio;
      this.tolerance = tolerance;
      this.timedDuration = timedDuration; // > 0 for timed gate
      this.openTimer = 0;
      this.open = false;
      this.openProgress = 0; // 0 = closed, 1 = open
      this.rewarded = false;
    }

    activateTimed() {
      if (this.timedDuration <= 0) return false;
      if (this.open) {
        // Manual close
        this.openTimer = 0;
        this.open = false;
        return 'closed';
      }
      this.openTimer = this.timedDuration;
      this.open = true;
      return 'opened';
    }

    update(dt, width, railY, levelRatio) {
      this.x = width * this.xRatio;
      this.y = railY;
      let justOpened = false;
      if (this.timedDuration > 0) {
        if (this.openTimer > 0) {
          this.openTimer = Math.max(0, this.openTimer - dt);
        }
        const isOpen = this.openTimer > 0;
        justOpened = isOpen && !this.open;
        this.open = isOpen;
      } else {
        const matches = Math.abs(levelRatio - this.targetRatio) <= this.tolerance;
        justOpened = matches && !this.open;
        this.open = matches;
      }
      const goal = this.open ? 1 : 0;
      this.openProgress += (goal - this.openProgress) * Math.min(1, dt * 6);
      return justOpened;
    }
  }

  class PolarityBlock {
    constructor(polarity, xRatio) {
      this.polarity = polarity; // '+' | '-'
      this.xRatio = xRatio;
      this.targetXRatio = xRatio;
      this.x = 0;
      this.y = 0;
      this.size = 24;
      this.paired = false;
    }

    update(dt, width, railY) {
      this.y = railY - 10;
      const targetX = width * this.targetXRatio;
      if (this.x === 0) this.x = targetX;
      this.x += (targetX - this.x) * Math.min(1, dt * 8);
    }
  }

  class SnappingCable {
    constructor(x, topY, bottomY) {
      this.x = x;
      this.topY = topY;
      this.bottomY = bottomY;
      this.phase = 'warning'; // 'warning' | 'snap' | 'fade'
      this.timer = 1.6;
      this.maxTimer = 1.6;
      this.hitPlayer = false;
      this.done = false;
    }

    update(dt) {
      this.timer -= dt;
      if (this.phase === 'warning' && this.timer <= 0) {
        this.phase = 'snap';
        this.timer = 0.36;
        this.maxTimer = 0.36;
        return 'snapped';
      } else if (this.phase === 'snap' && this.timer <= 0) {
        this.phase = 'fade';
        this.timer = 0.45;
        this.maxTimer = 0.45;
      } else if (this.phase === 'fade' && this.timer <= 0) {
        this.done = true;
      }
      return null;
    }
  }

  HC.Particle = Particle;
  HC.FloatingText = FloatingText;
  HC.Bubble = Bubble;
  HC.Target = Target;
  HC.Harpoon = Harpoon;
  HC.Character = Character;
  HC.DockMechanism = DockMechanism;
  HC.Gate = Gate;
  HC.PolarityBlock = PolarityBlock;
  HC.SnappingCable = SnappingCable;
})(window);
