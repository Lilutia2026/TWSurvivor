// 麥克斯明．里伯克雷（小麥）專屬技能與被動庫（V3.3 統一大卡池雙向標籤架構・共 16 張卡片）
const MAXIMIN_PASSIVES = {
    focus_hit: {
        name: '🎯 集中', skillTags: ['maximin_unique'], maxLv: 5,
        desc: '凝神鎖定死穴：每級全技能暴擊率 +6%（滿級 +30%），紅爆（溢出暴擊）傷害倍率額外 +6%（滿級紅爆倍率提升至 1.80x）'
      },   
    wind_spirit: {
      name: '🧚 風精召喚術', reqChar: ['maximin'], skillTags: ['maximin_unique'], maxLv: 5,
      desc: '召喚風精護體：每級風系技能與【鎌鼬】傷害 +12%（滿級 +60%），風系技能命中時延長【鎌鼬】持續時間 +0.3 秒/級'
    },
    boy_head_of_family: {
      name: '💼 少年家長', reqChar: ['maximin'], skillTags: ['maximin_unique'], maxLv: 5,
      desc: '勤儉持家：每級局內 Seed 獲取 +15%（滿級 +75%）、裝備袋與寶箱掉落率 +14%（滿級 +70%）；拾取 Seed 錢袋時回復 1.5% 最大生命（冷卻 0.8 秒）'
    },
    capriccio: {
      name: '🎻 狂想曲', reqChar: ['maximin'], skillTags: ['maximin_unique'], maxLv: 5,
      desc: '奏響抑制魔劍侵蝕的小提琴旋律：每級元素共鳴觸發傷害 +14%（滿級 +70%）、異常狀態持續時間 +8%（滿級 +40%）'
    },
    sword_wind_resonance: {
      name: '🐉 風龍劍鳴', reqChar: ['maximin'], skillTags: ['maximin_unique'], reqJobTier: 2, maxLv: 5,
      desc: '【二轉覺醒】太刀與劍技系（S+H）技能最終傷害 +7%/級，且攻擊命中時額外無視敵人 5%/級 減傷抗性'
    },
    cursed_magic_sword: {
      name: '🗡️ 被詛咒的魔劍', reqChar: ['maximin'], skillTags: ['maximin_unique'], reqJobTier: 2, maxLv: 5,
      desc: '【二轉覺醒】魔劍米斯特拉爾侵蝕：敵人每帶 1 種異常狀態，對其傷害額外 +6%/級（HP ≤ 40% 時全技能再 +8%/級，代價：承受傷害 +3%/級）'
    },
    slapstick_pair: {
      name: '🎭 歡喜冤家', reqChar: ['maximin'], skillTags: ['maximin_unique'], reqJobTier: 2, maxLv: 5,
      desc: '【二轉覺醒】每級移動速度 +5%、近戰與風系範圍 +6%，命中帶有【鎌鼬】或【感電】的敵人時暴擊傷害額外 +12%/級'
    }
  };
  
  const MAXIMIN_SKILLS = {
    // === 一轉基礎主動池（LV.8） ===
    poison_slash: {
      name: '毒斬', icon: '☠️', evoName: '劇毒狂斬', evoIcon: '☣️',
      reqChar: ['maximin'], skillTags: ['maximin_unique'], reqWeaponTypes: ['tachi', 'greatsword', 'blade'],
      type: 'physical', element: 'dark', statusTags: ['dark'], statTags: ['S', 'H'], behaviorTags: ['melee', 'aoe'], maxLv: 8,
      baseDmg: 24, perLv: 8, baseCd: 1.15, canEvolve: true, reqPassive: 'dark_weaken', evoSkillId: 'poison_slash_evo', disableWhenEvo: true,
      evoDesc: '【劍技・物理・暗・S+H・近戰・範圍】突刺接雙重交叉橫斬三連擊；命中已帶【暗蝕】敵人時引爆 2.0 秒劇毒霧氣（每 0.33s 跳傷並依基本異常率檢定附加【暗蝕】）。',
      desc: '【劍技・物理・暗・S+H・近戰・範圍】疾速突刺接新月橫斬二連擊並機率附加【暗蝕】；LV.3/6 擴大斬擊範圍，LV.5 異常機率額外 +10%。'
    },
    charge_slash: {
      name: '聚氣斬', icon: '⚡', evoName: '滿月斬', evoIcon: '🌕',
      skillTags: ['charge_slash'], reqWeaponTypes: ['tachi', 'greatsword', 'blade'],
      type: 'physical', element: 'physical', statusTags: [], statTags: ['H', 'I'], behaviorTags: ['melee'], maxLv: 8,
      baseDmg: 42, perLv: 13, baseCd: 1.25, canEvolve: true, reqPassive: 'focus_hit', evoSkillId: 'full_moon', disableWhenEvo: true,
      evoDesc: '【魔劍・物理・I+H・近戰・範圍】鎖定圓形滿月範圍一刀縱向切開，對陣內目標進行最多 6 刀獨立斬擊（多怪均分、單怪疊加每刀遞減 20%、無破甲、每刀獨立暴擊與觸發）。',
      desc: '【魔劍・物理・H+I・近戰・單體】凝氣重劈單一目標（固定暴擊率 +10%）；成功擊殺目標時，將該下完整傷害 100% 繼承化為銀藍擴散光波炸傷周圍敵人。'
    },
    wind_wheel: {
      name: '風輪斬', icon: '🍃', evoName: '氣漩飛花', evoIcon: '🌸',
      reqChar: ['maximin'], skillTags: ['maximin_unique'], reqWeaponTypes: ['tachi', 'greatsword', 'blade'],
      type: 'physical', element: 'wind', statusTags: ['wind'], statTags: ['H'], behaviorTags: ['melee', 'aoe'], maxLv: 8,
      baseDmg: 15, perLv: 5, baseCd: 1.20, canEvolve: true, reqPassive: 'wind_spirit', evoSkillId: 'petal_vortex', disableWhenEvo: true,
      evoDesc: '【刀技・物理・風・H・近戰・範圍】周身展開櫻青花瓣氣漩風暴，高速進行 4 段花刃連斬清場並高機率附加【鎌鼬】。',
      desc: '【刀技・物理・風・H・近戰・範圍】揮出向前推進的高速旋轉青風飛輪切割路徑敵群並機率附加【鎌鼬】；LV.4 升級為 3 段風輪，LV.7 升級為 4 段風輪。'
    },
  
    // === 一轉武器專屬超武（上限 LV.3） ===
    poison_slash_evo: {
      name: '劇毒狂斬', icon: '☣️', skillTags: ['maximin_unique'], reqWeaponTypes: ['tachi'],
      isSuperWeapon: true, evoFrom: 'poison_slash', resonanceElem: 'dark', resonancePartner: 'dark_curse',
      type: 'physical', element: 'dark', statusTags: ['dark'], statTags: ['S', 'H'], behaviorTags: ['melee', 'aoe'], maxLv: 3,
      baseDmg: 36, perLv: 10, baseCd: 0.95, canEvolve: false,
      resonanceDesc: '同時持有【🌑 暗咒術】時啟動：毒霧引爆與暗咒術對異常目標的單體暗影追擊倍率大幅強化。',
      desc: '【劍技・物理・暗・S+H・近戰・範圍】極光刺級窄圓錐突刺接雙重交叉橫斬三連擊；命中已帶【暗蝕】敵人時引爆 2.0 秒劇毒霧氣（每 0.33s 一跳，依角色基本異常率檢定附加【暗蝕】）。'
    },
    full_moon: {
      name: '滿月斬', icon: '🌕', skillTags: ['maximin_unique'], reqWeaponTypes: ['greatsword'],
      isSuperWeapon: true, evoFrom: 'charge_slash', resonanceElem: 'lightning', resonancePartner: 'thunder1',
      type: 'physical', element: 'physical', statusTags: [], statTags: ['I', 'H'], behaviorTags: ['melee', 'aoe'], maxLv: 3,
      baseDmg: 65, perLv: 20, baseCd: 1.20, canEvolve: false,
      resonanceDesc: '同時持有【⚡ 落雷術】時啟動：滿月斬命中【感電】目標時向周圍敵群竄出多段連鎖閃電清場。',
      desc: '【魔劍・物理・I+H・近戰・範圍】在目標處浮現一輪滿月並從正中央一刀切開，對圓形範圍內敵人逐刀進行最多 6 刀獨立斬擊（固定暴擊率 +15%，多怪均分、單怪疊加每刀遞減 20%、無破甲）。'
    },
    petal_vortex: {
      name: '氣漩飛花', icon: '🌸', skillTags: ['maximin_unique'], reqWeaponTypes: ['blade'],
      isSuperWeapon: true, evoFrom: 'wind_wheel', resonanceElem: 'wind', resonancePartner: 'windblade',
      type: 'physical', element: 'wind', statusTags: ['wind'], statTags: ['H'], behaviorTags: ['melee', 'aoe'], maxLv: 3,
      baseDmg: 45, perLv: 13, baseCd: 1.05, canEvolve: false,
      resonanceDesc: '同時持有【🍃 龍捲刃術】時啟動：切割【鎌鼬】目標時彈射追蹤風屬性物理刀氣。',
      desc: '【刀技・物理・風・H・近戰・範圍】周身捲起櫻青花瓣氣漩風暴，進行 4 段高速花刃連斬清場並高機率附加【鎌鼬】。'
    },
  
    // === 二轉預留超武（reqJobTier: 2・上限 LV.3） ===
    azure_dragon: {
      name: '青龍怒哮', icon: '🐉', reqChar: ['maximin'], skillTags: ['maximin_unique'], reqWeaponTypes: ['tachi'],
      isSuperWeapon: true, reqJobTier: 2, evoFrom: 'earth_slash',
      type: 'physical', element: 'wind', statusTags: ['wind'], statTags: ['S', 'H'], behaviorTags: ['ranged', 'aoe'], maxLv: 3,
      baseDmg: 72, perLv: 22, baseCd: 1.35, canEvolve: false,
      desc: '【二轉超武・物理・風・S+H・遠程・範圍】釋放咆哮的青龍疾風劍氣貫穿前方大片敵陣並高機率附加【鎌鼬】。'
    },
    mistral_blade: {
      name: '米斯特拉爾魔劍解放', icon: '🌌', reqChar: ['maximin'], skillTags: ['maximin_unique'], reqWeaponTypes: ['greatsword'],
      isSuperWeapon: true, reqJobTier: 2, evoFrom: 'charge_slash',
      type: 'physical', element: 'dark', statusTags: ['dark', 'wind'], statTags: ['H', 'I'], behaviorTags: ['melee', 'aoe'], maxLv: 3,
      baseDmg: 88, perLv: 26, baseCd: 1.40, canEvolve: false,
      desc: '【二轉超武・物理・暗/風・H+I・近戰・範圍】解放魔劍封印揮出黑紫與青風交織的毀滅斬擊，對異常狀態目標造成巨額爆發。'
    },
    eye_of_storm: {
      name: '暴風之眼', icon: '🌪️', reqChar: ['maximin'], skillTags: ['maximin_unique'], reqWeaponTypes: ['blade'],
      isSuperWeapon: true, reqJobTier: 2, evoFrom: 'wind_wheel',
      type: 'physical', element: 'wind', statusTags: ['wind'], statTags: ['H'], behaviorTags: ['melee', 'aoe'], maxLv: 3,
      baseDmg: 62, perLv: 18, baseCd: 1.25, canEvolve: false,
      desc: '【二轉超武・物理・風・H・近戰・範圍】於暴風之眼中心靜心凝神，對周身大範圍敵群發動連續暴風撕裂斬擊。'
    }
  };
  
  CHAR_SKILL_REGISTRY.maximin = { passives: MAXIMIN_PASSIVES, skills: MAXIMIN_SKILLS };
if (typeof registerGlobalPassives === 'function') registerGlobalPassives(MAXIMIN_PASSIVES);
if (typeof registerGlobalSkills === 'function') registerGlobalSkills(MAXIMIN_SKILLS);

function triggerMaximinSkill(id, st, sk, rawDmg, cdFactor, areaFactor, spellBase, cs, tMode) {
  const slapstickAreaMult = 1 + ((typeof ownedPassives !== 'undefined' && ownedPassives.slapstick_pair) || 0) * 0.06;
  const effArea = areaFactor * slapstickAreaMult;

   // 1. 太刀起手【毒斬】：極光刺級窄圓錐突刺（40%）＋新月橫斬（60%），暗元素掛載【暗蝕】
   if (id === 'poison_slash') {
    const scaleBonus = (st.lv >= 6 ? 1.21 : (st.lv >= 3 ? 1.10 : 1.0));
    const thrustRange = 215 * scaleBonus * effArea;
    const slashRange = 138 * scaleBonus * effArea;
    const target = findTargetEnemy(thrustRange + 60, tMode, getVisibleSkillTargets(thrustRange + 60));
    if (!target) { sk.timer = 0; return true; }
    const aim = Math.atan2(target.y - player.y, target.x - player.x);
    const poisonCs = st.lv >= 5 ? { ...cs, statusChanceBonus: (cs.statusChanceBonus || 0) + 0.10 } : cs;
    const extraCd = st.lv >= 8 ? 0.87 : (st.lv >= 6 ? 0.91 : (st.lv >= 3 ? 0.95 : 1.0));

    slashes.push({ type: 'maximin_poison_thrust', angle: aim, range: thrustRange, life: 0.20, maxLife: 0.20 });
    damageArea(player.x, player.y, thrustRange, aim, 0.46, rawDmg * 0.40, 6, {
      element: 'dark', isPhysSkill: true,
      onTargetHit: (e) => applyStatusTagsOnHit(e, ['dark'], spellBase, poisonCs, { isMelee: true })
    });
    delayedActions.push({
      delay: 0.12,
      fn: () => {
        slashes.push({ type: 'maximin_poison_slash', angle: aim, range: slashRange, arc: 1.95, dir: -1, life: 0.20, maxLife: 0.20 });
        damageArea(player.x, player.y, slashRange, aim, 1.95, rawDmg * 0.60, 10, {
          element: 'dark', isPhysSkill: true,
          onTargetHit: (e) => applyStatusTagsOnHit(e, ['dark'], spellBase, poisonCs, { isMelee: true })
        });
      }
    });
    sk.timer = sk.baseCd * cdFactor * extraCd;
    return true;
  }

  // 2. 太刀一轉超武【劇毒狂斬】：極光刺級突刺＋雙交叉橫斬；命中【暗蝕】引爆 2.0s 毒霧（同區刷新不疊加）
  if (id === 'poison_slash_evo') {
    const thrustRange = 235 * effArea;
    const slashRange = 158 * effArea;
    const target = findTargetEnemy(thrustRange + 60, tMode, getVisibleSkillTargets(thrustRange + 60));
    if (!target) { sk.timer = 0; return true; }
    const aim = Math.atan2(target.y - player.y, target.x - player.x);
    const hasDarkPartner = typeof ownedSkills !== 'undefined' && !!ownedSkills.dark_curse;
    const darkRes = (hasDarkPartner && typeof getResonanceParams === 'function') ? getResonanceParams('dark') : null;
    const mistMult = (0.25 + st.lv * 0.10) * (darkRes ? darkRes.mult : 1.0);

    const trySpawnPoisonMist = (e) => {
      const hadDark = (e.darkTimer || 0) > 0;
      applyStatusTagsOnHit(e, ['dark'], spellBase, cs, { isMelee: true });
      if (hadDark) {
        const mistR = 96 * effArea;
        const mistDmg = Math.max(1, Math.round(rawDmg * mistMult));
        const existingMist = zones.find(z => z.kind === 'maximin_poison_mist' && Math.hypot(z.x - e.x, z.y - e.y) <= mistR * 0.75);
        if (existingMist) { existingMist.life = 2.0; existingMist.dmg = Math.max(existingMist.dmg, mistDmg); }
        else zones.push({ kind: 'maximin_poison_mist', x: e.x, y: e.y, radius: mistR, life: 2.0, tickTimer: 0.33, dmg: mistDmg, lv: st.lv });
      }
    };

    slashes.push({ type: 'maximin_poison_thrust', angle: aim, range: thrustRange, life: 0.20, maxLife: 0.20 });
    damageArea(player.x, player.y, thrustRange, aim, 0.46, rawDmg * 0.90, 8, { element: 'dark', isPhysSkill: true, onTargetHit: trySpawnPoisonMist });
    delayedActions.push({ delay: 0.10, fn: () => { slashes.push({ type: 'maximin_poison_slash', angle: aim, range: slashRange, arc: 2.05, dir: -1, isSuper: true, life: 0.20, maxLife: 0.20 }); damageArea(player.x, player.y, slashRange, aim, 2.05, rawDmg, 10, { element: 'dark', isPhysSkill: true, onTargetHit: trySpawnPoisonMist }); } });
    delayedActions.push({ delay: 0.20, fn: () => { slashes.push({ type: 'maximin_poison_slash', angle: aim, range: slashRange * 1.08, arc: 2.15, dir: 1, isSuper: true, life: 0.22, maxLife: 0.22 }); damageArea(player.x, player.y, slashRange * 1.08, aim, 2.15, rawDmg * 1.15, 14, { element: 'dark', isPhysSkill: true, onTargetHit: trySpawnPoisonMist }); } });
    sk.timer = sk.baseCd * cdFactor;
    return true;
  }

  // 3. 雙手劍起手【聚氣斬】：單體重劈（+10% 暴率）＋擊殺 100% 完整傷害繼承擴散光波
  if (id === 'charge_slash') {
    const lockRange = 210 * effArea;
    const target = findTargetEnemy(lockRange, tMode, getVisibleSkillTargets(lockRange));
    if (!target) { sk.timer = 0; return true; }
    const tx = target.x, ty = target.y, aim = Math.atan2(ty - player.y, tx - player.x);
    const waveRadius = 115 * (st.lv >= 6 ? 1.32 : (st.lv >= 3 ? 1.15 : 1.0)) * effArea;
    const extraCd = st.lv >= 8 ? 0.88 : (st.lv >= 6 ? 0.92 : (st.lv >= 3 ? 0.96 : 1.0));

    slashes.push({ type: 'maximin_charge_cleave', x: tx, y: ty, angle: aim, life: 0.24, maxLife: 0.24 });
    const tIdx = enemies.indexOf(target);
    if (tIdx !== -1 && !target.isDead) {
      const hpBefore = target.hp;
      hitEnemy(tIdx, rawDmg, { element: 'physical', isPhysSkill: true, bonusCritFn: () => 0.10 });
      if (target.isDead || target.hp <= 0) {
        slashes.push({ type: 'maximin_kill_wave', x: tx, y: ty, range: waveRadius, life: 0.30, maxLife: 0.30 });
        damageArea(tx, ty, waveRadius, 0, Math.PI * 2, Math.max(rawDmg, hpBefore), 16, { element: 'physical', isPhysSkill: true, bonusCritFn: () => 0.10 });
      }
    }
    sk.timer = sk.baseCd * cdFactor * extraCd;
    return true;
  }

  // 4. 雙手劍一轉超武【滿月斬】：浮現滿月並從正中央切開，最多 6 刀逐刀漸進（0.065s/刀）跳出傷害
  if (id === 'full_moon') {
    const lockRange = 250 * effArea;
    const target = findTargetEnemy(lockRange, tMode, getVisibleSkillTargets(lockRange));
    if (!target) { sk.timer = 0; return true; }
    const cx = target.x, cy = target.y, moonR = (135 + st.lv * 12) * effArea;
    const lRes = typeof getResonanceParams === 'function' ? getResonanceParams('lightning') : null;
    slashes.push({ type: 'maximin_full_moon', x: cx, y: cy, range: moonR, life: 0.48, maxLife: 0.48 });

    const hitCounts = new Map();
    for (let h = 0; h < 6; h++) {
      const execMoonHit = () => {
        const inMoon = enemies.filter(e => !e.isDead && Math.hypot(e.x - cx, e.y - cy) <= moonR + e.radius);
        const victim = inMoon.length > 0 ? inMoon[h % inMoon.length] : null;
        if (!victim || victim.isDead) return;
        const curCnt = hitCounts.get(victim) || 0;
        hitCounts.set(victim, curCnt + 1);
        const vIdx = enemies.indexOf(victim);
        if (vIdx !== -1) {
            const hadShock = (victim.shockTimer || 0) > 0;
            const slashSpan = Math.max(58, moonR * 0.72);
            slashes.push({ type: 'maximin_charge_cleave', x: victim.x, y: victim.y, span: slashSpan, angle: -Math.PI / 2 + ((h % 3) - 1) * 0.52, life: 0.18, maxLife: 0.18 });
            hitEnemy(vIdx, rawDmg * Math.pow(0.80, curCnt), { element: 'physical', isPhysSkill: true, bonusCritFn: () => 0.15 }); 
          if (hadShock && lRes && (victim.chainIcd || 0) <= 0) {
            victim.chainIcd = 0.25;
            let curSrc = victim; const visited = new Set([victim]);
            for (let j = 0; j < (lRes.jumps || 3); j++) {
              let nextIdx = -1, minD = 260;
              for (let k = 0; k < enemies.length; k++) {
                const cand = enemies[k];
                if (cand && !cand.isDead && !visited.has(cand)) { const d = Math.hypot(cand.x - curSrc.x, cand.y - curSrc.y); if (d < minD) { minD = d; nextIdx = k; } }
              }
              if (nextIdx === -1) break;
              const nextE = enemies[nextIdx]; visited.add(nextE);
              lightnings.push({ x1: curSrc.x, y1: curSrc.y, x2: nextE.x, y2: nextE.y, life: 0.24, kind: 'overload' });
              hitEnemy(nextIdx, rawDmg * lRes.chainMult, { element: 'lightning', isChain: true });
              curSrc = nextE;
            }
          }
        }
      };
      if (h === 0) execMoonHit(); else delayedActions.push({ delay: h * 0.065, fn: execMoonHit });
    }
    sk.timer = sk.baseCd * cdFactor;
    return true;
  }

    // 5. 彎刀起手【風輪斬】：向前推進的高速旋轉青風飛輪切割路徑敵群（LV.4 3段、LV.7 4段）
    if (id === 'wind_wheel') {
      const wheels = st.lv >= 7 ? 4 : (st.lv >= 4 ? 3 : 2);
      const wheelR = 62 * (st.lv >= 6 ? 1.25 : (st.lv >= 3 ? 1.12 : 1.0)) * effArea;
      const travelDist = 145 * effArea;
      const target = findTargetEnemy(travelDist + wheelR, tMode, getVisibleSkillTargets(travelDist + wheelR));
      if (!target) { sk.timer = 0; return true; }
      const aim = Math.atan2(target.y - player.y, target.x - player.x); 
      const extraCd = st.lv >= 8 ? 0.87 : (st.lv >= 6 ? 0.91 : (st.lv >= 3 ? 0.95 : 1.0));

    for (let w = 0; w < wheels; w++) {
      const execWheel = () => {
        const spreadAng = aim + (w - (wheels - 1) / 2) * 0.20;
        const endX = player.x + Math.cos(spreadAng) * (travelDist * 0.65);
        const endY = player.y + Math.sin(spreadAng) * (travelDist * 0.65);
        slashes.push({ type: 'maximin_wind_wheel', x: player.x, y: player.y, angle: spreadAng, range: wheelR, travelDist, life: 0.28, maxLife: 0.28 });
        damageArea(endX, endY, wheelR * 1.25, 0, Math.PI * 2, rawDmg, 8, {
          element: 'wind',
          isPhysSkill: true,
          onTargetHit: (e) => applyStatusTagsOnHit(e, ['wind'], spellBase, cs, { isMelee: true })
        });
      };
      if (w === 0) execWheel();
      else delayedActions.push({ delay: w * 0.11, fn: execWheel });
    }
    sk.timer = sk.baseCd * cdFactor * extraCd;
    return true;
  }

       // 6. 彎刀一轉超武【氣漩飛花】：0.00s ➔ 0.10s ➔ 0.20s ➔ 0.30s 四段高速櫻青花刃連斬
       if (id === 'petal_vortex') {
        const slashR = (145 + st.lv * 16) * effArea;
        if (!findTargetEnemy(slashR + 30, tMode, getVisibleSkillTargets(slashR + 30))) { sk.timer = 0; return true; }
        const hasWindPartner = typeof ownedSkills !== 'undefined' && !!ownedSkills.windblade;
        const windRes = (hasWindPartner && typeof getResonanceParams === 'function') ? getResonanceParams('wind') : null;
    
        for (let s = 0; s < 4; s++) {
          const execPetalSlash = () => {
            const baseAng = player.facingAngle + s * (Math.PI * 0.5);
            slashes.push({ type: 'maximin_petal_slash', angle: baseAng, range: slashR, step: s, life: 0.20, maxLife: 0.20 });
            damageArea(player.x, player.y, slashR, 0, Math.PI * 2, rawDmg, 6, {
              element: 'wind',
              isPhysSkill: true,
              onTargetHit: (e) => {
                const hadWind = (e.windTimer || 0) > 0;
                applyStatusTagsOnHit(e, ['wind'], spellBase, cs, { isMelee: true });
                if (hadWind && windRes && !e.isDead && Math.random() < 0.35) {
                  const other = enemies.find(cand => cand !== e && isVisibleSkillTarget(cand) && Math.hypot(cand.x - e.x, cand.y - e.y) <= 320);
                  if (other) {
                    const a = Math.atan2(other.y - e.y, other.x - e.x);
                    projectiles.push({ type: 'wind', elem: 'wind', isPhysSkill: true, x: e.x, y: e.y, vx: Math.cos(a) * 580, vy: Math.sin(a) * 580, radius: 8, dmg: rawDmg * windRes.burstMult, pierce: 1, life: 0.75, hitSet: new Set([e]) });
                  }
                }
              }
            });
          };
          if (s === 0) execPetalSlash();
          else delayedActions.push({ delay: s * 0.10, fn: execPetalSlash });
        }
        sk.timer = sk.baseCd * cdFactor;
        return true;
      }
    
    // 7. 二轉預留超武（青龍怒哮 / 米斯特拉爾魔劍解放 / 暴風之眼）
    if (id === 'azure_dragon' || id === 'mistral_blade' || id === 'eye_of_storm') {
      const r = (id === 'azure_dragon' ? 240 : 185) * effArea;
      if (!findTargetEnemy(r + 30, tMode, getVisibleSkillTargets(r + 30))) { sk.timer = 0; return true; }
      const elem = id === 'mistral_blade' ? 'dark' : 'wind';
      slashes.push({ type: 'boris_earth_circle', x: player.x, y: player.y, range: r, arc: Math.PI * 2, life: 0.30, maxLife: 0.30 }); 
    damageArea(player.x, player.y, r, 0, Math.PI * 2, rawDmg, 16, {
    element: elem, isPhysSkill: true,
    onTargetHit: (e) => applyStatusTagsOnHit(e, [elem], spellBase, cs, { isMelee: true })
    });
    sk.timer = sk.baseCd * cdFactor;
    return true;
    }
    return false;
    }
