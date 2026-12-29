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

      // 1. Fantasy twilight-azure sky-sea backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#12304c');
      bgGrad.addColorStop(0.28, '#1e4b6d');
      bgGrad.addColorStop(0.58, '#2d6178');
      bgGrad.addColorStop(0.84, '#1b354b');
      bgGrad.addColorStop(1, '#0c1b2c');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Warm horizon sun glow behind the cloud dock
      const sunGrad = ctx.createRadialGradient(w * 0.5, h * 0.24, 18, w * 0.5, h * 0.24, Math.max(w, h) * 0.6);
      sunGrad.addColorStop(0, 'rgba(255, 224, 150, 0.34)');
      sunGrad.addColorStop(0.35, 'rgba(242, 184, 114, 0.14)');
      sunGrad.addColorStop(1, 'rgba(18, 48, 76, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Distant drifting sky-whales gliding through the clouds
      this.drawSkyWhale(w, h, time, 0.66, 0.19, 1, 0.018, 0.34);
      this.drawSkyWhale(w, h, time + 18, 0.44, 0.13, -1, 0.012, 0.22);

      // 3. Layered parallax animated cloud banks (mid-depth warm tint + lower banks)
      this.drawCloudLayer(w, h, h * 0.56, 32, 0.007, time + 11, 'rgba(255, 224, 185, 0.08)', 6);
      this.drawCloudLayer(w, h, h * 0.78, 34, 0.015, time, 'rgba(218, 232, 245, 0.16)', 7);
      this.drawCloudLayer(w, h, h * 0.89, 44, 0.026, time + 5, 'rgba(235, 242, 250, 0.2)', 8);

      // 4. Floating sky-dock platforms & moored water-clock towers
      this.drawFloatingPlatform(w * 0.14, h * 0.46 + Math.sin(time * 0.7) * 5, Math.min(w * 0.16, 150), 22, time, true);
      this.drawFloatingPlatform(w * 0.86, h * 0.42 + Math.sin(time * 0.6 + 1.7) * 6, Math.min(w * 0.16, 150), 22, time + 1.5, true);
      this.drawFloatingPlatform(w * 0.18, h * 0.74 + Math.sin(time * 0.8 + 0.8) * 4, Math.min(w * 0.13, 120), 18, time + 3, false);
      this.drawFloatingPlatform(w * 0.82, h * 0.72 + Math.sin(time * 0.75 + 2.5) * 4, Math.min(w * 0.13, 120), 18, time + 4, false);

      // 5. Glowing magical clockwork machinery (auras + rotating gears + astrolabe ring)
      this.drawMachineryGlow(w * 0.14, h * 0.62, Math.min(w, h) * 0.22, time, 'rgba(242, 207, 131, 0.14)');
      this.drawMachineryGlow(w * 0.86, h * 0.54, Math.min(w, h) * 0.2, time + 1.4, 'rgba(75, 228, 224, 0.14)');
      this.drawMachineryGlow(w * 0.5, h * 0.56, Math.min(w, h) * 0.26, time + 0.7, game.freezeTimer > 0 ? 'rgba(180, 248, 255, 0.2)' : 'rgba(75, 228, 224, 0.13)');

      this.drawGear(w * 0.14, h * 0.62, Math.min(w, h) * 0.18, 16, time * 0.09, 'rgba(212, 166, 87, 0.075)', 'rgba(242, 207, 131, 0.24)', Math.min(w, h) * 0.055);
      this.drawGear(w * 0.86, h * 0.54, Math.min(w, h) * 0.16, 14, -time * 0.11, 'rgba(212, 166, 87, 0.075)', 'rgba(242, 207, 131, 0.24)', Math.min(w, h) * 0.048);
      this.drawGear(w * 0.72, h * 0.82, Math.min(w, h) * 0.11, 12, time * 0.16, 'rgba(75, 228, 224, 0.065)', 'rgba(75, 228, 224, 0.22)', Math.min(w, h) * 0.032);
      this.drawAstrolabeRing(w * 0.5, h * 0.56, Math.min(w, h) * 0.275, time, game.freezeTimer > 0);

      // 6. Diegetic central Clepsydra water-clock dial (smoothly rising/falling water level)
      this.drawClepsydraDial(w * 0.5, h * 0.56, Math.min(w, h) * 0.225, game.displayTimeRatio ?? game.timeRatio, game.freezeTimer > 0, time);

      // 7. Ambient twinkling sky motes & golden embers across the whole scene
      this.drawAmbientMotes(w, h, time, 28);

      // 7. Sunbeam & aether light shafts through the cloud dock
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const baseX = w * (0.18 + i * 0.22) + Math.sin(time * 0.35 + i * 1.9) * 28;
        const rayGrad = ctx.createLinearGradient(baseX, waterY - 40, baseX + 70, h);
        rayGrad.addColorStop(0, 'rgba(255, 232, 175, 0.12)');
        rayGrad.addColorStop(0.55, 'rgba(75, 228, 224, 0.045)');
        rayGrad.addColorStop(1, 'rgba(75, 228, 224, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(baseX - 38, waterY - 30);
        ctx.lineTo(baseX + 38, waterY - 30);
        ctx.lineTo(baseX + 135, h);
        ctx.lineTo(baseX - 8, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 8. Luminous rising aether droplets / sky motes
      for (const b of game.bubbles) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(210, 250, 255, ${b.alpha})`;
        ctx.fillStyle = `rgba(255, 236, 179, ${b.alpha * 0.25})`;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 9. Cloud-tide / aether current horizon separating the upper rail dock from the sky-harbor
      this.drawWaterSurface(w, waterY, time, game.freezeTimer > 0);

      // 7. Targets
      for (const t of game.targets) {
        this.drawTarget(t, time);
      }

      // 10. Top brass rail, polarity blocks, magical bridge, vessel-linked gates & dock mechanisms
      this.drawRail(w, railY);
      if (game.polarityBlocks) {
        this.drawPolarityBridge(game.polarityBlocks, game.bridgeProgress || 0, time);
        for (const b of game.polarityBlocks) {
          const near = game.mode === 'playing' && game.player && Math.abs(game.player.x - b.x) <= 44;
          this.drawPolarityBlock(b, time, near);
        }
      }
      if (game.gates) {
        const siphon = game.mechanisms ? game.mechanisms.find((m) => m.type === 'siphon') : null;
        for (const g of game.gates) {
          this.drawGate(g, siphon, time);
        }
      }
      if (game.mechanisms) {
        for (const m of game.mechanisms) {
          const near = game.mode === 'playing' && game.player && Math.abs(game.player.x - m.x) <= m.radius + 16;
          this.drawDockMechanism(m, time, near);
        }
      }

      // 9. Harpoon line + aim preview + head + caught target
      this.drawHarpoon(game, time);

      // 11. Carriage turret, controllable sky-dock character & snapping winch cables
      this.drawCarriage(game.carriageX, railY, game.harpoon.angle, game.freezeTimer > 0);
      if (game.player) {
        this.drawCharacter(game.player, time);
      }
      if (game.cables) {
        for (const c of game.cables) {
          this.drawSnappingCable(c, time);
        }
      }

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

    drawCloudLayer(w, h, baseY, puffRadius, speed, time, color, count) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = color;
      const span = w + puffRadius * 8;
      for (let i = 0; i < count; i++) {
        const rawX = ((i / count) * span + time * speed * 100) % span;
        const cx = rawX - puffRadius * 4;
        const cy = baseY + Math.sin(i * 2.1 + time * 0.25) * 10;
        ctx.beginPath();
        ctx.arc(cx, cy, puffRadius * 1.15, 0, Math.PI * 2);
        ctx.arc(cx + puffRadius * 0.9, cy + 6, puffRadius * 0.85, 0, Math.PI * 2);
        ctx.arc(cx - puffRadius * 0.85, cy + 8, puffRadius * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawSkyWhale(w, h, time, yRatio, scaleFactor, dir, speed, opacity) {
      const ctx = this.ctx;
      const size = Math.min(w, h) * scaleFactor;
      const span = w + size * 2.6;
      const travel = (time * speed * w) % span;
      const cx = dir > 0 ? travel - size * 1.3 : w + size * 1.3 - travel;
      const cy = h * yRatio + Math.sin(time * 0.55 + yRatio * 10) * 16;
      const tailWag = Math.sin(time * 1.6) * size * 0.14;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(dir, 1);
      ctx.globalAlpha = opacity;

      // Whale body silhouette
      ctx.fillStyle = '#0e2438';
      ctx.beginPath();
      ctx.moveTo(size * 0.72, 0);
      ctx.bezierCurveTo(size * 0.55, -size * 0.28, -size * 0.18, -size * 0.26, -size * 0.72, tailWag * 0.45);
      // Fluke tail
      ctx.lineTo(-size * 0.96, -size * 0.22 + tailWag);
      ctx.lineTo(-size * 0.84, tailWag * 0.65);
      ctx.lineTo(-size * 0.96, size * 0.24 + tailWag);
      ctx.lineTo(-size * 0.7, size * 0.08 + tailWag * 0.4);
      // Belly
      ctx.bezierCurveTo(-size * 0.16, size * 0.24, size * 0.48, size * 0.26, size * 0.72, 0);
      ctx.closePath();
      ctx.fill();

      // Pectoral wing-fin
      ctx.beginPath();
      ctx.moveTo(size * 0.18, size * 0.12);
      ctx.quadraticCurveTo(-size * 0.02, size * 0.44, -size * 0.24, size * 0.28);
      ctx.quadraticCurveTo(-size * 0.06, size * 0.2, size * 0.04, size * 0.12);
      ctx.closePath();
      ctx.fill();

      // Glowing arcane whale runes along the flank
      ctx.fillStyle = COLORS.aether;
      for (let i = 0; i < 4; i++) {
        const rx = size * (0.28 - i * 0.18);
        const ry = Math.sin(i * 0.9) * size * 0.04;
        ctx.beginPath();
        ctx.arc(rx, ry, Math.max(2, size * 0.022), 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle lantern eye
      ctx.fillStyle = COLORS.gold;
      ctx.beginPath();
      ctx.arc(size * 0.46, -size * 0.04, Math.max(2, size * 0.022), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawFloatingPlatform(x, y, width, height, time, hasWaterClock) {
      const ctx = this.ctx;
      const hw = width * 0.5;
      ctx.save();
      ctx.translate(x, y);

      // Hanging mooring chains & glowing aether crystals underneath
      ctx.strokeStyle = 'rgba(212, 166, 87, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-hw * 0.6, height);
      ctx.lineTo(-hw * 0.4, height + 42);
      ctx.moveTo(hw * 0.6, height);
      ctx.lineTo(hw * 0.4, height + 42);
      ctx.stroke();

      // Underside rocky / brass hull
      ctx.beginPath();
      ctx.moveTo(-hw * 0.9, height * 0.4);
      ctx.lineTo(hw * 0.9, height * 0.4);
      ctx.lineTo(hw * 0.55, height * 1.6);
      ctx.lineTo(0, height * 2.1);
      ctx.lineTo(-hw * 0.55, height * 1.6);
      ctx.closePath();
      ctx.fillStyle = 'rgba(18, 34, 48, 0.68)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 166, 87, 0.25)';
      ctx.stroke();

      // Glowing levitation rune crystal under the platform
      const pulse = 0.45 + Math.sin(time * 2.2) * 0.25;
      ctx.fillStyle = `rgba(75, 228, 224, ${pulse})`;
      ctx.beginPath();
      ctx.arc(0, height * 1.55, 5, 0, Math.PI * 2);
      ctx.fill();

      // Timber & brass dock deck
      ctx.fillStyle = 'rgba(122, 82, 42, 0.72)';
      ctx.fillRect(-hw, 0, width, height * 0.55);
      ctx.strokeStyle = 'rgba(242, 207, 131, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-hw, 0, width, height * 0.55);

      // Optional mini water-clock tower pouring luminous water
      if (hasWaterClock) {
        const tw = 16;
        const th = 38;
        ctx.fillStyle = 'rgba(75, 228, 224, 0.18)';
        ctx.strokeStyle = 'rgba(242, 207, 131, 0.4)';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-tw / 2, -th, tw, th);
        ctx.strokeRect(-tw / 2, -th, tw, th);

        // Glowing water level inside mini tower
        const level = 0.45 + Math.sin(time * 1.2) * 0.15;
        ctx.fillStyle = 'rgba(75, 228, 224, 0.42)';
        ctx.fillRect(-tw / 2 + 2, -th * level, tw - 4, th * level - 2);

        // Cap & lantern
        ctx.fillStyle = 'rgba(212, 166, 87, 0.65)';
        ctx.fillRect(-tw / 2 - 3, -th - 5, tw + 6, 5);

        // Flowing glowing waterfall ribbon into the cloud sea
        const fallX = hw * 0.3;
        const fallTop = height * 0.55;
        const fallLen = 96;
        const wfGrad = ctx.createLinearGradient(fallX, fallTop, fallX, fallTop + fallLen);
        wfGrad.addColorStop(0, 'rgba(130, 244, 245, 0.55)');
        wfGrad.addColorStop(0.6, 'rgba(75, 228, 224, 0.28)');
        wfGrad.addColorStop(1, 'rgba(75, 228, 224, 0)');
        ctx.fillStyle = wfGrad;
        ctx.fillRect(fallX - 5, fallTop, 10, fallLen);

        ctx.strokeStyle = 'rgba(220, 255, 255, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([8, 9]);
        ctx.lineDashOffset = -time * 48;
        ctx.beginPath();
        ctx.moveTo(fallX - 2, fallTop);
        ctx.lineTo(fallX - 2, fallTop + fallLen);
        ctx.stroke();
        ctx.setLineDashOffset = -time * 36 + 5;
        ctx.beginPath();
        ctx.moveTo(fallX + 2.5, fallTop);
        ctx.lineTo(fallX + 2.5, fallTop + fallLen);
        ctx.stroke();
        ctx.setLineDash([]);

        // Shimmering mist puff at waterfall base
        const mistR = 11 + Math.sin(time * 3.1) * 3;
        ctx.fillStyle = 'rgba(190, 250, 255, 0.22)';
        ctx.beginPath();
        ctx.arc(fallX, fallTop + fallLen - 6, mistR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    drawMachineryGlow(cx, cy, radius, time, color) {
      const ctx = this.ctx;
      const pulse = 0.78 + Math.sin(time * 1.9) * 0.22;
      const r = radius * pulse;
      ctx.save();
      const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawAmbientMotes(w, h, time, count) {
      const ctx = this.ctx;
      ctx.save();
      for (let i = 0; i < count; i++) {
        const seed = i * 1.6180339;
        const px = ((seed * 419.2 + time * (8 + (i % 5) * 3)) % (w + 40)) - 20;
        const py = ((seed * 271.7 - time * (6 + (i % 4) * 2.5)) % (h + 40) + (h + 40)) % (h + 40) - 20;
        const twinkle = 0.28 + (Math.sin(time * (1.5 + (i % 3) * 0.8) + i * 2.3) * 0.5 + 0.5) * 0.55;
        const r = 1.2 + (i % 3) * 0.9;
        const isGold = i % 2 === 0;
        ctx.fillStyle = isGold
          ? `rgba(255, 226, 150, ${twinkle})`
          : `rgba(110, 240, 240, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawAstrolabeRing(cx, cy, r, time, frozen) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-time * 0.08);
      ctx.strokeStyle = frozen ? 'rgba(175, 245, 255, 0.25)' : 'rgba(242, 207, 131, 0.18)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbiting arcane runes
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const rx = Math.cos(a) * r;
        const ry = Math.sin(a) * r;
        ctx.fillStyle = frozen ? 'rgba(200, 250, 255, 0.55)' : 'rgba(75, 228, 224, 0.45)';
        ctx.beginPath();
        ctx.arc(rx, ry, 3.8, 0, Math.PI * 2);
        ctx.fill();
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

    drawPolarityBridge(blocks, progress, time) {
      if (!blocks || blocks.length < 2 || progress <= 0.02) return;
      const ctx = this.ctx;
      const [a, b] = blocks;
      const midX = (a.x + b.x) * 0.5;
      const halfSpan = Math.abs(b.x - a.x) * 0.5 * progress;
      const y = a.y - 12;

      ctx.save();
      // Outer arcane aura
      ctx.strokeStyle = `rgba(75, 228, 224, ${0.45 * progress})`;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(midX - halfSpan, y);
      ctx.lineTo(midX + halfSpan, y);
      ctx.stroke();

      // Core shimmering bridge deck
      ctx.strokeStyle = `rgba(255, 244, 198, ${0.9 * progress})`;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(midX - halfSpan, y);
      ctx.lineTo(midX + halfSpan, y);
      ctx.stroke();

      // Dual braided energy arcs above bridge
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 6]);
      ctx.lineDashOffset = -time * 28;
      ctx.strokeStyle = `rgba(110, 244, 244, ${0.72 * progress})`;
      ctx.beginPath();
      ctx.moveTo(midX - halfSpan, y - 5);
      ctx.quadraticCurveTo(midX, y - 16 + Math.sin(time * 4) * 2.5, midX + halfSpan, y - 5);
      ctx.stroke();

      ctx.lineDashOffset = time * 24;
      ctx.strokeStyle = `rgba(255, 224, 140, ${0.58 * progress})`;
      ctx.beginPath();
      ctx.moveTo(midX - halfSpan, y - 5);
      ctx.quadraticCurveTo(midX, y - 11 - Math.sin(time * 4) * 2, midX + halfSpan, y - 5);
      ctx.stroke();
      ctx.setLineDash([]);

      // Shimmering starlight motes dancing along the bridge
      for (let i = 0; i < 4; i++) {
        const t = ((time * 0.45 + i * 0.25) % 1) * 2 - 1;
        const mx = midX + t * halfSpan * 0.9;
        const my = y - 2 + Math.sin(time * 6 + i * 2) * 3;
        ctx.fillStyle = `rgba(255, 250, 220, ${0.75 * progress})`;
        ctx.beginPath();
        ctx.arc(mx, my, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawPolarityBlock(b, time, near) {
      const ctx = this.ctx;
      const isPos = b.polarity === '+';
      const color = isPos ? COLORS.gold : COLORS.aether;
      const glow = isPos ? 'rgba(255, 214, 102, 0.45)' : 'rgba(75, 228, 224, 0.45)';
      const half = b.size * 0.5;

      ctx.save();
      ctx.translate(b.x, b.y - half);

      // Always-visible subtle pulsing rune aura (stronger when paired)
      const pulse = 0.72 + Math.sin(time * 3.4) * 0.28;
      const auraR = b.size * (b.paired ? 1.25 : 0.92) * pulse;
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
      g.addColorStop(0, glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isPos ? 'rgba(78, 56, 18, 0.92)' : 'rgba(14, 52, 66, 0.92)';
      ctx.strokeStyle = color;
      ctx.lineWidth = b.paired ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.roundRect(-half, -half, b.size, b.size, 5);
      ctx.fill();
      ctx.stroke();

      // Crisp inner highlight bevel
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-half + 2.5, -half + 2.5, b.size - 5, b.size - 5, 3);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.polarity, 0, 1);

      if (near && !b.paired) {
        const bob = Math.sin(time * 6) * 2.5;
        ctx.fillStyle = 'rgba(7, 20, 28, 0.88)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(-12, -half - 28 + bob, 24, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eef8f8';
        ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('E', 0, -half - 19 + bob);
      }

      ctx.restore();
    }

    drawGate(g, vessel, time) {
      const ctx = this.ctx;

      // Glowing conduit pipe connecting the vessel to the gate
      if (vessel) {
        ctx.save();
        ctx.strokeStyle = g.open ? 'rgba(75, 228, 224, 0.72)' : 'rgba(212, 166, 87, 0.38)';
        ctx.lineWidth = g.open ? 3 : 2;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = g.open ? -time * 32 : 0;
        ctx.beginPath();
        ctx.moveTo(vessel.x, vessel.y + 4);
        ctx.lineTo(g.x, g.y + 4);
        ctx.stroke();
        ctx.setLineDash([]);

        // Target level marker tick on the connected siphon vessel
        const targetY = vessel.y - 7 - 22 * g.targetRatio;
        ctx.strokeStyle = g.open ? COLORS.aetherBright : COLORS.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vessel.x - 16, targetY);
        ctx.lineTo(vessel.x + 16, targetY);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(g.x, g.y);

      // Gate brass arch
      ctx.strokeStyle = g.open ? COLORS.aetherBright : COLORS.brass;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-18, -4);
      ctx.lineTo(-18, -38);
      ctx.lineTo(18, -38);
      ctx.lineTo(18, -4);
      ctx.stroke();

      // Sliding dual doors (open smoothly based on g.openProgress)
      const slide = g.openProgress * 15;
      ctx.fillStyle = g.open ? 'rgba(75, 228, 224, 0.45)' : 'rgba(92, 66, 26, 0.92)';
      ctx.fillRect(-16, -36, 15 - slide, 31);
      ctx.fillRect(1 + slide, -36, 15 - slide, 31);

      // Status lamp & required target %
      ctx.fillStyle = g.open ? COLORS.aetherBright : COLORS.gold;
      ctx.beginPath();
      ctx.arc(0, -44, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = g.open ? COLORS.aetherBright : COLORS.brassBright;
      const label = g.timedDuration > 0
        ? (g.open ? `${g.openTimer.toFixed(1)}s` : 'E · OPEN')
        : (g.open ? 'OPEN' : `${Math.round(g.targetRatio * 100)}%`);
      ctx.fillText(label, 0, -56);

      ctx.restore();
    }

    drawDockMechanism(m, time, near) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(m.x, m.y);

      if (m.type === 'winch') {
        // Winch-tether brass frame
        ctx.fillStyle = '#4f3817';
        ctx.strokeStyle = m.activeTimer > 0 ? COLORS.brassBright : COLORS.brass;
        ctx.lineWidth = 1.6;
        ctx.fillRect(-16, -26, 32, 22);
        ctx.strokeRect(-16, -26, 32, 22);

        // Spinning winch gear wheel
        ctx.save();
        ctx.translate(0, -16);
        ctx.rotate(m.spinAngle);
        ctx.strokeStyle = m.activeTimer > 0 ? COLORS.gold : COLORS.brassBright;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(9, 0);
        ctx.moveTo(0, -9);
        ctx.lineTo(0, 9);
        ctx.stroke();
        ctx.restore();

        // Cooldown bar
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(-14, 7, 28, 4);
        ctx.fillStyle = m.ready ? COLORS.gold : COLORS.brass;
        ctx.fillRect(-14, 7, 28 * m.fillRatio, 4);
      } else {
        // Water drip siphon glass vessel
        ctx.fillStyle = 'rgba(10, 34, 46, 0.72)';
        ctx.strokeStyle = m.ready ? COLORS.aetherBright : COLORS.brass;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-13, -32, 26, 28, 6);
        ctx.fill();
        ctx.stroke();

        // Smoothly rising/falling cyan water level with animated wave crest
        const level = m.displayLevel ?? m.fillRatio;
        const waterH = 22 * level;
        const topY = -7 - waterH;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-10, -29, 20, 22, 4);
        ctx.clip();
        ctx.beginPath();
        ctx.moveTo(-11, -5);
        for (let wx = -11; wx <= 11; wx += 4) {
          const wy = topY + Math.sin(wx * 0.45 + time * 4.2) * 1.4;
          ctx.lineTo(wx, wy);
        }
        ctx.lineTo(11, -5);
        ctx.closePath();
        ctx.fillStyle = m.ready ? COLORS.aether : 'rgba(75, 228, 224, 0.6)';
        ctx.fill();
        ctx.restore();

        // Falling water drip animation above siphon
        const dripY = -52 + ((time * 42) % 24);
        ctx.fillStyle = COLORS.aetherBright;
        ctx.beginPath();
        ctx.arc(0, dripY, 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Cooldown bar
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(-14, 7, 28, 4);
        ctx.fillStyle = m.ready ? COLORS.aether : '#3b8b96';
        ctx.fillRect(-14, 7, 28 * m.fillRatio, 4);
      }

      // Floating [E] prompt when player is nearby and ready
      if (near && m.ready) {
        const bob = Math.sin(time * 6) * 2.5;
        ctx.fillStyle = 'rgba(7, 20, 28, 0.88)';
        ctx.strokeStyle = m.type === 'winch' ? COLORS.gold : COLORS.aether;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-14, -64 + bob, 28, 20, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eef8f8';
        ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('E', 0, -54 + bob);
      }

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

    drawSnappingCable(c, time) {
      const ctx = this.ctx;
      ctx.save();
      if (c.phase === 'warning') {
        const pulse = 0.35 + (Math.sin(time * 18) * 0.5 + 0.5) * 0.55;
        ctx.strokeStyle = `rgba(255, 98, 88, ${pulse})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(c.x, c.topY);
        ctx.lineTo(c.x, c.bottomY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Warning diamond beacon at rail level
        ctx.fillStyle = `rgba(255, 88, 78, ${0.65 + pulse * 0.35})`;
        ctx.beginPath();
        ctx.moveTo(c.x, c.topY - 12);
        ctx.lineTo(c.x + 9, c.topY - 2);
        ctx.lineTo(c.x, c.topY + 8);
        ctx.lineTo(c.x - 9, c.topY - 2);
        ctx.closePath();
        ctx.fill();
      } else if (c.phase === 'snap') {
        const jitter = (Math.random() * 2 - 1) * 5;
        ctx.strokeStyle = '#ffdf9a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(c.x, c.topY);
        ctx.quadraticCurveTo(c.x + jitter * 2, (c.topY + c.bottomY) * 0.5, c.x - jitter, c.bottomY);
        ctx.stroke();
        ctx.strokeStyle = COLORS.danger;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        const alpha = Math.max(0, c.timer / c.maxTimer);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = COLORS.danger;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(c.x, c.topY);
        ctx.lineTo(c.x + 8, c.topY + 90);
        ctx.moveTo(c.x - 6, c.bottomY - 110);
        ctx.lineTo(c.x, c.bottomY);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawCharacter(player, time) {
      const ctx = this.ctx;
      const isMoving = player.grounded && Math.abs(player.vx) > 20;
      const bob = isMoving ? Math.abs(Math.sin(player.runPhase * 2)) * 2.5 : Math.sin(time * 3) * 1.1;
      const stride = isMoving ? Math.sin(player.runPhase * 2) * 7 : 0;
      const jumpTuck = !player.grounded ? -3.5 : 0;

      ctx.save();
      // Ground contact shadow on rail (shrinks smoothly as player jumps higher)
      const heightOffRail = Math.max(0, (player.groundY ?? player.y) - player.y);
      const shadowScale = Math.max(0.35, 1 - heightOffRail / 120);
      ctx.fillStyle = `rgba(4, 12, 18, ${0.42 * shadowScale})`;
      ctx.beginPath();
      ctx.ellipse(player.x, player.groundY ?? player.y, 12 * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(player.x, player.y);
      ctx.scale(player.facing * player.scaleX, player.scaleY);

      // Fluttering scarf behind the character
      ctx.strokeStyle = COLORS.aether;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -22 - bob);
      const wave = Math.sin(time * 10 + player.runPhase) * 3.5;
      const tailLen = isMoving ? 15 : 10;
      ctx.quadraticCurveTo(-10 - tailLen * 0.4, -20 - bob + wave, -tailLen - 6, -15 - bob + wave * 1.4);
      ctx.stroke();

      // Legs / boots (animated stride or jump tuck)
      ctx.strokeStyle = '#3b2c1e';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-3, -10 - bob);
      ctx.lineTo(-4 - stride, jumpTuck);
      ctx.moveTo(3, -10 - bob);
      ctx.lineTo(4 + stride, jumpTuck);
      ctx.stroke();

      // Brass coat torso
      ctx.fillStyle = '#214c61';
      ctx.strokeStyle = COLORS.brassBright;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-8, -24 - bob, 16, 15, 4);
      ctx.fill();
      ctx.stroke();

      // Arm swing
      ctx.strokeStyle = COLORS.brass;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(2, -20 - bob);
      ctx.lineTo(4 - stride * 0.65, -13 - bob);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#f2d0a4';
      ctx.beginPath();
      ctx.arc(0, -31 - bob, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // Brass aviator cap & glowing cyan goggles
      ctx.fillStyle = '#6f4b23';
      ctx.beginPath();
      ctx.arc(0, -32.5 - bob, 7.8, Math.PI, 0, false);
      ctx.fill();

      ctx.fillStyle = COLORS.aetherBright;
      ctx.beginPath();
      ctx.arc(4, -32 - bob, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.brass;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.restore();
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
