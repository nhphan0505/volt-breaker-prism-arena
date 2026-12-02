// VOLT BREAKER // PRISM ARENA — Porcelain-Ivory, Burnished Brass & Vermilion 2.5D Sprite Renderer
// Renders bold, sculpted, high-contrast mechanical arcade craft with crisp elevation drop shadows:
// Ivory-Turquoise Player Starfighter, Solar-Gold Graze Aura, Brass-Crimson Automaton Boss Titan,
// and ultra-high-contrast dark-rimmed vermilion-white projectiles readable even at 250px scale.

import { clamp, angleBetween } from '../core/arena-physics-and-rng.js';

export class PrismSpriteRenderer {
  renderEnemies(ctx, enemies, clock) {
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive) continue;
      const spec = e.spec;
      const flash = e.hitFlash > 0;

      ctx.save();
      ctx.translate(e.x, e.y);

      // 2.5D Elevation Drop-Shadow on the Art-Deco Prism Deck
      ctx.fillStyle = 'rgba(4, 3, 9, 0.72)';
      ctx.beginPath();
      ctx.ellipse(9, 14, e.radius * 1.1, e.radius * 0.84, 0, 0, Math.PI * 2);
      ctx.fill();

      if (e.stunTimer > 0) {
        ctx.strokeStyle = '#2ef2d6';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (e.type === 'skitter') {
        // Sculpted Obsidian-Brass & Vermilion Twin-Blade Drone
        ctx.rotate(e.angle);
        ctx.fillStyle = '#ff9f1c';
        ctx.beginPath();
        ctx.moveTo(-12, -6);
        ctx.lineTo(-28 - Math.sin(clock * 28 + e.id) * 5, 0);
        ctx.lineTo(-12, 6);
        ctx.closePath();
        ctx.fill();

        const hull = ctx.createLinearGradient(-18, -18, 24, 18);
        hull.addColorStop(0, flash ? '#ffffff' : '#ff6b35');
        hull.addColorStop(0.5, flash ? '#ffffff' : '#8a231c');
        hull.addColorStop(1, '#2e1014');
        ctx.fillStyle = hull;
        ctx.strokeStyle = flash ? '#ffffff' : '#ffd166';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(26, 0);
        ctx.lineTo(5, -11);
        ctx.lineTo(-18, -20);
        ctx.lineTo(-10, -5);
        ctx.lineTo(-16, 0);
        ctx.lineTo(-10, 5);
        ctx.lineTo(-18, 20);
        ctx.lineTo(5, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Blazing vermilion reactor eye
        ctx.fillStyle = '#ff2442';
        ctx.beginPath();
        ctx.arc(5, 0, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(5, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'charger') {
        // Sculpted Ivory-Gold & Crimson Lance Rail-Gunship
        ctx.rotate(e.angle);
        const charging = e.state === 'telegraph' || e.state === 'charging';

        const hull = ctx.createLinearGradient(-22, -20, 32, 20);
        hull.addColorStop(0, flash ? '#ffffff' : '#ff3d63');
        hull.addColorStop(0.55, flash ? '#ffffff' : '#731126');
        hull.addColorStop(1, '#260812');
        ctx.fillStyle = hull;
        ctx.strokeStyle = flash ? '#ffffff' : '#ffd166';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(34, -4);
        ctx.lineTo(10, -9);
        ctx.lineTo(-10, -21);
        ctx.lineTo(-24, -12);
        ctx.lineTo(-14, 0);
        ctx.lineTo(-24, 12);
        ctx.lineTo(-10, 21);
        ctx.lineTo(10, 9);
        ctx.lineTo(34, 4);
        ctx.lineTo(18, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = charging ? '#ffffff' : '#ffd166';
        ctx.beginPath();
        ctx.moveTo(-4, -15);
        ctx.lineTo(10, -7);
        ctx.lineTo(-13, -5);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-4, 15);
        ctx.lineTo(10, 7);
        ctx.lineTo(-13, 5);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = charging ? 4 : 2.6;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(28, 0);
        ctx.stroke();
      } else if (e.type === 'weaver') {
        // Art-Deco Burnished Brass Tesla Obelisk Pylon
        const r = 27;
        const body = ctx.createRadialGradient(-5, -5, 4, 0, 0, r);
        body.addColorStop(0, flash ? '#ffffff' : '#fff0a6');
        body.addColorStop(0.5, flash ? '#ffffff' : '#d48c19');
        body.addColorStop(1, '#4a2b07');
        ctx.fillStyle = body;
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = -Math.PI * 0.5 + (k * Math.PI) / 3;
          const rad = k % 2 === 0 ? r : r * 0.74;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.rotate(e.spin);
        ctx.strokeStyle = '#fff9db';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI * 2) / 3;
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
        }
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'turret') {
        // Heavy Sculpted Bronze-Iron Octagonal Gun Platform
        ctx.save();
        ctx.rotate(e.spin);
        const body = ctx.createRadialGradient(-6, -6, 5, 0, 0, 30);
        body.addColorStop(0, flash ? '#ffffff' : '#e07a5f');
        body.addColorStop(0.52, flash ? '#ffffff' : '#7a201b');
        body.addColorStop(1, '#2b0d0e');
        ctx.fillStyle = body;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const rad = k % 2 === 0 ? 30 : 25;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#ff2442';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.rotate(e.angle);
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 4.4;
        const barrelAngles = [-0.34, 0, 0.34];
        for (let b = 0; b < barrelAngles.length; b++) {
          const ba = barrelAngles[b];
          ctx.beginPath();
          ctx.moveTo(Math.cos(ba) * 8, Math.sin(ba) * 8);
          ctx.lineTo(Math.cos(ba) * 32, Math.sin(ba) * 32);
          ctx.stroke();
        }
        ctx.fillStyle = '#ff2442';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'mine') {
        // Sculpted Crimson-Brass 8-Spike Nova Bomb
        ctx.rotate(e.spin);
        const body = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
        body.addColorStop(0, '#ffffff');
        body.addColorStop(0.38, flash ? '#ffffff' : '#ff2442');
        body.addColorStop(0.75, '#7a1126');
        body.addColorStop(1, '#2e0812');
        ctx.fillStyle = body;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let k = 0; k < 16; k++) {
          const a = (k * Math.PI) / 8;
          const r = k % 2 === 0 ? 28 : 14;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const pulse = 7.2 + Math.sin(clock * 14) * 2.2;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'splitter') {
        // Armored Bronze-Crimson Juggernaut with Gleaming Jade-Emerald Crystal Riot Shield
        ctx.rotate(e.angle);
        const hull = ctx.createLinearGradient(-24, -22, 26, 22);
        hull.addColorStop(0, flash ? '#ffffff' : '#d96b38');
        hull.addColorStop(0.55, flash ? '#ffffff' : '#6e2316');
        hull.addColorStop(1, '#290d0a');
        ctx.fillStyle = hull;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(26, 0);
        ctx.lineTo(4, -22);
        ctx.lineTo(-24, -13);
        ctx.lineTo(-16, 0);
        ctx.lineTo(-24, 13);
        ctx.lineTo(4, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(-8, 0, 6.8, 0, Math.PI * 2);
        ctx.fill();

        if (e.stunTimer <= 0) {
          ctx.strokeStyle = 'rgba(46, 242, 168, 0.44)';
          ctx.lineWidth = 14;
          ctx.shadowColor = '#2ef2a8';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(0, 0, 33, -spec.shieldArcRad * 0.5, spec.shieldArcRad * 0.5);
          ctx.stroke();

          ctx.strokeStyle = '#2ef2a8';
          ctx.lineWidth = 6;
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 33, -spec.shieldArcRad * 0.42, spec.shieldArcRad * 0.42);
          ctx.stroke();
        }
      }

      ctx.restore();

      if (e.hp < e.maxHp) {
        const bw = 44;
        const ratio = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(10, 9, 16, 0.94)';
        ctx.fillRect(e.x - bw * 0.5, e.y - e.radius - 15, bw, 6);
        ctx.fillStyle = '#ff2442';
        ctx.fillRect(e.x - bw * 0.5, e.y - e.radius - 15, bw * ratio, 6);
      }
    }
  }

  renderBoss(ctx, boss, clock) {
    const flash = boss.hitFlash > 0;
    const bossR = boss.radius;

    // 1. Burnished Gold Power Conduits to Orbiting Shield-Turrets
    ctx.save();
    for (let i = 0; i < boss.pylons.length; i++) {
      const p = boss.pylons[i];
      if (!p.alive) continue;
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.34)';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#ffb703';
      ctx.shadowBlur = 14;
      ctx.setLineDash([14, 7]);
      ctx.lineDashOffset = -clock * 85;
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Massive Art-Deco Burnished-Brass, Obsidian & Vermilion Boss Automaton
    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Commanding 2.5D Elevation Shadow
    ctx.fillStyle = 'rgba(3, 2, 8, 0.78)';
    ctx.beginPath();
    ctx.ellipse(18, 24, bossR * 1.24, bossR * 1.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm crimson-gold reactor radiance on deck
    const auraGrad = ctx.createRadialGradient(0, 0, bossR * 0.35, 0, 0, bossR * 2.1);
    auraGrad.addColorStop(0, 'rgba(255, 36, 66, 0.42)');
    auraGrad.addColorStop(0.55, 'rgba(255, 183, 3, 0.16)');
    auraGrad.addColorStop(1, 'rgba(255, 36, 66, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, bossR * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Outer Golden Astrolabe Containment Ring
    ctx.save();
    ctx.rotate(clock * 0.65);
    ctx.strokeStyle = boss.exposedMultiplier > 1 ? '#2ef2d6' : '#ffd166';
    ctx.lineWidth = 4.6;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 16;
    ctx.setLineDash([34, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, bossR + 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 4 Sculpted Art-Deco Armored Wing Bastions (Bronze-Crimson & Gold Trim)
    ctx.save();
    ctx.rotate(boss.innerSpin * 0.32);
    for (let w = 0; w < 4; w++) {
      ctx.save();
      ctx.rotate((w * Math.PI) / 2);
      const wingGrad = ctx.createLinearGradient(bossR * 0.5, -28, bossR + 32, 28);
      wingGrad.addColorStop(0, flash ? '#ffffff' : '#d49a3a');
      wingGrad.addColorStop(0.45, flash ? '#ffffff' : '#731426');
      wingGrad.addColorStop(1, '#2b0912');
      ctx.fillStyle = wingGrad;
      ctx.strokeStyle = flash ? '#ffffff' : '#ffd166';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(bossR * 0.62, -30);
      ctx.lineTo(bossR + 32, -17);
      ctx.lineTo(bossR + 20, 0);
      ctx.lineTo(bossR + 32, 17);
      ctx.lineTo(bossR * 0.62, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ff2442';
      ctx.beginPath();
      ctx.moveTo(bossR * 0.74, -11);
      ctx.lineTo(bossR + 15, 0);
      ctx.lineTo(bossR * 0.74, 11);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Main Layered Obsidian-Bronze Octagonal Fortress Body
    const hullGrad = ctx.createRadialGradient(-18, -18, 16, 0, 0, bossR);
    hullGrad.addColorStop(0, flash ? '#ffffff' : '#a8223d');
    hullGrad.addColorStop(0.48, flash ? '#ffd1dc' : '#4a1222');
    hullGrad.addColorStop(1, '#1c0912');
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = flash ? '#ffffff' : '#ffd166';
    ctx.lineWidth = 5.2;
    ctx.shadowColor = '#ff2442';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + Math.PI / 8;
      const rad = k % 2 === 0 ? bossR : bossR * 0.9;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Burnished Brass Cathedral Armor Ribs & Rivets
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.8;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (bossR * 0.42), Math.sin(a) * (bossR * 0.42));
      ctx.lineTo(Math.cos(a) * (bossR * 0.88), Math.sin(a) * (bossR * 0.88));
      ctx.stroke();
    }
    ctx.restore();

    // Counter-Rotating Burnished Gold Hex-Astrolabe Shield
    ctx.save();
    ctx.rotate(-boss.innerSpin * 0.95);
    const hexGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, bossR * 0.62);
    hexGrad.addColorStop(0, 'rgba(255, 224, 102, 0.58)');
    hexGrad.addColorStop(1, 'rgba(212, 140, 25, 0.24)');
    ctx.fillStyle = hexGrad;
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const px = Math.cos(a) * (bossR * 0.62);
      const py = Math.sin(a) * (bossR * 0.62);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Inner Stained-Glass Vermilion Core Diamond
    ctx.save();
    ctx.rotate(boss.innerSpin * 1.4);
    ctx.fillStyle = '#ff2442';
    ctx.strokeStyle = '#fff5cc';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const px = Math.cos(a) * (bossR * 0.39);
      const py = Math.sin(a) * (bossR * 0.39);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Blazing White-Hot Reactor Eye
    const coreR = 20 + Math.sin(clock * 12) * 3;
    const eyeGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, coreR * 2.0);
    eyeGrad.addColorStop(0, '#ffffff');
    eyeGrad.addColorStop(0.45, '#ffe066');
    eyeGrad.addColorStop(1, 'rgba(255, 36, 66, 0)');
    ctx.fillStyle = eyeGrad;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 2.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Large Orbiting Sculpted Brass Turret Pylons
    for (let i = 0; i < boss.pylons.length; i++) {
      const p = boss.pylons[i];
      if (!p.alive) continue;
      const hpRatio = clamp(p.hp / Math.max(1, p.maxHp), 0, 1);

      ctx.save();
      ctx.translate(p.x, p.y);

      ctx.fillStyle = 'rgba(3, 2, 8, 0.72)';
      ctx.beginPath();
      ctx.ellipse(9, 13, p.radius * 1.1, p.radius * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 224, 102, 0.32)';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * hpRatio);
      ctx.stroke();

      ctx.rotate(p.angle + Math.PI * 0.5);
      const pGrad = ctx.createRadialGradient(-4, -4, 3, 0, 0, p.radius);
      pGrad.addColorStop(0, p.hitFlash > 0 ? '#ffffff' : '#fff0a6');
      pGrad.addColorStop(0.55, p.hitFlash > 0 ? '#ffffff' : '#c97b12');
      pGrad.addColorStop(1, '#472506');
      ctx.fillStyle = pGrad;
      ctx.strokeStyle = p.hitFlash > 0 ? '#ffffff' : '#ffe066';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(0, -p.radius);
      ctx.lineTo(p.radius * 0.9, 0);
      ctx.lineTo(0, p.radius * 0.85);
      ctx.lineTo(-p.radius * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  renderCrystals(ctx, crystals) {
    for (let i = 0; i < crystals.length; i++) {
      const c = crystals[i];
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.spin);
      ctx.fillStyle = '#fff9db';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.8;
      ctx.shadowColor = '#ffb703';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(0, -10.5);
      ctx.lineTo(7.5, 0);
      ctx.lineTo(0, 10.5);
      ctx.lineTo(-7.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  renderPlayerBullets(ctx, bullets) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      const col = b.color === '#ffe066' ? '#ffd166' : '#2ef2d6';
      const tx = b.x - Math.cos(b.angle) * 28;
      const ty = b.y - Math.sin(b.angle) * 28;
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(tx + (b.x - tx) * 0.25, ty + (b.y - ty) * 0.25);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderEnemyBullets(ctx, bullets) {
    ctx.save();
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      const visR = Math.max(12.2, b.radius * 1.32);

      // Blazing high-contrast scarlet halo (absolute highest-visibility elements on playfield!)
      const bloom = ctx.createRadialGradient(b.x, b.y, visR * 0.35, b.x, b.y, visR * 2.4);
      bloom.addColorStop(0, 'rgba(255, 36, 66, 0.72)');
      bloom.addColorStop(0.55, 'rgba(255, 110, 20, 0.3)');
      bloom.addColorStop(1, 'rgba(255, 36, 66, 0)');
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(b.x, b.y, visR * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Luminous comet motion streak
      ctx.strokeStyle = '#ff5a36';
      ctx.globalAlpha = 0.82;
      ctx.lineWidth = visR * 1.15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.056, b.y - b.vy * 0.056);
      ctx.stroke();

      // Crisp dark-ink arcade bullet casing for instant pop on any background!
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#120308';
      ctx.beginPath();
      ctx.arc(b.x, b.y, visR + 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Solid fiery vermilion body
      ctx.fillStyle = '#ff2442';
      ctx.beginPath();
      ctx.arc(b.x, b.y, visR, 0, Math.PI * 2);
      ctx.fill();

      // Bright gold inner energy ring + dazzling pure white center
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(b.x, b.y, visR * 0.68, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, visR * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderPlayer(ctx, player, riskSystem, nearestThreat, clock) {
    const multiplier = riskSystem.multiplier;
    const decayRatio = riskSystem.getMultiplierDecayRatio();

    // 1. Dash Ghost Afterimages
    for (let i = 0; i < player.dashGhosts.length; i++) {
      const g = player.dashGhosts[i];
      const alpha = (g.life / g.maxLife) * 0.56;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(46, 242, 214, 0.28)';
      ctx.strokeStyle = '#8efce9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.lineTo(-14, -22);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-14, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Radiant Solar-Gold Sunburst Graze Aura Ring!
    ctx.save();
    ctx.translate(player.x, player.y);
    const grazing = player.grazeFlashTimer > 0;
    const highMult = multiplier >= 4;

    const auraGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, player.grazeRadius + 16);
    auraGrad.addColorStop(0, 'rgba(46, 242, 214, 0.16)');
    auraGrad.addColorStop(0.64, grazing ? 'rgba(255, 214, 10, 0.28)' : highMult ? 'rgba(255, 196, 61, 0.16)' : 'rgba(255, 196, 61, 0.08)');
    auraGrad.addColorStop(1, 'rgba(255, 183, 3, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, player.grazeRadius + 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(clock * (grazing ? 2.6 : 0.85));
    ctx.strokeStyle = grazing ? '#fff394' : highMult ? '#ffd166' : 'rgba(255, 209, 102, 0.8)';
    ctx.lineWidth = grazing ? 4.4 : highMult ? 3.2 : 2.5;
    ctx.shadowColor = '#ffb703';
    ctx.shadowBlur = grazing ? 22 : 12;
    ctx.setLineDash([16, 9]);
    ctx.beginPath();
    ctx.arc(0, 0, player.grazeRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    if (multiplier > 1 && decayRatio > 0.01) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3.6;
      const startA = -Math.PI * 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, player.grazeRadius - 7, startA, startA + Math.PI * 2 * decayRatio);
      ctx.stroke();
    }

    if (nearestThreat && nearestThreat.dist < 300) {
      const ang = angleBetween(player.x, player.y, nearestThreat.x, nearestThreat.y);
      ctx.save();
      ctx.rotate(ang);
      const r = player.grazeRadius + 12;
      ctx.fillStyle = nearestThreat.urgent ? '#ff2442' : '#ffd166';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(r + 13, 0);
      ctx.lineTo(r - 3, -8.5);
      ctx.lineTo(r - 3, 8.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 3. Electric Solar-Gold Graze Lightning Arcs
    for (let i = 0; i < player.activeGrazeArcs.length; i++) {
      const arc = player.activeGrazeArcs[i];
      const alpha = clamp(arc.life / arc.maxLife, 0, 1);
      const dx = arc.x2 - arc.x1;
      const dy = arc.y2 - arc.y1;
      const p1x = arc.x1 + dx * 0.36 + Math.sin(clock * 70 + i * 3) * 10;
      const p1y = arc.y1 + dy * 0.36 + Math.cos(clock * 70 + i * 3) * 10;
      const p2x = arc.x1 + dx * 0.72 + Math.cos(clock * 82 + i * 5) * 8;
      const p2y = arc.y1 + dy * 0.72 + Math.sin(clock * 82 + i * 5) * 8;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 4.5;
      ctx.shadowColor = '#ffb703';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      ctx.lineTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Sculpted Porcelain-Ivory, Burnished Gold & Electric-Turquoise Hero Starfighter!
    const blinkHide = player.invulnTimer > 0 && !player.isDashing() && Math.floor(clock * 20) % 2 === 0;
    if (blinkHide) return;

    // 2.5D Elevation Drop-Shadow
    ctx.save();
    ctx.translate(player.x + 11, player.y + 15);
    ctx.rotate(player.aimAngle);
    ctx.fillStyle = 'rgba(3, 2, 8, 0.75)';
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.lineTo(-14, -27);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-14, 27);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.aimAngle);

    // Blazing Twin Electric-Turquoise Plasma Thrusters
    const flame = 24 + Math.sin(player.thrusterPhase) * 6 + (player.isDashing() ? 26 : 0);
    ctx.fillStyle = player.isDashing() ? '#ffffff' : '#2ef2d6';
    ctx.shadowColor = '#2ef2d6';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.lineTo(-16 - flame, -7);
    ctx.lineTo(-16, -2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, 12);
    ctx.lineTo(-16 - flame, 7);
    ctx.lineTo(-16, 2);
    ctx.closePath();
    ctx.fill();

    // Crisp dark silhouette rim for ultra-pop on any floor tile
    ctx.fillStyle = '#091521';
    ctx.beginPath();
    ctx.moveTo(42, 0);
    ctx.lineTo(13, -13);
    ctx.lineTo(-11, -30);
    ctx.lineTo(-26, -20);
    ctx.lineTo(-17, -7);
    ctx.lineTo(-17, 7);
    ctx.lineTo(-26, 20);
    ctx.lineTo(-11, 30);
    ctx.lineTo(13, 13);
    ctx.closePath();
    ctx.fill();

    // Sculpted Porcelain-Ivory & Turquoise Armored Wing Chassis
    const shipGrad = ctx.createLinearGradient(-22, -26, 38, 26);
    shipGrad.addColorStop(0, '#ffffff');
    shipGrad.addColorStop(0.45, player.isDashing() ? '#e6fffb' : '#4df7de');
    shipGrad.addColorStop(1, '#116e75');
    ctx.fillStyle = shipGrad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#2ef2d6';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.moveTo(39, 0);
    ctx.lineTo(12, -11);
    ctx.lineTo(-10, -27);
    ctx.lineTo(-24, -18);
    ctx.lineTo(-15, -6);
    ctx.lineTo(-15, 6);
    ctx.lineTo(-24, 18);
    ctx.lineTo(-10, 27);
    ctx.lineTo(12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Burnished Gold Wing Accent Chevrons + Pure Ivory Dorsal Spine
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.lineTo(4, -10);
    ctx.lineTo(-11, 0);
    ctx.lineTo(4, 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(-11, -20, 4.8, 0, Math.PI * 2);
    ctx.arc(-11, 20, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Crisp Dark-Rimmed Pure-White Core Hitbox Diamond
    ctx.strokeStyle = '#07222b';
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#ffffff';
    const cR = player.coreRadius;
    ctx.beginPath();
    ctx.moveTo(cR * 1.4, 0);
    ctx.lineTo(0, -cR * 1.15);
    ctx.lineTo(-cR * 1.4, 0);
    ctx.lineTo(0, cR * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  renderShatteredHullFragments(ctx, impact, clock) {
    const shards = [
      { dx: -26, dy: -16, rot: -0.6, len: 19 },
      { dx: 24, dy: -22, rot: 0.9, len: 17 },
      { dx: -20, dy: 26, rot: 2.1, len: 18 },
      { dx: 28, dy: 20, rot: -1.4, len: 16 },
    ];
    ctx.save();
    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      ctx.save();
      ctx.translate(impact.x + s.dx, impact.y + s.dy);
      ctx.rotate(s.rot + Math.sin(clock * 2 + i) * 0.08);
      ctx.fillStyle = '#4df7de';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.len, 0);
      ctx.lineTo(-s.len * 0.6, -7);
      ctx.lineTo(-s.len * 0.4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
