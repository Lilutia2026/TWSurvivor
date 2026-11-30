// ============================================================================
// core/render.js — Canvas 2D 畫面渲染引擎與頂部 HUD 數值同步
// ============================================================================

function syncBattleHealthHud() {
  document.getElementById('hpBar').style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
  document.getElementById('hpNumText').textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
}

// [第 1 段：背景網格、領域、掉落物、怪物與射彈渲染（第 1 ～ 80 行）]
function draw() {
    const { width, height } = battleViewport;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, width, height);
    const ox = width / 2 - player.x, oy = height / 2 - player.y;
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
    for (let x = ox % 80; x < width; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
    for (let y = oy % 80; y < height; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
    ctx.save(); ctx.translate(ox, oy);
    const provokeLvRender = (typeof ownedPassives !== 'undefined' && ownedPassives.provoke) || 0;
    if (provokeLvRender > 0) {
      const pRad = (130 + provokeLvRender * 15) * (player.areaMult || 1.0);
      const pulse = 0.25 + 0.12 * Math.sin(gameTime * 8);
      ctx.save();
      ctx.strokeStyle = `rgba(249, 115, 22, ${pulse + 0.25})`;
      ctx.fillStyle = `rgba(234, 88, 12, ${pulse * 0.28})`;
      ctx.lineWidth = 2;
      ctx.setLineDash(new Array(8, 6));
      ctx.beginPath(); ctx.arc(player.x, player.y, pRad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    const weakenLvRender = (typeof ownedPassives !== 'undefined' && ownedPassives.dark_weaken) || 0;
    if (weakenLvRender > 0) {
      const wRad = (130 + weakenLvRender * 15) * (player.areaMult || 1.0);
      const pulse = 0.22 + 0.10 * Math.sin(gameTime * 6);
      ctx.save();
      ctx.strokeStyle = `rgba(168, 85, 247, ${pulse + 0.28})`;
      ctx.fillStyle = `rgba(88, 28, 135, ${pulse * 0.30})`;
      ctx.lineWidth = 2;
      ctx.setLineDash(new Array(6, 5));
      ctx.beginPath(); ctx.arc(player.x, player.y, wRad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    zones.forEach(z => {
      ctx.save();
      if (z.kind === 'spiral_hammer') {
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
        ctx.fillStyle = 'rgba(250, 204, 21, 0.10)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 繪製旋轉光錘殘影與錘頭
        const ang = z.spinAngle || 0;
        const hx = z.x + Math.cos(ang) * (z.radius * 0.85);
        const hy = z.y + Math.sin(ang) * (z.radius * 0.85);
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(z.x, z.y); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
        ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 2.5;
        ctx.fillRect(-10, -20, 20, 40); ctx.strokeRect(-10, -20, 20, 40);
        ctx.restore();
      } else if (z.kind === 'wind_vortex') {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.80)';
        ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius * 0.62, gameTime * 5, gameTime * 5 + Math.PI * 1.4); ctx.stroke();
      } else if (z.kind === 'fire_sea') {
        ctx.fillStyle = 'rgba(234,88,12,0.28)'; ctx.strokeStyle = 'rgba(251,146,60,0.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (z.kind === 'dark_pool') {
        ctx.fillStyle = 'rgba(88,28,135,0.34)'; ctx.strokeStyle = 'rgba(192,132,252,0.80)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (z.kind === 'maximin_poison_mist') {
        const pulse = 0.28 + 0.10 * Math.sin(gameTime * 10);
        ctx.fillStyle = `rgba(88, 28, 135, ${pulse})`;
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.78)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius * 0.65, gameTime * 4, gameTime * 4 + Math.PI * 1.5); ctx.stroke();
      } else if (z.kind === 'maximin_petal_vortex') {
        ctx.fillStyle = 'rgba(167, 243, 208, 0.16)';
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (let pIdx = 0; pIdx < 6; pIdx++) {
          const pa = gameTime * 7 + (Math.PI * 2 * pIdx) / 6;
          const pr = z.radius * (0.45 + 0.35 * ((pIdx % 2) * 0.5 + 0.3));
          const px = z.x + Math.cos(pa) * pr, py = z.y + Math.sin(pa) * pr;
          ctx.fillStyle = pIdx % 2 === 0 ? '#fbcfe8' : '#a7f3d0';
          ctx.beginPath(); ctx.ellipse(px, py, 7, 3.5, pa, 0, Math.PI * 2); ctx.fill();
        }
      } else if (z.kind === 'naya_smoke') {
        const isDark = z.smokeElem === 'dark', isLight = z.smokeElem === 'lightning';
        ctx.fillStyle = isDark ? 'rgba(88, 28, 135, 0.28)' : (isLight ? 'rgba(168, 85, 247, 0.22)' : 'rgba(56, 189, 248, 0.22)');
        ctx.strokeStyle = isDark ? 'rgba(192, 132, 252, 0.80)' : (isLight ? 'rgba(250, 204, 21, 0.82)' : 'rgba(125, 211, 252, 0.82)');
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (z.kind === 'naya_ice_cone') {
        const a0 = (z.angle || 0) - (z.arc || 1.25) / 2, a1 = (z.angle || 0) + (z.arc || 1.25) / 2;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.26)';
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(z.x, z.y); ctx.arc(z.x, z.y, z.radius, a0, a1); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (z.kind === 'naya_thunder_trail') {
        ctx.translate(z.x, z.y); ctx.rotate(z.angle || 0);
        const len = z.length || 165, hw = (z.width || 70) / 2;
        ctx.fillStyle = 'rgba(168, 85, 247, 0.24)';
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)'; ctx.lineWidth = 2;
        ctx.fillRect(0, -hw, len, hw * 2); ctx.strokeRect(0, -hw, len, hw * 2);
      } else if (z.kind.startsWith('ice')) {
        const floatY = Math.sin(gameTime * 4) * 3;
        ctx.fillStyle = 'rgba(15,23,42,0.42)';
        ctx.beginPath(); ctx.ellipse(z.x, z.y + 8, z.radius * 0.94, z.radius * 0.78, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(56,189,248,0.24)'; ctx.strokeStyle = 'rgba(186,230,253,0.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(z.x, z.y - 5 + floatY, z.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(224,242,254,0.45)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(z.x, z.y - 5 + floatY, z.radius * 0.68, 0, Math.PI * 2); ctx.stroke();
      } else if (z.kind === 'thunder2') {
        ctx.strokeStyle = 'rgba(250,204,21,0.85)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius * 0.65, 0, Math.PI * 2); ctx.stroke();
      } else {
        const isHeal = z.kind === 'healLight';
        ctx.fillStyle = isHeal ? 'rgba(74,222,128,0.18)' : 'rgba(250,204,21,0.20)';
        ctx.strokeStyle = isHeal ? 'rgba(74,222,128,0.75)' : 'rgba(253,224,71,0.8)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(z.x, z.y, z.radius * 0.72, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    });
    gems.forEach(g => { ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(g.x, g.y, 5, 0, Math.PI * 2); ctx.fill(); });
    if (Array.isArray(seedBags)) {
      seedBags.forEach(sb => {
        const r = sb.isBig ? 8 : 5.5;
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(sb.x, sb.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.5; ctx.stroke();
      });
    }
    chests.forEach(c => { const isS = c.kind === 'silver'; ctx.fillStyle = isS ? '#e2e8f0' : '#facc15'; ctx.fillRect(c.x - 14, c.y - 11, 28, 22); ctx.strokeStyle = isS ? '#38bdf8' : '#fff'; ctx.lineWidth = 2; ctx.strokeRect(c.x - 14, c.y - 11, 28, 22); });
    lootBags.forEach(b => { ctx.fillStyle = b.color; ctx.fillRect(b.x - 11, b.y - 11, 22, 22); });
    if (Array.isArray(fieldItems)) {
      const meta = {
        potion:  { icon: '🧪', bg: 'rgba(34,197,94,0.32)',  stroke: '#4ade80' },
        magnet:  { icon: '🧲', bg: 'rgba(56,189,248,0.32)', stroke: '#38bdf8' },
        bomb:    { icon: '💣', bg: 'rgba(239,68,68,0.32)',  stroke: '#f87171' },
        goldbag: { icon: '💰', bg: 'rgba(250,204,21,0.35)', stroke: '#facc15' }
      };
      fieldItems.forEach(fi => {
        const m = meta[fi.kind] || meta.potion;
        const pulse = 15 + Math.sin(gameTime * 6) * 2.5;
        ctx.save();
        ctx.fillStyle = m.bg; ctx.strokeStyle = m.stroke; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(fi.x, fi.y, pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(m.icon, fi.x, fi.y + 1);
        ctx.restore();
      });
    }
    enemies.forEach(e => {
      // 聖印金色光環（1~3層）
      if ((e.holySeal || 0) > 0) {
        ctx.save();
        ctx.strokeStyle = e.holySeal >= 3 ? 'rgba(250, 204, 21, 0.95)' : 'rgba(254, 240, 138, 0.55)';
        ctx.lineWidth = e.holySeal >= 3 ? 3 : 1.8;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + 5, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = e.hitFlash > 0 ? '#fff' : (e.freezeTimer > 0 ? '#7dd3fc' : ((e.chillStacks || 0) > 0 ? '#bae6fd' : e.color));
      ctx.beginPath(); ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = e.shockTimer > 0 ? '#fde047' : (e.burnTimer > 0 ? '#fb923c' : (e.darkTimer > 0 ? '#c084fc' : '#0f172a')); ctx.lineWidth = 2.5; ctx.stroke();

      // 怪物頭頂異常狀態與層數徽章（聖印 1~3、冰緩 1~2 / 凍結、點燃、感電、破甲、暗蝕、鎌鼬）
      const badges = [];
      if ((e.holySeal || 0) > 0) badges.push(e.holySeal >= 3 ? '🌟×3' : `✨×${e.holySeal}`);
      if (e.freezeTimer > 0) badges.push('🧊凍結');
      else if ((e.chillStacks || 0) > 0) badges.push(`❄️×${e.chillStacks}`);
      if (e.burnTimer > 0) badges.push('🔥');
      if (e.shockTimer > 0) badges.push('⚡');
      if (e.armorBreakTimer > 0) badges.push('💔');
      if (e.darkTimer > 0) badges.push('🌑');
      if (e.windTimer > 0) badges.push('🍃');

      if (badges.length > 0) {
        ctx.save();
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        const badgeStr = badges.join(' ');
        const byTop = e.y - e.radius - 7;
        ctx.strokeText(badgeStr, e.x, byTop);
        ctx.fillText(badgeStr, e.x, byTop);
        ctx.restore();
      }

      if (e.isDummy) {
        const bw = 64, bh = 6, pct = Math.max(0, Math.min(1, e.hp / (e.maxHp || 1)));
        const by = e.y + e.radius + 22;
        ctx.fillStyle = '#0f172a'; ctx.fillRect(e.x - bw / 2, by, bw, bh);
        ctx.fillStyle = '#22c55e'; ctx.fillRect(e.x - bw / 2, by, bw * pct, bh);
        ctx.fillStyle = '#e2e8f0'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${Math.max(0, Math.ceil(e.hp)).toLocaleString()} / ${e.maxHp.toLocaleString()}`, e.x, by + 16);
        ctx.textAlign = 'left';
      }
    });
    if (typeof drawSandboxDummyOverlays === 'function') drawSandboxDummyOverlays(ctx);
    projectiles.forEach(p => {
      if (p.isDivinePrayer) {
        ctx.save();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.38)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
        return;
      }
      if (p.isMeteor) {
        ctx.save();
        const grad = ctx.createLinearGradient(p.x, p.y, p.x + 45, p.y - 135);
        grad.addColorStop(0, p.elem === 'ice' ? 'rgba(125,211,252,0.85)' : 'rgba(251,146,60,0.9)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = grad; ctx.lineWidth = p.radius * 1.3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 45, p.y - 135); ctx.stroke();
        ctx.fillStyle = p.elem === 'ice' ? '#0284c7' : '#7c2d12';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = p.elem === 'ice' ? '#bae6fd' : '#fde047';
        ctx.lineWidth = 3.5; ctx.stroke();
        ctx.restore();
        return;
      }
  // [第 2 段：射彈後半段、斬擊閃電特效、玩家紙片人與 HUD 數值同步（接續第 80 行至檔案結尾）]
  if (p.isLob) {
    const shadowScale = Math.max(0.45, 1 - (p.z || 0) / 180);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.radius * 0.85 * shadowScale, p.radius * 0.45 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
    const airScale = 1 + (p.z || 0) / 240;
    ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.arc(p.x, p.y - (p.z || 0), p.radius * airScale, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2; ctx.stroke();
    return;
  }
  if (p.type === 'lightning') {
    ctx.save();
    ctx.fillStyle = 'rgba(250,204,21,0.32)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 1.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (p.skillId === 'senku') {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    const r = p.radius * 1.35;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-r * 0.25, 0, r, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.arc(-r * 0.65, 0, r * 0.88, Math.PI * 0.42, -Math.PI * 0.42, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (p.skillId === 'fire3') {
    ctx.save();
    ctx.fillStyle = 'rgba(234, 88, 12, 0.35)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 1.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (p.type === 'naya_kunai') {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
    ctx.fillStyle = '#f43f5e'; ctx.strokeStyle = '#ffe4e6'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-6, -4.5); ctx.lineTo(-2, 0); ctx.lineTo(-6, 4.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }
  if (p.type === 'naya_shuriken') {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin || 0);
    ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.5;
    for (let b = 0; b < 4; b++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(13, 0); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    return;
  }
  const col = p.type === 'fire' ? '#fb923c' : (p.type === 'ice' ? '#38bdf8' : (p.type === 'holy' ? '#fef08a' : '#4ade80'));
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
});
enemyProjectiles.forEach(ep => {
  ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.arc(ep.x, ep.y, ep.radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f3e8ff'; ctx.lineWidth = 2; ctx.stroke();
});

slashes.forEach(s => {
  ctx.save();
  const sx = (s.x !== undefined) ? s.x : player.x, sy = (s.y !== undefined) ? s.y : player.y, ang = s.angle || 0;
  if (s.type === 'aurora_needle') {
    const maxLife = s.maxLife || 0.20;
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxLife));
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    const halfW = s.baseW || 16;
    const len = s.range;
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    if (s.isNayaCrimson) {
      grad.addColorStop(0, 'rgba(225, 29, 72, 0.30)');
      grad.addColorStop(1, 'rgba(254, 205, 211, 0.95)');
    } else if (s.isThunder) {
      grad.addColorStop(0, s.isOverload ? 'rgba(250, 204, 21, 0.35)' : 'rgba(56, 189, 248, 0.30)');
      grad.addColorStop(1, s.isOverload ? 'rgba(254, 240, 138, 0.95)' : 'rgba(224, 242, 254, 0.95)');
    } else {
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
      grad.addColorStop(1, 'rgba(224, 242, 254, 0.92)');
    }
    ctx.fillStyle = grad;
    ctx.strokeStyle = s.isNayaCrimson ? '#fda4af' : (s.isOverload ? '#fef08a' : '#bae6fd');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, -halfW);
    ctx.lineTo(len, 0);
    ctx.lineTo(14, halfW);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!s.isNayaCrimson) {
      const sweetX = len * 0.65;
      const sweetW = halfW * (1 - 0.65);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sweetX, -sweetW);
      ctx.lineTo(sweetX, sweetW);
      ctx.stroke();
    }
  } else if (s.type === 'naya_pierce_qi') {
    const maxL = s.maxLife || 0.28;
    const ratio = Math.max(0, Math.min(1, s.life / maxL));
    ctx.globalAlpha = ratio;
    ctx.translate(sx, sy); ctx.rotate(ang);
    const len = s.length || 320, hw = ((s.width || 56) / 2) * (0.6 + 0.4 * ratio);
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, 'rgba(225, 29, 72, 0.25)');
    grad.addColorStop(0.5, 'rgba(244, 63, 94, 0.65)');
    grad.addColorStop(1, (s.mult || 1) >= 3 ? 'rgba(254, 240, 138, 0.95)' : 'rgba(255, 228, 230, 0.95)');
    ctx.fillStyle = grad; ctx.fillRect(10, -hw, len - 10, hw * 2);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * ratio + 1;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(len, 0); ctx.stroke();
  } else if (s.type === 'naya_clone_stance') {
    const maxL = s.maxLife || 0.15;
    ctx.globalAlpha = Math.max(0, Math.min(1, (s.life / maxL) * 0.78));
    if (typeof SpriteAnimManager !== 'undefined') {
      SpriteAnimManager.drawCharacter(ctx, 'naya', s.sx, s.sy + 14, { isMoving: false, dirInfo: player.dirInfo, scale: 0.88 });
    }
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.75)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(s.sx, s.sy); ctx.lineTo(s.tx, s.ty); ctx.stroke();
  } else if (s.type === 'naya_clone_dash' || s.type === 'naya_clone_cut') {
    const maxL = s.maxLife || 0.25;
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    if (typeof SpriteAnimManager !== 'undefined') {
      SpriteAnimManager.drawCharacter(ctx, 'naya', s.x2, s.y2 + 14, { isMoving: false, dirInfo: player.dirInfo, scale: 0.88 });
    }
    ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
  } else if (s.type === 'naya_thunder_x') {
    const maxL = s.maxLife || 0.20;
    const prog = 1 - Math.max(0, Math.min(1, s.life / maxL));
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    const arcSpan = s.arc || 1.85, dir = s.dir || -1;
    const startA = ang - dir * (arcSpan / 2);
    const curA = startA + dir * arcSpan * Math.min(1, prog * 1.35);
    ctx.fillStyle = 'rgba(168, 85, 247, 0.28)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, s.range, Math.min(startA, curA), Math.max(startA, curA)); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (s.type === 'naya_thunder_crescent') {
    const maxL = s.maxLife || 0.26;
    const ratio = Math.max(0, Math.min(1, s.life / maxL));
    const prog = 1 - ratio;
    ctx.globalAlpha = ratio;
    ctx.translate(sx, sy); ctx.rotate(ang);
    const curX = (s.length || 165) * prog, hw = (s.width || 95) / 2;
    ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 10 * ratio + 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(curX - hw * 0.4, 0, hw, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4 * ratio + 1;
    ctx.beginPath(); ctx.arc(curX - hw * 0.4, 0, hw, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
  } else if (s.type === 'naya_wood_decoy') {
    const maxL = s.maxLife || 0.65;
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    ctx.fillStyle = '#92400e'; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2;
    ctx.fillRect(sx - 8, sy - 12, 16, 24); ctx.strokeRect(sx - 8, sy - 12, 16, 24);
  } else if (s.type === 'senku_pillars') {
    const maxLife = s.maxLife || 0.32;
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxLife));
    const arcSpan = s.arc || 0.58;
    ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.arc(sx, sy, s.range, ang - arcSpan / 2, ang + arcSpan / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 沿扇形區域繪製多道金白色垂直衝擊光柱
    const steps = [0.30, 0.55, 0.78, 0.94];
    const sideAngles = [-arcSpan * 0.30, 0, arcSpan * 0.30];
    steps.forEach((stPct, idx) => {
      sideAngles.forEach(aOff => {
        const px = sx + Math.cos(ang + aOff) * (s.range * stPct);
        const py = sy + Math.sin(ang + aOff) * (s.range * stPct);
        const colW = 10 + idx * 4;
        const colH = 55 + idx * 18;
        ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
        ctx.fillRect(px - colW / 2, py - colH, colW, colH);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fillRect(px - colW * 0.22, py - colH * 0.92, colW * 0.44, colH * 0.92);
      });
    });
  } else if (s.type === 'crimson_dragon_rect') {
    const maxLife = s.maxLife || 0.34;
    const prog = 1 - Math.max(0, Math.min(1, s.life / maxLife));
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxLife));
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    const len = s.length || 280;
    const halfW = (s.width || 72) / 2;
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, 'rgba(220, 38, 38, 0.22)');
    grad.addColorStop(0.65, 'rgba(249, 115, 22, 0.45)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0.85)');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 3;
    ctx.fillRect(0, -halfW, len, halfW * 2);
    ctx.strokeRect(0, -halfW, len, halfW * 2);
    // 繪製向前衝鋒的赤紅龍頭輪廓
    const headX = Math.min(len, 40 + prog * (len - 20));
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(headX + 26, 0);
    ctx.lineTo(headX - 18, -halfW * 0.92);
    ctx.lineTo(headX - 6, 0);
    ctx.lineTo(headX - 18, halfW * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (s.type === 'boris_earth_x') {
    const maxL = s.maxLife || 0.34;
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    ctx.translate(sx, sy); ctx.rotate(ang);
    const len = s.length || 115, hw = (s.width || 48) / 2;
    ctx.fillStyle = 'rgba(180, 83, 9, 0.34)';
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 3;
    ctx.fillRect(-len / 2, -hw, len, hw * 2);
    ctx.strokeRect(-len / 2, -hw, len, hw * 2);
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-len * 0.48, 0); ctx.lineTo(len * 0.48, 0); ctx.stroke();
  } else if (s.type === 'boris_earth_circle') {
    const maxL = s.maxLife || 0.28;
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    ctx.fillStyle = 'rgba(180, 83, 9, 0.26)';
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx, sy, s.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (s.type === 'boris_ice_wiper' || s.type === 'boris_shadow_wiper') {
    const maxL = s.maxLife || 0.20;
    const prog = 1 - Math.max(0, Math.min(1, s.life / maxL));
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    const arcSpan = s.arc || 1.95;
    const startA = ang - (s.dir || -1) * (arcSpan / 2);
    const curA = startA + (s.dir || -1) * arcSpan * Math.min(1, prog * 1.35);
    const a1 = Math.min(startA, curA), a2 = Math.max(startA, curA);
    const isShadow = s.type === 'boris_shadow_wiper';
    ctx.fillStyle = isShadow ? 'rgba(126, 34, 206, 0.26)' : (s.isTiger ? 'rgba(251, 146, 60, 0.26)' : 'rgba(56, 189, 248, 0.28)');
    ctx.strokeStyle = isShadow ? '#c084fc' : (s.isTiger ? '#fde047' : '#38bdf8');
    ctx.lineWidth = s.isSuper ? 5 : 4;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, s.range, a1, a2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (s.type === 'boris_frost_wave') {
    const maxL = s.maxLife || 0.28;
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx, sy, s.range, 0, Math.PI * 2); ctx.stroke();
  } else if (s.type === 'boris_dark_curse' || s.type === 'boris_dark_follow') {
    const maxL = s.maxLife || 0.28;
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    ctx.strokeStyle = s.type === 'boris_dark_follow' ? '#e879f9' : '#9333ea';
    ctx.fillStyle = 'rgba(88, 28, 135, 0.30)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx, sy, s.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (s.type === 'boris_shadow_rect') {
    const maxL = s.maxLife || 0.26;
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    ctx.translate(sx, sy); ctx.rotate(ang);
    const len = s.length || 195, hw = (s.width || 54) / 2;
    ctx.fillStyle = s.isClone ? 'rgba(107, 33, 168, 0.36)' : 'rgba(192, 132, 252, 0.32)';
    ctx.strokeStyle = s.isClone ? '#a855f7' : '#f3e8ff'; ctx.lineWidth = 3;
    ctx.fillRect(0, -hw, len, hw * 2); ctx.strokeRect(0, -hw, len, hw * 2);
  } else if (s.type === 'boris_clone_ghost') {
    const maxL = s.maxLife || 0.36;
    ctx.globalAlpha = Math.max(0, Math.min(1, (s.life / maxL) * 0.72));
    if (typeof SpriteAnimManager !== 'undefined') {
      SpriteAnimManager.drawCharacter(ctx, 'boris', sx, sy + 14, { isMoving: false, dirInfo: s.dirInfo || player.dirInfo, scale: 0.92 });
    }
  } else if (s.type === 'maximin_poison_thrust') {
    const maxL = s.maxLife || 0.20;
    const ratio = Math.max(0, Math.min(1, s.life / maxL));
    ctx.globalAlpha = ratio;
    ctx.translate(sx, sy); ctx.rotate(ang);
    const len = s.range || 215;
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, 'rgba(88, 28, 135, 0.05)');
    grad.addColorStop(0.45, 'rgba(168, 85, 247, 0.55)');
    grad.addColorStop(1, 'rgba(163, 230, 53, 0.95)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(8, -26 * ratio); ctx.lineTo(len, 0); ctx.lineTo(8, 26 * ratio); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ecfccb'; ctx.lineWidth = 3.5 * ratio + 1;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(len + 8, 0); ctx.stroke();
    ctx.fillStyle = '#bef264';
    ctx.beginPath(); ctx.arc(len, 0, 8 * ratio, 0, Math.PI * 2); ctx.fill();
  } else if (s.type === 'maximin_poison_slash') {
    const maxL = s.maxLife || 0.22;
    const prog = 1 - Math.max(0, Math.min(1, s.life / maxL));
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    const arcSpan = s.arc || 1.95;
    const dir = s.dir || -1;
    const startA = ang - dir * (arcSpan / 2);
    const curA = startA + dir * arcSpan * Math.min(1, prog * 1.35);
    ctx.fillStyle = 'rgba(126, 34, 206, 0.28)';
    ctx.strokeStyle = s.isSuper ? '#86efac' : '#c084fc';
    ctx.lineWidth = s.isSuper ? 5 : 4;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, s.range, Math.min(startA, curA), Math.max(startA, curA)); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (s.type === 'maximin_charge_cleave') {
    const maxL = s.maxLife || 0.24;
    const ratio = Math.max(0, Math.min(1, s.life / maxL));
    ctx.globalAlpha = ratio;
    ctx.translate(sx, sy); ctx.rotate(ang);
    const span = s.span || 44;
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8 * ratio; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-span, 0); ctx.lineTo(span, 0); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5 * ratio + 1;
    ctx.beginPath(); ctx.moveTo(-span * 1.15, 0); ctx.lineTo(span * 1.15, 0); ctx.stroke();
  } else if (s.type === 'maximin_kill_wave') {
    const maxL = s.maxLife || 0.30;
    const prog = 1 - Math.max(0, Math.min(1, s.life / maxL));
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    const curR = s.range * (0.35 + 0.65 * prog);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.18)';
    ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx, sy, curR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (s.type === 'maximin_full_moon') {
    const maxL = s.maxLife || 0.48;
    const ratio = Math.max(0, Math.min(1, s.life / maxL));
    const prog = 1 - ratio;
    ctx.globalAlpha = ratio;
    const r = s.range || 140;
    const splitOffset = Math.min(14, prog * 26);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(sx + side * splitOffset, sy + side * splitOffset * 0.35);
      const moonGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      moonGrad.addColorStop(0, 'rgba(255, 255, 255, 0.68)');
      moonGrad.addColorStop(0.65, 'rgba(186, 230, 253, 0.38)');
      moonGrad.addColorStop(1, 'rgba(244, 114, 182, 0.18)');
      ctx.fillStyle = moonGrad;
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5, side === -1 ? Math.PI * 1.5 : Math.PI * 0.5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 16 * ratio; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy - r * 1.28); ctx.lineTo(sx, sy + r * 1.28); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6 * ratio + 2;
    ctx.beginPath(); ctx.moveTo(sx, sy - r * 1.32); ctx.lineTo(sx, sy + r * 1.32); ctx.stroke();
  } else if (s.type === 'maximin_wind_wheel') {
    const maxL = s.maxLife || 0.28;
    const prog = 1 - Math.max(0, Math.min(1, s.life / maxL));
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    const curX = sx + Math.cos(ang) * (s.travelDist || 120) * prog;
    const curY = sy + Math.sin(ang) * (s.travelDist || 120) * prog;
    const spin = prog * Math.PI * 5;
    ctx.strokeStyle = '#6ee7b7'; ctx.fillStyle = 'rgba(52, 211, 153, 0.24)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(curX, curY, s.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ecfdf5'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(curX, curY, s.range * 0.78, spin, spin + Math.PI * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(curX, curY, s.range * 0.78, spin + Math.PI, spin + Math.PI * 1.85); ctx.stroke();
  } else if (s.type === 'maximin_petal_slash') {
    const maxL = s.maxLife || 0.20;
    const ratio = Math.max(0, Math.min(1, s.life / maxL));
    const prog = 1 - ratio;
    ctx.globalAlpha = ratio;
    const r = s.range || 150;
    const spinA = ang + prog * Math.PI * 1.4;
    // 雙對稱櫻青半月花刃旋斬光弧
    for (const half of [0, Math.PI]) {
      ctx.strokeStyle = half === 0 ? '#6ee7b7' : '#fbcfe8';
      ctx.lineWidth = 7 * ratio + 2;
      ctx.beginPath(); ctx.arc(sx, sy, r * 0.88, spinA + half, spinA + half + Math.PI * 0.75); ctx.stroke();
    }
    // 飛散花瓣粒子
    for (let p = 0; p < 5; p++) {
      const pa = spinA + (Math.PI * 2 * p) / 5;
      const pr = r * (0.45 + 0.50 * prog);
      ctx.fillStyle = p % 2 === 0 ? '#fbcfe8' : '#a7f3d0';
      ctx.beginPath(); ctx.ellipse(sx + Math.cos(pa) * pr, sy + Math.sin(pa) * pr, 7, 3.5, pa, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.type === 'renga' || s.type === 'renga_fire') {
    const isFire = s.type === 'renga_fire';
    const maxL = s.maxLife || 0.20;
    const prog = 1 - Math.max(0, Math.min(1, s.life / maxL));
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life / maxL));
    const arcSpan = s.arc || 1.90;
    const dir = s.dir || -1;
    const startA = ang - dir * (arcSpan / 2);
    const curA = startA + dir * arcSpan * Math.min(1, prog * 1.35);
    const a1 = Math.min(startA, curA), a2 = Math.max(startA, curA);
    ctx.fillStyle = isFire ? 'rgba(249, 115, 22, 0.26)' : 'rgba(148, 163, 184, 0.24)';
    ctx.strokeStyle = isFire ? '#fdba74' : '#f8fafc';
    ctx.lineWidth = isFire ? 4 : 3.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.arc(sx, sy, s.range, a1, a2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

    else if (s.type === 'aurora' || (s.arc && s.arc <= 0.65)) {
    const ex = sx + Math.cos(ang) * s.range, ey = sy + Math.sin(ang) * s.range;
    ctx.strokeStyle = s.evolved ? 'rgba(250,204,21,0.9)' : 'rgba(125,211,252,0.85)';
    ctx.lineWidth = s.evolved ? 12 : 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s.evolved ? 4 : 2.5;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  } else if (s.type === 'holywave') {
    const maxLife = s.maxLife || 0.35;
    const alpha = Math.max(0, Math.min(1, s.life / maxLife));
    const arcSpan = s.arc || (Math.PI * 2);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(253,224,71,0.16)';
    ctx.strokeStyle = 'rgba(253,224,71,0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (arcSpan < Math.PI * 1.9) {
      ctx.moveTo(sx, sy);
      ctx.arc(sx, sy, s.range, ang - arcSpan / 2, ang + arcSpan / 2);
      ctx.closePath();
    } else {
      ctx.arc(sx, sy, s.range, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
   } else {
    ctx.strokeStyle = s.type === 'fireboom' ? 'rgba(251,146,60,0.85)' : (s.type === 'iceshatter' ? 'rgba(56,189,248,0.95)' : (s.type === 'thunderring' ? 'rgba(192,132,252,0.92)' : (s.type === 'thunderwave' ? 'rgba(250,204,21,0.85)' : 'rgba(226,232,240,0.8)')));
    ctx.lineWidth = (s.type === 'iceshatter' || s.type === 'thunderring') ? 6 : (s.evolved ? 7 : 4);
    ctx.beginPath(); ctx.arc(sx, sy, s.range, ang - s.arc / 2, ang + s.arc / 2); ctx.stroke();
  }
  ctx.restore();
});
lightnings.forEach(l => {
  ctx.save();
  ctx.lineCap = 'round';
  if (l.kind === 'overload') {
    ctx.strokeStyle = 'rgba(56,189,248,0.55)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
    ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
  } else if (l.kind === 'purple' || l.kind === 'purple_super') {
    const isSuper = l.kind === 'purple_super';
    ctx.strokeStyle = isSuper ? 'rgba(168,85,247,0.75)' : 'rgba(192,132,252,0.65)';
    ctx.lineWidth = isSuper ? 14 : 10;
    ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = isSuper ? 5 : 3.5;
    ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
  } else {
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
  }
  ctx.restore();
});

const ch = typeof getCurrentCharData === 'function' ? getCurrentCharData() : { id: 'lucien', color: '#3b82f6' };
const isBattleMoving = player.walkCycle > 0;
if (typeof SpriteAnimManager !== 'undefined') {
  const mvx = isBattleMoving ? Math.cos(player.lastMoveAngle || 0) : 0;
  const mvy = isBattleMoving ? Math.sin(player.lastMoveAngle || 0) : 0;
  player.dirInfo = SpriteAnimManager.resolveDir8(mvx, mvy, player.dirInfo?.dir8 || 'down');
}
const drewBattleSprite = (typeof SpriteAnimManager !== 'undefined') &&
  SpriteAnimManager.drawCharacter(ctx, ch.id || 'lucien', player.x, player.y + 14, {
    isMoving: isBattleMoving,
    dirInfo: player.dirInfo,
    animationState: player.spriteAnimation,
    scale: 0.92
  });

  if (!drewBattleSprite) {
    ctx.save(); ctx.translate(player.x, player.y - Math.abs(Math.sin(player.walkCycle)) * 4);
    ctx.fillStyle = ch.color || '#3b82f6'; ctx.fillRect(-12, -16, 24, 30);
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(0, -24, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(10 * player.flipX, 0); ctx.lineTo(28 * player.flipX, -12); ctx.stroke();
    ctx.restore();
  }

if (player.shield > 0) { ctx.strokeStyle = 'rgba(56,189,248,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(player.x, player.y - 6, 26, 0, Math.PI * 2); ctx.stroke(); }
damageTexts.forEach(t => { ctx.fillStyle = t.color; ctx.font = `bold ${t.fontSize || 14}px sans-serif`; ctx.fillText(t.txt, t.x, t.y); });
ctx.restore();
document.getElementById('lvText').textContent = `LV.${player.lv}`;
syncBattleHealthHud();
document.getElementById('expBar').style.width = `${Math.min(100, (player.exp / player.nextExp) * 100)}%`;
document.getElementById('expNumText').textContent = `EXP ${Math.floor((player.exp / player.nextExp) * 100)}%`;

const shieldBox = document.getElementById('shieldBox');
if (shieldBox) {
  if (player.maxShield > 0 || player.shield > 0) {
    shieldBox.style.display = 'block';
    const shPct = player.maxShield > 0 ? Math.max(0, Math.min(100, (player.shield / player.maxShield) * 100)) : 0;
    document.getElementById('shieldBar').style.width = `${shPct}%`;
    const shText = document.getElementById('shieldNumText');
    if (shText) shText.textContent = player.shield > 0 ? `🛡️ 魔力護盾 ${Math.ceil(player.shield)} / ${player.maxShield}` : `⏳ 護盾充能中 (${Math.max(0, player.shieldTimer).toFixed(1)}s)`;
  } else { shieldBox.style.display = 'none'; }
}

document.getElementById('timeText').textContent = `${String(Math.floor(gameTime / 60)).padStart(2, '0')}:${String(Math.floor(gameTime % 60)).padStart(2, '0')}`;
document.getElementById('killText').textContent = kills;

const skillStateKey = Object.entries(ownedSkills).map(([k, v]) => `${k}:${v.lv}:${v.evolved}:${v.disabled}`).join('|');
const skillListEl = document.getElementById('skillList');
if (skillListEl && skillListEl.dataset.state !== skillStateKey) {
  skillListEl.dataset.state = skillStateKey;
  skillListEl.onmouseleave = hideSkillTooltip;
  skillListEl.innerHTML = Object.entries(ownedSkills).map(([k, st]) => {
    const sk = ACTIVE_SKILLS[k] || { name: k };
    const dispName = st.evolved ? (sk.evoName || sk.name) : sk.name;
    const iconChar = (st.evolved && sk.evoIcon) ? sk.evoIcon : (sk.icon || dispName.slice(0, 1));
    const borderCol = st.disabled ? '#475569' : (st.evolved ? '#facc15' : '#38bdf8');
    const bgCol = st.evolved ? 'rgba(180,83,9,0.55)' : 'rgba(15,23,42,0.88)';
    const dim = st.disabled ? 'opacity:0.45;filter:grayscale(1);' : '';
    const banBadge = (st.disabled && sk.disableWhenEvo)
      ? `<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;color:#ef4444;text-shadow:0 0 4px #000;pointer-events:none;">🚫</span>`
      : '';
    const isMax = st.lv >= (sk.maxLv || 10);
    const lvLabel = isMax ? 'MAX' : st.lv;
    const lvStyle = isMax ? 'font-size:8px;color:#4ade80;' : 'font-size:9px;color:#fde047;';
    return `<div style="position:relative;width:32px;height:32px;border:1.5px solid ${borderCol};background:${bgCol};border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:16px;cursor:help;${dim}" onmouseenter="showSkillTooltip(event,'skill','${k}')" onmousemove="moveSkillTooltip(event)" onmouseleave="hideSkillTooltip()">${iconChar}${banBadge}<span style="position:absolute;bottom:-1px;right:1px;${lvStyle}font-weight:bold;text-shadow:0 1px 2px #000;">${lvLabel}</span></div>`;
  }).join('');
}
}
