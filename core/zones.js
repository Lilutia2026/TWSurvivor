// 領域技能的每幀更新與命中處理。
function updateBattleZones(dt, cs, spellBase) {
  zones = zones.filter(z => {
    z.life -= dt; z.tickTimer -= dt;
    if (z.kind === 'spiral_hammer') {
      z.x = player.x;
      z.y = player.y;
      z.spinAngle = (z.spinAngle || 0) + dt * 11.5;
      if (z.tickTimer <= 0) {
        z.tickTimer = 0.30;
        damageArea(z.x, z.y, z.radius, 0, Math.PI * 2, z.dmg, z.kbPower, {
          element: 'none',
          isPhysSkill: true,
          isStrike: true,
          hasKnockback: true,
          onTargetHit: (e) => {
            if (Array.isArray(z.statusTags) && z.statusTags.length > 0) {
              applyStatusTagsOnHit(e, z.statusTags, spellBase, cs, { isMelee: true });
            }
          }
        });
      }
      return z.life > 0;
    }
    if (z.kind === 'thunder2') {
      z.x = player.x; z.y = player.y;
      z.elapsed = (z.elapsed || 0) + dt;
      const isOut = z.elapsed <= 0.70;
      if (isOut) {
        z.radius = 25 + (z.maxRadius - 25) * Math.min(1, z.elapsed / 0.70);
      } else {
        z.radius = z.maxRadius * Math.max(0, 1 - (z.elapsed - 0.70) / 0.30);
      }
      const hitSet = isOut ? z.outHitSet : z.inHitSet;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (!e.isDead && !hitSet.has(e) && Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius) {
          hitSet.add(e);
          applyStatusTagsOnHit(e, 'lightning', spellBase, cs);
          hitEnemy(i, z.dmg * 0.65, { element: 'lightning' });
        }
      }
      return z.life > 0;
    }
    if (z.kind === 'wind_vortex') {
      for (const e of enemies) {
        const dx = z.x - e.x, dy = z.y - e.y, dist = Math.hypot(dx, dy);
        if (dist <= z.radius + e.radius) {
          e.windUnbalanceTimer = Math.max(e.windUnbalanceTimer || 0, 1.0);
          if (!e.isDummy && dist > 14) {
            const pullSpeed = z.pullForce || 62;
            e.x += (dx / dist) * pullSpeed * dt;
            e.y += (dy / dist) * pullSpeed * dt;
          }
        }
      }
      if (z.tickTimer <= 0) {
        z.tickTimer = 0.5;
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius) {
            hitEnemy(j, z.dmg, { element: 'wind', noCrit: true });
          }
        }
      }
    } else if (z.kind === 'holypoly') {
      for (const e of enemies) {
        const d = Math.hypot(z.x - e.x, z.y - e.y);
        if (d < z.radius && d > 12) { const a = Math.atan2(z.y - e.y, z.x - e.x); e.x += Math.cos(a) * 95 * dt; e.y += Math.sin(a) * 95 * dt; }
      }
    } else if (z.kind === 'maximin_petal_vortex') {
      z.x = player.x;
      z.y = player.y;
    }
    if (z.kind === 'naya_smoke') {
      for (const e of enemies) {
        if (!e || e.isDead || e.isDummy) continue;
        if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius) {
          e.nayaSmokeSlowTimer = 0.25;
        }
      }
    }
    if (z.kind === 'healLight' && Math.hypot(player.x - z.x, player.y - z.y) <= z.radius) {
      const healPct = Math.min(0.020, 0.008 + Math.floor((z.lv - 1) / 2) * 0.003);
      player.hp = Math.min(player.maxHp, player.hp + player.maxHp * healPct * dt);
    }
    if (z.tickTimer <= 0) {
      z.tickTimer = z.kind === 'holypoly' ? 1.0 : ((z.kind === 'maximin_poison_mist' || z.kind === 'naya_smoke' || z.kind === 'naya_thunder_trail') ? 0.33 : (z.kind === 'maximin_petal_vortex' ? 0.25 : (z.kind === 'naya_ice_cone' ? 0.35 : 0.5)));
      if (z.kind === 'dark_pool') {
        damageArea(z.x, z.y, z.radius, 0, Math.PI * 2, z.dmg, 0, { element: 'dark', isDot: true });
      } else if (z.kind === 'naya_smoke') {
        const procChance = (z.lv || 1) * 0.06;
        for (const e of enemies) {
          if (!e || e.isDead) continue;
          if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius && Math.random() < procChance) {
            if (z.smokeElem === 'dark') {
              if ((e.darkTimer || 0) <= 0 && (e.darkImmuneTimer || 0) <= 0) {
                e.darkTimer = 3.0; e.darkDps = 0; e.darkGen = 0; e.darkSpreadLeft = 2; e.darkSpreadCd = 0.80;
              }
            } else if (typeof applyStatusTagsOnHit === 'function') {
              applyStatusTagsOnHit(e, [z.smokeElem || 'ice'], spellBase, cs, { isMelee: false });
            }
          }
        }
      } else if (z.kind === 'naya_ice_cone') {
        damageArea(z.x, z.y, z.radius, z.angle || 0, z.arc || 1.25, z.dmg, 0, {
          element: 'ice', isPhysSkill: true, isDot: true,
          onTargetHit: (e) => {
            if (typeof applyStatusTagsOnHit === 'function') applyStatusTagsOnHit(e, ['ice'], spellBase, cs, { isMelee: false });
          }
        });
      } else if (z.kind === 'naya_thunder_trail') {
        const cosA = Math.cos(z.angle || 0), sinA = Math.sin(z.angle || 0);
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (!e || e.isDead) continue;
          const dx = e.x - z.x, dy = e.y - z.y;
          const along = dx * cosA + dy * sinA;
          const perp = Math.abs(-dx * sinA + dy * cosA);
          if (along >= -10 && along <= (z.length || 165) + e.radius && perp <= ((z.width || 70) / 2) + e.radius) {
            if ((z.shockChance || 0) > 0 && Math.random() < z.shockChance && typeof applyStatusTagsOnHit === 'function') {
              applyStatusTagsOnHit(e, ['lightning'], spellBase, cs, { isMelee: false });
            }
            hitEnemy(i, z.dmg, { element: 'lightning', isPhysSkill: true, isDot: true });
          }
        }
      } else if (z.kind === 'maximin_poison_mist') {
        const nowSec = typeof gameTime !== 'undefined' ? gameTime : 0;
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (!e || e.isDead) continue;
          if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius) {
            if ((e.lastPoisonMistAt || -9) + 0.30 <= nowSec) {
              e.lastPoisonMistAt = nowSec;
              applyStatusTagsOnHit(e, ['dark'], spellBase, cs, { isMelee: false });
              hitEnemy(i, z.dmg, { element: 'dark', isDot: true });
            }
          }
        }
      } else if (z.kind === 'maximin_petal_vortex') {
        const windRes = typeof getResonanceParams === 'function' ? getResonanceParams('wind') : null;
        damageArea(z.x, z.y, z.radius, 0, Math.PI * 2, z.dmg, 0, {
          element: 'wind',
          isPhysSkill: true,
          onTargetHit: (e) => {
            const hadWind = (e.windTimer || 0) > 0;
            applyStatusTagsOnHit(e, ['wind'], spellBase, cs, { isMelee: true });
            const hasWindPartner = typeof ownedSkills !== 'undefined' && !!ownedSkills.windblade;
            if (hasWindPartner && hadWind && windRes && !e.isDead && Math.random() < 0.35) {
              const other = enemies.find(cand => cand !== e && isVisibleSkillTarget(cand) && Math.hypot(cand.x - e.x, cand.y - e.y) <= 320);
              if (other) {
                const a = Math.atan2(other.y - e.y, other.x - e.x);
                projectiles.push({ type: 'wind', elem: 'wind', isPhysSkill: true, x: e.x, y: e.y, vx: Math.cos(a) * 580, vy: Math.sin(a) * 580, radius: 8, dmg: z.dmg * windRes.burstMult, pierce: 1, life: 0.75, hitSet: new Set([e]) });
              }
            }
          }
        });

      } else if (z.kind === 'healLight') {
        // 殘留治癒光陣純粹回血，不造成任何傷害
      } else if (z.kind === 'holypoly') {
        // 2 秒牽引階段純聚怪並每秒檢定聖印，完全不造成傷害
        for (const e of enemies) if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius) applyStatusTagsOnHit(e, 'holy', spellBase, cs, { isMelee: false });
      } else if (z.kind !== 'ice5_mist') {
        const zElem = z.kind.startsWith('ice') ? 'ice' : (z.kind.startsWith('thunder') ? 'lightning' : (z.kind === 'fire_sea' ? 'fire' : 'holy'));
        const zBonus = z.kind === 'ice2' ? 0.05 : 0;
        const zCs = zBonus > 0 ? { ...cs, statusChanceBonus: (cs.statusChanceBonus || 0) + zBonus } : cs;
        damageArea(z.x, z.y, z.radius, 0, Math.PI * 2, z.dmg * (z.kind === 'ice2' ? 0.44 : 0.55), 4, {
          element: zElem,
          onTargetHit: (e) => applyStatusTagsOnHit(e, zElem, spellBase, zCs)
        });
      } else {
        for (const e of enemies) if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius) applyStatusTagsOnHit(e, 'ice', spellBase, cs);
      }
    }
    if (z.life <= 0) {
      if (z.kind === 'holypoly') {
        slashes.push({ type: 'holywave', x: z.x, y: z.y, range: z.radius, arc: Math.PI * 2, life: 0.22 });
        damageArea(z.x, z.y, z.radius, 0, Math.PI * 2, z.dmg, 24, {
          element: 'holy',
          consumeSeal: true,
          onAfterHit: (e) => applyStatusTagsOnHit(e, 'holy', spellBase, cs, { isMelee: false })
        });
        // 2 秒引爆結束後，必定向外擴散一圈加粗金色聖光波紋對外圍敵群補印
        spawnHolySealWave(z.x, z.y, z.radius * 1.45);
      }
      return false;
    }
    return true;
  });
}
