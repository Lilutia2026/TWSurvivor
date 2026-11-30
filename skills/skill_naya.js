// 娜雅特蕾依（小娜 / naya）專屬技能與輔助庫（V3.4 統一大卡池純招式標籤版・共 17 張卡片）
const NAYA_PASSIVES = {
  shadow_edge: {
    name: '🗡️ 暗影淬刃', reqChar: ['naya'], skillTags: ['naya_unique'], maxLv: 5,
    desc: '每級全技能暴擊率 +4%、暴擊傷害 +8%（短劍【劍氣】滿級昇華鑰匙）'
  },
  assassination: {
    name: '🔪 暗殺本能', reqChar: ['naya'], skillTags: ['naya_unique'], maxLv: 5,
    desc: '每級暴擊傷害 +10%；S+H 雙修技能命中時有 4%/Lv 機率召喚緋紅影分身補斬（造成 55% 物理傷害，啟動影咒共鳴額外 +10% 機率並必傳【暗蝕】，短刀【心】昇華鑰匙）'
  },
  thunder_step: {
    name: '⚡ 疾雷身法', reqChar: ['naya'], skillTags: ['naya_unique'], maxLv: 5,
    desc: '每級物理技能最終傷害 +5%、近戰與範圍技能範圍 +5%（雙斧【連牙斬】滿級昇華鑰匙）'
  },
  leaf_ninja: {
    name: '🍃 木葉隱忍術', reqChar: ['naya'], skillTags: ['naya_unique'], maxLv: 5,
    desc: '每級移動速度 +6%、物理與魔法減傷各 +2%；受單次超過 15% 最大生命重擊或致命傷時觸發「替身木樁」瞬移閃避並無敵 1.5s（冷卻 30s ➔ 18s）'
  },
  smoke_screen: {
    name: '🌫️ 煙幕', reqChar: ['naya'], skillTags: ['naya_unique'], maxLv: 5,
    desc: '每 4.5s（滿級 3.3s）鎖定一名敵人投擲 3.0s 屬性煙幕（減速 20%，每 0.33s 獨立檢定 6%/Lv 附加異常：短劍【寒氣】／短刀【暗蝕】／雙斧【感電】）'
  }
};

const NAYA_SKILLS = {
  // === 短劍（S 刺擊型）起手與一轉昇華 ===
  sword_qi: {
    name: '劍氣', icon: '🗡️', evoName: '貫氣劍式', evoIcon: '💠',
    reqChar: ['naya'], skillTags: ['sword_qi'], reqWeaponTypes: ['dagger'],
    type: 'physical', element: 'physical', statusTags: [], statTags: ['S'], behaviorTags: ['melee', 'aoe'], maxLv: 8,
    baseDmg: 27, perLv: 9, baseCd: 0.75, canEvolve: true, reqPassive: 'shadow_edge', evoSkillId: 'pierce_qi', disableWhenEvo: true,
    evoDesc: '【劍技・物理・冰・S・遠程・範圍】突刺出超長緋紅高壓螺旋氣砲（無限穿透），機率觸發 1x～4x 氣勁倍增爆發。',
    desc: '【劍技・物理・S・近戰・範圍】向前方高速突刺出窄圓錐緋紅忍術劍氣，整道錐光範圍內敵人皆承受 100% 傷害（LV.7 起暴率 +10%）。'
  },
  pierce_qi: {
    name: '貫氣劍式', icon: '💠', reqChar: ['naya'], skillTags: ['naya_unique'], reqWeaponTypes: ['dagger'],
    isSuperWeapon: true, evoFrom: 'sword_qi', resonancePartner: 'ice1',
    type: 'physical', element: 'ice', statusTags: [], statTags: ['S'], behaviorTags: ['ranged', 'aoe'], maxLv: 3,
    baseDmg: 48, perLv: 16, baseCd: 0.90, canEvolve: false,
    resonanceDesc: '需同時持有【❄️ 冰彈術】啟動：命中【寒氣】或【凍結】目標時，從目標身後向扇形後方延伸出 1.5s 霜寒冰霧。',
    desc: '【劍技・物理・冰・S・遠程・範圍】向前方轟出超長緋紅高壓螺旋氣砲（全段 100% 傷、無限穿透），機率觸發 1x / 2x / 3x / 4x 氣勁倍增傷害。'
  },

   // === 短刀（S+H 複合型）起手與一轉昇華 ===
   kunai_throw: {
    name: '苦無', icon: '🎯', evoName: '分身亂擊', evoIcon: '👥',
    reqChar: ['naya'], skillTags: ['kunai_throw'], reqWeaponTypes: ['dual_blade'],
    type: 'physical', element: 'physical', statusTags: [], statTags: ['S', 'H'], behaviorTags: ['ranged', 'projectile'], maxLv: 8,
    baseDmg: 15, perLv: 4, baseCd: 0.85, canEvolve: true, reqPassive: 'assassination', evoSkillId: 'shadow_clone', disableWhenEvo: true,
    evoDesc: '【忍術・物理・暗・S+H・近戰】同時召喚多名緋紅影分身包圍目標，短暫停頓後齊斬並瞬移至 180° 後方；擊殺可連鎖追加一輪。',
    desc: '【忍術・物理・S+H・遠程・射彈】向多名敵人分頭遞進連射苦無（LV.8 達 6 發，可被前排攔截，目標不足時集中射擊同一目標，自帶 +10% 暴率）。'
  },

  shadow_clone: {
    name: '分身亂擊', icon: '👥', reqChar: ['naya'], skillTags: ['naya_unique'], reqWeaponTypes: ['dual_blade'],
    isSuperWeapon: true, evoFrom: 'kunai_throw', resonancePartner: 'dark_curse',
    type: 'physical', element: 'dark', statusTags: [], statTags: ['S', 'H'], behaviorTags: ['melee'], maxLv: 3,
    baseDmg: 38, perLv: 13, baseCd: 1.05, canEvolve: false,
    resonanceDesc: '需同時持有【🌑 暗咒術】啟動：分身齊斬命中【暗蝕】目標追加 35%～55% 暗影背刺傷，且暗殺本能影分身率額外 +10%。',
    desc: '【忍術・物理・暗・S+H・近戰】同時召喚 3～4 名影分身隨機現身目標身邊，短暫停頓後純單體齊斬並穿身瞬移至 180° 後方（擊殺連鎖再一輪）。'
  },

  // === 雙斧（H 劈砍型）一轉昇華（起手技複用共用連牙斬 renga） ===
  thunder_fang: {
    name: '雷鳴雙牙', icon: '⚡', reqChar: ['naya'], skillTags: ['naya_unique'], reqWeaponTypes: ['axe'],
    isSuperWeapon: true, evoFrom: 'renga', resonancePartner: 'thunder1',
    type: 'physical', element: 'lightning', statusTags: [], statTags: ['H'], behaviorTags: ['melee', 'aoe'], maxLv: 3,
    baseDmg: 34, perLv: 11, baseCd: 1.25, canEvolve: false,
    resonanceDesc: '需同時持有【⚡ 落雷術】啟動：命中【感電】目標時劈下高壓紫電落雷，且地面電流軌跡每跳有 30% 機率附加【感電】。',
    desc: '【刀技・物理・雷・H・近戰・範圍】貼地左右交叉揮出 2 道紫電雙斧重劈，第 3 刀向前推出 230 px 紫電月牙波並留下 1.0s 電流軌跡。'
  },

   // === 娜雅一轉通用獨立主動（三武器皆可抽、不昇華） ===
   shuriken_throw: {
    name: '手裡劍', icon: '✴️', reqChar: ['naya'], skillTags: ['shuriken_throw'], reqWeaponTypes: ['dagger', 'dual_blade', 'axe'],
    type: 'physical', element: 'physical', statusTags: [], statTags: ['S', 'H'], behaviorTags: ['ranged', 'projectile'], maxLv: 8,
    baseDmg: 22, perLv: 7, baseCd: 0.95, canEvolve: false,
    desc: '【忍術・物理・S+H・遠程・射彈】鎖定範圍內最多 5 名不同敵人投擲高速旋轉手裡劍直擊（無穿透、飛行途中不會被其他敵人攔截）。'
  },

  // === 二轉預留卡（reqJobTier: 2，共 6 張） ===
  miao_tribe: {
    name: '🌺 苗族血統', reqChar: ['naya'], skillTags: ['naya_unique'], reqJobTier: 2, isPassive: true, maxLv: 5,
    desc: '【二轉預留被動】大幅提升對異常狀態敵人的暴擊傷害與雙重異常抗性，強化苗疆秘傳戰鬥體質。'
  },
  flower_butterfly: {
    name: '花蝶亂舞', icon: '🦋', reqChar: ['naya'], skillTags: ['naya_unique'], reqJobTier: 2, reqWeaponTypes: ['dagger', 'dual_blade', 'axe'],
    type: 'physical', element: 'physical', statusTags: [], statTags: ['H'], behaviorTags: ['melee', 'aoe'], maxLv: 8,
    baseDmg: 38, perLv: 13, baseCd: 1.15, canEvolve: false,
    desc: '【二轉預留・体術・H】如飛舞花間的蝴蝶般高速穿梭敵陣發動多段華麗斬擊。'
  },
  wild_cat: {
    name: '狂貓', icon: '🐾', reqChar: ['naya'], skillTags: ['naya_unique'], reqJobTier: 2, reqWeaponTypes: ['dagger', 'dual_blade', 'axe'],
    type: 'physical', element: 'physical', statusTags: [], statTags: ['S'], behaviorTags: ['melee'], maxLv: 8,
    baseDmg: 35, perLv: 12, baseCd: 1.00, canEvolve: false,
    desc: '【二轉預留・陽忍術・S】鎖定單一強敵發動狂暴如貓的高頻率連環突刺撕裂。'
  },
  ninja_firebomb: {
    name: '忍術・投爆', icon: '💣', reqChar: ['naya'], skillTags: ['naya_unique'], reqJobTier: 2, reqWeaponTypes: ['dagger', 'dual_blade', 'axe'],
    type: 'physical', element: 'fire', statusTags: ['fire'], statTags: ['S', 'H'], behaviorTags: ['ranged', 'aoe'], maxLv: 8,
    baseDmg: 42, perLv: 14, baseCd: 1.35, canEvolve: false,
    desc: '【二轉預留・打擊系・火】投擲高爆忍術火藥彈引發烈焰爆破，並與【手裡劍】產生爆破聯動。'
  },
  ninja_burst: {
    name: '忍術・爆', icon: '💥', reqChar: ['naya'], skillTags: ['naya_unique'], reqJobTier: 2, reqWeaponTypes: ['dagger', 'dual_blade', 'axe'],
    type: 'physical', element: 'fire', statusTags: ['fire'], statTags: ['H'], behaviorTags: ['aoe'], maxLv: 8,
    baseDmg: 48, perLv: 16, baseCd: 1.45, canEvolve: false,
    desc: '【二轉預留・刀技系・火】引爆周身起爆符陣列，對大範圍敵群造成毀滅性炎爆傷害。'
  },
  ninja_trap: {
    name: '忍術・隱爆', icon: '🧨', reqChar: ['naya'], skillTags: ['naya_unique'], reqJobTier: 2, reqWeaponTypes: ['dagger', 'dual_blade', 'axe'],
    type: 'physical', element: 'fire', statusTags: ['fire'], statTags: ['S', 'H'], behaviorTags: ['zone', 'aoe'], maxLv: 8,
    baseDmg: 40, perLv: 13, baseCd: 1.50, canEvolve: false,
    desc: '【二轉預留・共通系・火】於戰場埋設隱形起爆陷阱，敵人踩踏時觸發連鎖連環引爆。'
  }
};

function triggerNayaSkill(id, st, sk, rawDmg, cdFactor, areaFactor, spellBase, cs, tMode) {
  const tStepArea = 1 + ((typeof ownedPassives !== 'undefined' && ownedPassives.thunder_step) || 0) * 0.05;
  const effArea = areaFactor * tStepArea;

  if (id === 'sword_qi') {
    const range = (200 + (st.lv - 1) * 8) * effArea;
    const arc = (st.lv >= 4 ? 0.30 : 0.26);
    const baseW = (st.lv >= 4 ? 22 : 18) * effArea;
    const target = findTargetEnemy(range + 220, tMode);
    const aimAng = target ? Math.atan2(target.y - player.y, target.x - player.x) : player.facingAngle;
    const cdScale = st.lv >= 7 ? 0.80 : (st.lv >= 4 ? 0.90 : 1.0);
    slashes.push({ type: 'aurora_needle', angle: aimAng, range, baseW, isNayaCrimson: true, life: 0.20, maxLife: 0.20 });
    damageArea(player.x, player.y, range, aimAng, arc, rawDmg, 10, {
      element: 'physical', isPhysSkill: true,
      bonusCritFn: () => (st.lv >= 7 ? 0.10 : 0)
    });
    sk.timer = sk.baseCd * cdScale * cdFactor;
    return true;
  }

  if (id === 'pierce_qi') {
    const range = (320 + (st.lv - 1) * 30) * effArea;
    const width = (56 + (st.lv - 1) * 8) * effArea;
    const target = findTargetEnemy(range + 180, tMode);
    const aimAng = target ? Math.atan2(target.y - player.y, target.x - player.x) : player.facingAngle;
    const cosA = Math.cos(aimAng), sinA = Math.sin(aimAng);
    const p2 = 0.25 + (st.lv - 1) * 0.02, p3 = 0.15 + (st.lv - 1) * 0.02, p4 = 0.10 + (st.lv - 1) * 0.01;
    let maxMult = 1.0;

    const hasIcePartner = typeof ownedSkills !== 'undefined' && !!ownedSkills.ice1 && !ownedSkills.ice1.disabled;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (!e || e.isDead) continue;
      const dx = e.x - player.x, dy = e.y - player.y;
      const along = dx * cosA + dy * sinA;
      const perp = Math.abs(-dx * sinA + dy * cosA);
      if (along >= -10 && along <= range + e.radius && perp <= (width / 2) + e.radius) {
        const wasChilledOrFrozen = (e.freezeTimer || 0) > 0 || (e.chillStacks || 0) > 0;
        const roll = Math.random();
        let mult = 1.0;
        if (roll < p4) mult = 4.0;
        else if (roll < p4 + p3) mult = 3.0;
        else if (roll < p4 + p3 + p2) mult = 2.0;
        if (mult > maxMult) maxMult = mult;

        if (mult > 1) {
          damageTexts.push({ x: e.x, y: e.y - e.radius - 18, txt: `💥${mult}x`, color: mult >= 4 ? '#f43f5e' : '#fbbf24', fontSize: 15, life: 0.65 });
        }
        hitEnemy(i, rawDmg * mult, { element: 'physical', isPhysSkill: true });
        const nowSec = typeof gameTime !== 'undefined' ? gameTime : performance.now() / 1000;
        if (hasIcePartner && wasChilledOrFrozen && !e.isDead && nowSec >= (e.nayaIceMistNextTime || 0)) {
          e.nayaIceMistNextTime = nowSec + 0.55;
          const mistR = 125 * effArea;
          const mistDmg = rawDmg * 0.40;
          zones.push({
            kind: 'naya_ice_cone', x: e.x, y: e.y, angle: aimAng,
            radius: mistR, arc: 1.25, life: 1.5, tickTimer: 0.35,
            dmg: mistDmg, lv: st.lv
          });
          damageTexts.push({ x: e.x, y: e.y - e.radius - 30, txt: `❄️寒霧`, color: '#7dd3fc', fontSize: 13, life: 0.65 });
          damageArea(e.x, e.y, mistR, aimAng, 1.25, mistDmg, 0, {
            element: 'ice', isPhysSkill: true, isDot: true,
            onTargetHit: (sub) => {
              if (typeof applyStatusTagsOnHit === 'function') applyStatusTagsOnHit(sub, ['ice'], spellBase, cs, { isMelee: false });
            }
          });
        }
      }
    }
    slashes.push({ type: 'naya_pierce_qi', x: player.x, y: player.y, angle: aimAng, length: range, width, mult: maxMult, life: 0.28, maxLife: 0.28 });
    sk.timer = sk.baseCd * cdFactor;
    return true;
  }

  if (id === 'kunai_throw') {
    const count = st.lv >= 8 ? 6 : (st.lv >= 7 ? 5 : (st.lv >= 5 ? 4 : (st.lv >= 4 ? 3 : (st.lv >= 2 ? 2 : 1))));
    const baseCritBonus = st.lv >= 5 ? 0.15 : 0.10;
    const initVisible = getVisibleSkillTargets(720);
    if (initVisible.length === 0) { sk.timer = 0; return true; }
    const hitCounterMap = new Map();
    const assignedTargets = new Set();

    for (let k = 0; k < count; k++) {
      const fireKunai = () => {
        const visible = getVisibleSkillTargets(720);
        if (visible.length === 0) return;
        visible.sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
        const unpicked = visible.filter(cand => !assignedTargets.has(cand));
        const curT = unpicked.length > 0 ? unpicked[0] : visible[k % visible.length];
        assignedTargets.add(curT);
        const ang = Math.atan2(curT.y - player.y, curT.x - player.x);
        projectiles.push({
          type: 'naya_kunai', elem: 'physical', skillId: 'kunai_throw',
          isPhysSkill: true, isSHSkill: true, baseCritBonus,
          kunaiHitMap: hitCounterMap,
          x: player.x, y: player.y, vx: Math.cos(ang) * 760, vy: Math.sin(ang) * 760,
          radius: 8 * areaFactor, dmg: rawDmg, pierce: 1, life: 1.15, hitSet: new Set()
        });
      };
      if (k === 0) fireKunai();
      else if (typeof delayedActions !== 'undefined') delayedActions.push({ delay: k * 0.055, fn: fireKunai });
    }
    sk.timer = sk.baseCd * cdFactor;
    return true;
  }

  if (id === 'shadow_clone') {
    const cloneCount = st.lv >= 2 ? 4 : 3;
    const maxExtraWaves = 2;
    const visible = getVisibleSkillTargets(420);
    if (visible.length === 0) { sk.timer = 0; return true; }
    const hasDarkPartner = typeof ownedSkills !== 'undefined' && !!ownedSkills.dark_curse && !ownedSkills.dark_curse.disabled;
    const backstabMult = [0.35, 0.45, 0.55][Math.min(2, st.lv - 1)];

    const runCloneWave = (waveTargets, extraUsed) => {
      if (!waveTargets || waveTargets.length === 0) return;
      const assignments = waveTargets.map(t => {
        const ang = Math.random() * Math.PI * 2;
        const dist = 42 + Math.random() * 12;
        return {
          target: t,
          sx: t.x + Math.cos(ang) * dist,
          sy: t.y + Math.sin(ang) * dist,
          ex: t.x - Math.cos(ang) * dist,
          ey: t.y - Math.sin(ang) * dist
        };
      });
      // 第一拍：所有影分身同時現身擺架勢停頓 0.14s
      for (const a of assignments) {
        slashes.push({ type: 'naya_clone_stance', sx: a.sx, sy: a.sy, tx: a.target.x, ty: a.target.y, life: 0.15, maxLife: 0.15 });
      }
      // 第二拍：0.14s 後同時貫穿目標並瞬移至 180° 後方齊斬
      if (typeof delayedActions !== 'undefined') {
        delayedActions.push({
          delay: 0.14,
          fn: () => {
            let killsInWave = 0;
            const usedInWave = new Set(waveTargets);
            for (const a of assignments) {
              const t = a.target;
              if (!t || t.isDead) continue;
              const idx = enemies.indexOf(t);
              if (idx === -1) continue;
              const ex = t.x + (t.x - a.sx);
              const ey = t.y + (t.y - a.sy);
              slashes.push({ type: 'naya_clone_dash', x1: a.sx, y1: a.sy, x2: ex, y2: ey, tx: t.x, ty: t.y, life: 0.26, maxLife: 0.26 });
              const hadDark = (t.darkTimer || 0) > 0;
              hitEnemy(idx, rawDmg, { element: 'dark', isPhysSkill: true, isSHSkill: true });
              if (hasDarkPartner && hadDark && !t.isDead) {
                const curIdx = enemies.indexOf(t);
                if (curIdx !== -1) {
                  damageTexts.push({ x: t.x, y: t.y - t.radius - 16, txt: `🌑背刺`, color: '#c084fc', fontSize: 13, life: 0.55 });
                  hitEnemy(curIdx, rawDmg * backstabMult, { element: 'dark', isPhysSkill: true, isSHSkill: true, isCloneProc: true, hideText: true });
                }
              }
              if (t.isDead || t.hp <= 0 || enemies.indexOf(t) === -1) killsInWave++;
            }
            if (killsInWave > 0 && extraUsed < maxExtraWaves) {
              const alivePool = getVisibleSkillTargets(480).filter(cand => cand && !cand.isDead && cand.hp > 0);
              const nextPool = alivePool.filter(cand => !usedInWave.has(cand));
              const poolToPick = nextPool.length > 0 ? nextPool : alivePool;
              if (poolToPick.length > 0) {
                const shuffled = [...poolToPick].sort(() => Math.random() - 0.5);
                const nextWave = [];
                for (let c = 0; c < killsInWave; c++) {
                  nextWave.push(shuffled[c % shuffled.length]);
                }
                runCloneWave(nextWave, extraUsed + 1);
              }
            }
          }
        });
      }
    };

    const shuffledInit = [...visible].sort(() => Math.random() - 0.5);
    const initialTargets = [];
    for (let i = 0; i < cloneCount; i++) {
      initialTargets.push(shuffledInit[i % shuffledInit.length]);
    }
    runCloneWave(initialTargets, 0);
    sk.timer = sk.baseCd * cdFactor;
    return true;
  }

  if (id === 'thunder_fang') {
    const slashRange = (135 + st.lv * 10) * effArea;
    const waveLen = 230 * effArea;
    const waveW = (95 + st.lv * 10) * effArea;
    const target = findTargetEnemy(slashRange + 160, tMode);
    const aimAng = target ? Math.atan2(target.y - player.y, target.x - player.x) : player.facingAngle;
    const hasThunderPartner = typeof ownedSkills !== 'undefined' && !!ownedSkills.thunder1 && !ownedSkills.thunder1.disabled;

    const triggerResBolt = (e) => {
      const nowSec = typeof gameTime !== 'undefined' ? gameTime : performance.now() / 1000;
      if (!hasThunderPartner || (e.shockTimer || 0) <= 0 || e.isDead || nowSec < (e.nayaThResNextTime || 0)) return;
      e.nayaThResNextTime = nowSec + 0.45;
      const boltDmg = Math.max(1, rawDmg * (0.70 + st.lv * 0.13));
      lightnings.push({ x1: e.x + 16, y1: e.y - 165, x2: e.x, y2: e.y, life: 0.30, kind: 'purple' });
      lightnings.push({ x1: e.x - 14, y1: e.y - 150, x2: e.x, y2: e.y, life: 0.26, kind: 'purple' });
      slashes.push({ type: 'thunderwave', x: e.x, y: e.y, range: 105 * effArea, arc: Math.PI * 2, life: 0.24 });
      damageTexts.push({ x: e.x, y: e.y - e.radius - 26, txt: '⚡紫電', color: '#e879f9', fontSize: 14, life: 0.65 });
      damageArea(e.x, e.y, 105 * effArea, 0, Math.PI * 2, boltDmg, 6, { element: 'lightning' });
    };

    for (let s = 0; s < 2; s++) {
      const dirSign = s === 0 ? -1 : 1;
      const execCross = () => {
        slashes.push({ type: 'naya_thunder_x', angle: aimAng, range: slashRange, arc: 1.85, dir: dirSign, life: 0.20, maxLife: 0.20 });
        damageArea(player.x, player.y, slashRange, aimAng, 1.85, rawDmg, 12, {
          element: 'lightning', isPhysSkill: true,
          onTargetHit: triggerResBolt
        });
      };
      if (s === 0) execCross();
      else if (typeof delayedActions !== 'undefined') delayedActions.push({ delay: 0.11, fn: execCross });
    }

    if (typeof delayedActions !== 'undefined') {
      delayedActions.push({
        delay: 0.22,
        fn: () => {
          const cosA = Math.cos(aimAng), sinA = Math.sin(aimAng);
          slashes.push({ type: 'naya_thunder_crescent', x: player.x, y: player.y, angle: aimAng, length: waveLen, width: waveW, life: 0.26, maxLife: 0.26 });
          for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            if (!e || e.isDead) continue;
const dx = e.x - player.x, dy = e.y - player.y;
const along = dx * cosA + dy * sinA;
const perp = Math.abs(-dx * sinA + dy * cosA);
if (along >= -10 && along <= waveLen + e.radius && perp <= (waveW / 2) + e.radius) {
hitEnemy(i, rawDmg, { element: 'lightning', isPhysSkill: true });
triggerResBolt(e);
}
}
zones.push({
kind: 'naya_thunder_trail', x: player.x, y: player.y, angle: aimAng,
length: waveLen, width: waveW * 0.72, life: 1.0, tickTimer: 0.33,
dmg: rawDmg * (0.30 + st.lv * 0.05), shockChance: hasThunderPartner ? 0.30 : 0, lv: st.lv
});
}
});
}
sk.timer = sk.baseCd * cdFactor;
return true;
}
if (id === 'shuriken_throw') {
  const maxLocks = st.lv >= 7 ? 5 : (st.lv >= 5 ? 4 : (st.lv >= 3 ? 3 : 2));
  const visible = getVisibleSkillTargets(680);
  if (visible.length === 0) { sk.timer = 0; return true; }
  visible.sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
  const targets = visible.slice(0, maxLocks);
  for (const t of targets) {
    const ang = Math.atan2(t.y - player.y, t.x - player.x);
    projectiles.push({
      type: 'naya_shuriken', elem: 'physical', skillId: 'shuriken_throw',
      isPhysSkill: true, isSHSkill: true, isDirectLock: true, targetObj: t,
      targetX: t.x, targetY: t.y, speed: 700, spin: 0,
      x: player.x, y: player.y, vx: Math.cos(ang) * 700, vy: Math.sin(ang) * 700,
      radius: 11 * areaFactor, dmg: rawDmg, pierce: 1, life: 1.35, hitSet: new Set()
    });
  }
  sk.timer = sk.baseCd * cdFactor;
  return true;
}

return false;
}
CHAR_SKILL_REGISTRY.naya = { passives: NAYA_PASSIVES, skills: NAYA_SKILLS };
if (typeof registerGlobalPassives === 'function') registerGlobalPassives(NAYA_PASSIVES);
if (typeof registerGlobalSkills === 'function') registerGlobalSkills(NAYA_SKILLS);
