/* Harpoon Clepsydra — Canvas 2D rendering */
(function (root) {
  const HC = (root.HC = root.HC || {});
  const { COLORS } = HC.CONFIG;

  class Renderer {
    constructor(ctx) {
      this.ctx = ctx;
    }

    drawGear(x, y, outerR, teeth, rotation, fill, stroke, holeR) {
      const ctx = this.ctx;
      const innerR = outerR * 0.82;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.beginPath();
      const step = (Math.PI * 2) / teeth;
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step;
        const a1 = a0 + step * 0.22;
        const a2 = a0 + step * 0.42;
        const a3 = a0 + step * 0.68;
        if (i === 0) {
          ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        } else {
          ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        }
        ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
        ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
        ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      // Center ring cutout
      ctx.beginPath();
      ctx.arc(0, 0, holeR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(7, 20, 28, 0.72)';
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    render(game) {
      const ctx = this.ctx;
      const w = game.width;
      const h = game.height;
      const railY = game.railY;
      const waterY = game.waterY;
      const time = game.elapsed;

      ctx.save();
      if (game.shakeTime > 0) {
        const mag = game.shakeIntensity * (game.shakeTime / 0.28);
        ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
      }

      // 1. Deep chamber sky / upper hall
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#0f2c38');
      bgGrad.addColorStop(0.22, '#0b222e');
      bgGrad.addColorStop(0.6, '#071822');
      bgGrad.addColorStop(1, '#040b11');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Parallax background clockwork gears
      this.drawGear(w * 0.14, h * 0.62, Math.min(w, h) * 0.2, 16, time * 0.08, 'rgba(212, 166, 87, 0.045)', 'rgba(212, 166, 87, 0.11)', Math.min(w, h) * 0.06);
      this.drawGear(w * 0.86, h * 0.48, Math.min(w, h) * 0.17, 14, -time * 0.11, 'rgba(212, 166, 87, 0.045)', 'rgba(212, 166, 87, 0.11)', Math.min(w, h) * 0.05);
      this.drawGear(w * 0.72, h * 0.82, Math.min(w, h) * 0.12, 12, time * 0.16, 'rgba(75, 228, 224, 0.035)', 'rgba(75, 228, 224, 0.09)', Math.min(w, h) * 0.035);

      // 3. Diegetic central Clepsydra water-clock dial
      this.drawClepsydraDial(w * 0.5, h * 0.56, Math.min(w, h) * 0.23, game.timeRatio, game.freezeTimer > 0, time);

      // 4. Underwater caustic shafts
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const baseX = w * (0.18 + i * 0.22) + Math.sin(time * 0.35 + i * 1.9) * 28;
        const rayGrad = ctx.createLinearGradient(baseX, waterY, baseX + 60, h);
        rayGrad.addColorStop(0, 'rgba(75, 228, 224, 0.09)');
        rayGrad.addColorStop(0.65, 'rgba(75, 228, 224, 0.025)');
        rayGrad.addColorStop(1, 'rgba(75, 228, 224, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(baseX - 36, waterY);
        ctx.lineTo(baseX + 36, waterY);
        ctx.lineTo(baseX + 125, h);
        ctx.lineTo(baseX - 5, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 5. Ambient bubbles
      for (const b of game.bubbles) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(170, 246, 245, ${b.alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 6. Water surface wave
      this.drawWaterSurface(w, waterY, time, game.freezeTimer > 0);

      // 7. Targets
      for (const t of game.targets) {
        this.drawTarget(t, time);
      }

      // 8. Top brass rail
      this.drawRail(w, railY);

      // 9. Harpoon line + aim preview + head + caught target
      this.drawHarpoon(game, time);

      // 10. Carriage turret
      this.drawCarriage(game.carriageX, railY, game.harpoon.angle, game.freezeTimer > 0);

      // 11. Particles
      for (const p of game.particles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 12. Floating score/time popups
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const ft of game.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = ft.alpha;
        ctx.font = `800 ${Math.round(16 * ft.scale)}px "Segoe UI", system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    }

    drawClepsydraDial(cx, cy, r, ratio, frozen, time) {
      const ctx = this.ctx;
      ctx.save();

      // Outer brass ring
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = frozen ? 'rgba(160, 240, 255, 0.35)' : 'rgba(212, 166, 87, 0.22)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Tick marks
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
        ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
        ctx.strokeStyle = 'rgba(242, 207, 131, 0.2)';
        ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
        ctx.stroke();
      }

      // Clipped draining water level inside dial
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
      ctx.clip();

      const fillTop = cy + r - ratio * (r * 2);
      const waveAmp = 4;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy + r + 10);
      for (let x = cx - r; x <= cx + r; x += 12) {
        const y = fillTop + Math.sin(x * 0.045 + time * 2.2) * waveAmp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(cx + r, cy + r + 10);
      ctx.closePath();
      ctx.fillStyle = frozen
        ? 'rgba(140, 238, 255, 0.14)'
        : ratio < 0.25
          ? 'rgba(226, 88, 88, 0.14)'
          : 'rgba(75, 228, 224, 0.09)';
      ctx.fill();
      ctx.restore();

      // Rotating clock hand reflecting time ratio
      const handAngle = -Math.PI / 2 + (1 - ratio) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(handAngle) * (r * 0.72), cy + Math.sin(handAngle) * (r * 0.72));
      ctx.strokeStyle = frozen ? 'rgba(190, 250, 255, 0.4)' : 'rgba(212, 166, 87, 0.25)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.restore();
    }

    drawWaterSurface(w, waterY, time, frozen) {
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      for (let x = 0; x <= w; x += 22) {
        const y = waterY + Math.sin(x * 0.018 + time * 1.9) * 3.5 + Math.cos(x * 0.035 - time * 1.3) * 1.8;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = frozen ? 'rgba(190, 250, 255, 0.65)' : 'rgba(75, 228, 224, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    drawRail(w, railY) {
      const ctx = this.ctx;
      const railGrad = ctx.createLinearGradient(0, railY - 7, 0, railY + 7);
      railGrad.addColorStop(0, '#f2cf83');
      railGrad.addColorStop(0.5, '#9d722c');
      railGrad.addColorStop(1, '#4c3412');
      ctx.fillStyle = railGrad;
      ctx.fillRect(28, railY - 5, w - 56, 10);

      // End caps
      ctx.beginPath();
      ctx.arc(28, railY, 9, 0, Math.PI * 2);
      ctx.arc(w - 28, railY, 9, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.brass;
      ctx.fill();
      ctx.strokeStyle = COLORS.brassBright;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    drawCarriage(x, y, angle, frozen) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(x, y);

      // Brass dome hull
      ctx.beginPath();
      ctx.arc(0, 0, 20, Math.PI, 0, false);
      ctx.lineTo(24, 10);
      ctx.lineTo(-24, 10);
      ctx.closePath();
      const grad = ctx.createLinearGradient(-20, -18, 20, 12);
      grad.addColorStop(0, '#f2cf83');
      grad.addColorStop(0.6, '#b58435');
      grad.addColorStop(1, '#614317');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#ffe5a8';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glowing core viewport
      ctx.beginPath();
      ctx.arc(0, -1, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = frozen ? '#d8fbff' : COLORS.aether;
      ctx.fill();

      // Aiming barrel
      ctx.rotate(angle);
      ctx.fillStyle = '#3b2c15';
      ctx.fillRect(8, -5, 22, 10);
      ctx.strokeStyle = COLORS.brassBright;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(8, -5, 22, 10);

      ctx.restore();
    }

    drawHarpoon(game, time) {
      const ctx = this.ctx;
      const ox = game.carriageX;
      const oy = game.railY;
      const h = game.harpoon;

      // Subtle dashed aim sightline while idle
      if (h.state === 'idle' && game.mode === 'playing') {
        ctx.save();
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(ox + Math.cos(h.angle) * 32, oy + Math.sin(h.angle) * 32);
        ctx.lineTo(ox + Math.cos(h.angle) * 190, oy + Math.sin(h.angle) * 190);
        ctx.strokeStyle = 'rgba(242, 207, 131, 0.35)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }

      // Chain tether
      if (h.length > h.baseLength) {
        const dx = h.tipX - ox;
        const dy = h.tipY - oy;
        const dist = Math.hypot(dx, dy);
        const linkSpacing = 12;
        const steps = Math.floor(dist / linkSpacing);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(h.tipX, h.tipY);
        ctx.strokeStyle = h.boosting ? COLORS.aetherBright : COLORS.brass;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        for (let i = 2; i < steps; i++) {
          const t = i / steps;
          const lx = ox + dx * t;
          const ly = oy + dy * t;
          ctx.beginPath();
          ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = h.boosting ? COLORS.aether : COLORS.brassBright;
          ctx.fill();
        }
        ctx.restore();
      }

      // Harpoon barbed head
      ctx.save();
      ctx.translate(h.tipX, h.tipY);
      ctx.rotate(h.angle);
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fillStyle = COLORS.brassBright;
      ctx.fill();
      ctx.strokeStyle = '#4f3712';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Draw caught target at the tip
      if (h.caughtTarget) {
        this.drawTarget(h.caughtTarget, time);
      }
    }

    drawTarget(t, time) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(t.x, t.y);

      // Soft ambient glow
      const glowGrad = ctx.createRadialGradient(0, 0, t.radius * 0.2, 0, 0, t.radius * 1.9);
      glowGrad.addColorStop(0, t.glow);
      glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius * 1.9, 0, Math.PI * 2);
      ctx.fill();

      if (t.id === 'ampoule') {
        ctx.rotate(Math.sin(time * 2 + t.phase) * 0.14);
        // Glass vial
        ctx.beginPath();
        ctx.moveTo(0, -t.radius);
        ctx.bezierCurveTo(t.radius, -t.radius * 0.2, t.radius, t.radius * 0.95, 0, t.radius);
        ctx.bezierCurveTo(-t.radius, t.radius * 0.95, -t.radius, -t.radius * 0.2, 0, -t.radius);
        ctx.fillStyle = 'rgba(75, 228, 224, 0.28)';
        ctx.fill();
        ctx.strokeStyle = COLORS.aetherBright;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner glowing droplet
        ctx.beginPath();
        ctx.arc(0, 4, t.radius * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.aether;
        ctx.fill();

        // Brass cap
        ctx.fillStyle = COLORS.brass;
        ctx.fillRect(-6, -t.radius - 4, 12, 6);
      } else if (t.id === 'gearSmall' || t.id === 'gearLarge') {
        ctx.restore();
        this.drawGear(
          t.x,
          t.y,
          t.radius,
          t.id === 'gearLarge' ? 10 : 8,
          t.rotation,
          t.color,
          '#ffe6a8',
          t.radius * 0.34
        );
        return;
      } else if (t.id === 'pendulum') {
        ctx.rotate(time * 1.8 + t.phase);
        // Diamond chronos core
        ctx.beginPath();
        ctx.moveTo(0, -t.radius - 3);
        ctx.lineTo(t.radius, 0);
        ctx.lineTo(0, t.radius + 3);
        ctx.lineTo(-t.radius, 0);
        ctx.closePath();
        ctx.fillStyle = '#fff2aa';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.aether;
        ctx.fill();
      } else if (t.id === 'mine') {
        ctx.rotate(t.rotation * 0.5);
        // Spikes
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (t.radius - 4), Math.sin(a) * (t.radius - 4));
          ctx.lineTo(Math.cos(a) * (t.radius + 7), Math.sin(a) * (t.radius + 7));
          ctx.strokeStyle = '#b93838';
          ctx.lineWidth = 3.2;
          ctx.stroke();
        }
        // Obsidian shell
        ctx.beginPath();
        ctx.arc(0, 0, t.radius - 2, 0, Math.PI * 2);
        ctx.fillStyle = '#1c242b';
        ctx.fill();
        ctx.strokeStyle = COLORS.danger;
        ctx.lineWidth = 2;
        ctx.stroke();
        // Warning core pulse
        const pulse = 0.55 + Math.sin(time * 6 + t.phase) * 0.35;
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 88, 88, ${pulse})`;
        ctx.fill();
      }

      ctx.restore();
    }
  }

  HC.Renderer = Renderer;
})(window);
