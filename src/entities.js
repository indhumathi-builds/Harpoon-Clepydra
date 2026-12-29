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

  HC.Particle = Particle;
  HC.FloatingText = FloatingText;
  HC.Bubble = Bubble;
  HC.Target = Target;
  HC.Harpoon = Harpoon;
})(window);
