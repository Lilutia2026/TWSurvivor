// ============================================================================
// core/skill_exec.js — 主動技能發射器與技能狀態動態計算
// ============================================================================

function getElementalImpact(target, spread) {
  if (!spread) return target;
  const x = target.x + (Math.random() - 0.5) * spread;
  const y = target.y + (Math.random() - 0.5) * spread;
  return isPointInBattleViewport(x, y) ? { x, y } : target;
}

function getBonusSkillProjectiles(tags = [], stats) {
  return (tags.includes('射彈') || tags.includes('projectile')) ? (stats.extraProj || 0) : 0;
}

function getIceCrystalStats(level, config = GLOBAL_SKILL_POOL.ice3.iceCrystal) {
  const upgraded = level >= config.upgradeLv;
  return {
    ...config,
    orbCount: upgraded ? config.upgradedOrbCount : config.baseOrbCount,
    scatterDamageMult: upgraded ? config.upgradedScatterDamageMult : config.scatterDamageMult
  };
}

function getThunderBallStats(level, config = GLOBAL_SKILL_POOL.thunder3.thunderBall) {
  const extraBallsAndBounces = Math.floor(level / config.ballAndBounceEveryLv);
  return {
    ...config,
    ballCount: config.baseBallCount + extraBallsAndBounces,
    hitCount: config.baseHitCount + extraBallsAndBounces,
    arcCount: level >= config.extraArcLv ? config.upgradedArcCount : config.baseArcCount,
    arcHits: level >= config.extraJumpLv ? config.upgradedArcHits : config.baseArcHits
  };
}

// [第 1 段：被動／主動技能升級預覽與目前狀態敘述計算（第 1 ～ 105 行）]
function getPassiveGainText(id, lv) {
  const map = {
      might:      `全技能最終傷害 +${5 * lv}%`,
      cdr:        `全技能冷卻縮減 +${5 * lv}%`,
      area:       `全技能攻擊範圍 +${10 * lv}%`,
      crit:       `全技能暴擊率 +${4 * lv}%`,
      resonance:  `元素異常與共鳴傷害 +${12 * lv}%`,
      lucky:      `裝備袋與寶箱掉落率 +${20 * lv}%`,
      windBoot:   `移動速度 +${9 * lv}%`,
      heal:       `每秒自然回復 +${(1.2 * lv).toFixed(1)} 生命`,
      manaShield: `每 ${Math.max(5, 13 - lv)} 秒生成 ${10 + 5 * lv}% 最大生命護盾`,
      thorns:     `受碰撞反彈 DEF×${100 + 50 * lv}% 傷害並擊退`,
      fastsword:  `連擊觸發率 +${(2.5 * lv).toFixed(1)}%、全技能冷卻縮減 +${3 * lv}%`,
      guard:      `物理減傷 +${3 * lv}%、魔法減傷 +${(1.5 * lv).toFixed(1)}%`,
      dualMastery:`物理無視抗性 +${3 * lv}%、劍刀雙修物理傷害 +${2 * lv}%`,
      speedUp:    `移動速度 +${7 * lv}%、全技能暴擊率 +${2 * lv}%`,
      nobleFortune:`局內 Seed 獲取 +${15 * lv}%、經驗獲取 +${8 * lv}%`,
      haste:      `全技能冷卻縮減 +${8 * lv}%`,
      blessing:   `全技能最終傷害 +${3 * lv}%`,
      mageTalent: `無視怪物減傷抗性 +${3 * lv}%`,
      lightWall:  `物理減傷率 +${3 * lv}%`,
      magicShield:`魔法減傷率 +${3 * lv}%`,
      angelWish:  `賦予 1 次原地滿血復活與全屏淨化（代價：傷害 -10%、移速 -10%）`,
      greed:         `結算獲得 Seed 貨幣 +${15 * lv}%`,
      expBoost:      `局內經驗獲取 +${10 * lv}%`,
      curse:         `怪物生命、移速與刷怪頻率 +${10 * lv}%`,
      magnet:        `拾取範圍 +${20 * lv}%`,
      powerCrest:    `物理技能最終傷害 +${8 * lv}%（獨立乘區）｜代價：物減 -${4 * lv}%、魔減 -${3 * lv}%`,
      crimsonHeart:  `連擊觸發率 +${(2.5 * lv).toFixed(1)}%｜擊殺【點燃/破甲】敵人回復 ${(0.4 * lv).toFixed(1)}% 最大生命`,
      crimsonReaper: `攻擊命中獨立檢定 +${5 * lv}% 機率附加【點燃】、【點燃】燃燒傷 +${8 * lv}%`,
      provoke:       `挑釁光圈半徑 ${130 + 15 * lv}px｜每 0.33s 獨立 +${6 * lv}% 機率附加【破甲】`,
      lanceCharge:      `移動速度 +${6 * lv}%、近戰範圍 +${5 * lv}%、遠程槍氣速距 +${8 * lv}%`,
      bronzeBody:       `物理（碰撞）減傷 +${3 * lv}%、最大生命值 +${5 * lv}%`,
      dark_weaken:      `光環半徑擴大（${130 + 15 * lv}px）、敵受全傷 +${4 * lv}%、每 0.33 秒 +${6 * lv}% 機率附加【暗蝕】`,
      guardian_warrior: `全技能最終傷害 +${5 * lv}%、物理與魔法減傷各 +${2 * lv}%`,
      ice_mirror:       `冰屬性異常觸發率 +${6 * lv}%、對【凍結】目標暴擊傷害 +${6 * lv}%`,
      sword_priest:     `全技能暴擊率 +${3 * lv}%、全技能冷卻縮減 +${3 * lv}%`,
      jineman_survivor: `最大生命 +${5 * lv}%｜每擊殺 60 敵得 1 層披風（滿 5 層免死回 35% 血）`,
      red_moon_oath:    `全傷 +${8 * lv}%、異常率 +${5 * lv}%｜每秒耗 ${(0.6 * lv).toFixed(1)}% 當前生命，擊殺異常怪回 ${(0.15 * lv).toFixed(2)}% 最大生命`,
      ice_seal:         `冰系最終傷害 +${6 * lv}%、寒氣與凍結時間 +${10 * lv}%｜凍結時綻放冰花印記`,
      focus_hit:        `全技能暴擊率 +${6 * lv}%、紅爆（溢出暴擊）傷害倍率 +${6 * lv}%（目前紅爆 ${(1.5 + 0.06 * lv).toFixed(2)}x）`,
      wind_spirit:      `風系技能與【鎌鼬】傷害 +${12 * lv}%、風系命中延長【鎌鼬】+${(0.3 * lv).toFixed(1)} 秒`,
      boy_head_of_family:`局內 Seed 獲取 +${15 * lv}%、掉寶率 +${14 * lv}%｜拾取錢袋回復 1.5% 最大生命（冷卻 0.8s）`,
      capriccio:        `元素共鳴觸發傷害 +${14 * lv}%、異常狀態持續時間 +${8 * lv}%`,
      sword_wind_resonance:`太刀與劍技系最終傷害 +${7 * lv}%、無視減傷抗性 +${5 * lv}%`,
      cursed_magic_sword:`目標每帶 1 種異常增傷 +${6 * lv}%（HP ≤ 40% 再 +${8 * lv}%，承傷 +${3 * lv}%）`,
      slapstick_pair:   `移速 +${5 * lv}%、近戰與風系範圍 +${6 * lv}%｜對【鎌鼬/感電】目標暴傷 +${12 * lv}%`,
      shadow_edge:      `全技能暴擊率 +${4 * lv}%、暴擊傷害 +${8 * lv}%`,
      assassination:    `暴擊傷害 +${10 * lv}%｜S+H 雙修技能命中時 ${4 * lv}% 機率召喚緋紅影分身補斬（55% 物理傷）`,
      thunder_step:     `物理技能最終傷害 +${5 * lv}%、近戰與範圍技能範圍 +${5 * lv}%`,
      leaf_ninja:       `移動速度 +${6 * lv}%、雙減傷各 +${2 * lv}%｜受重擊或致命傷觸發替身木樁無敵 1.5s（冷卻 ${(30 - (lv - 1) * 3).toFixed(1)}s）`,
      smoke_screen:     `每 ${(4.5 - (lv - 1) * 0.3).toFixed(1)}s 投擲 3.0s 屬性煙幕（減速 20%、每 0.33s 以 ${6 * lv}% 機率依武器附加【寒氣/暗蝕/感電】）`
    };
    return map[id] || '';
  }

  function getSkillNextLvGain(id, sk, nextLv) {
    const stepDmg = Array.isArray(sk.dmgCurve)
      ? (sk.dmgCurve[Math.min(sk.dmgCurve.length - 1, nextLv - 1)] - sk.dmgCurve[Math.max(0, nextLv - 2)])
      : sk.perLv;
    const gains = [`基礎傷害 +${stepDmg}`];
    const skillState = ownedSkills[id];
    const currentPct = getEvolvedDamagePercent(skillState, nextLv - 1);
    const nextPct = getEvolvedDamagePercent(skillState, nextLv);
    if (nextPct > currentPct) gains.push(`昇華傷害回升至 ${nextPct}%`);
    if (nextLv === 4) {
      if (id === 'aurorathrust') gains.push('突刺距離 +25%、光束寬度 +15%');
      if (id === 'renga') gains.push('升級為前方扇形 3 連斬、範圍 +15%');
      if (id === 'senku') gains.push('劍氣射速與射程 +25%');
      if (id === 'enbu') gains.push('360° 迴旋範圍 +15%');
      if (id === 'windblade') gains.push('風刃穿透力提升至 2 名敵人');
      if (id === 'earth_slash') gains.push('X 型深黃地裂範圍擴大 +25%');
      if (id === 'ice_strike') gains.push('雨刷橫掃範圍擴大 +20%、寒氣附加率 +10%');
      if (id === 'dark_curse') gains.push('單體降咒鎖定目標增至 3 名');
    }
    if (nextLv === 6) {
      if (id === 'aurorathrust') gains.push('暴擊率 +12%');
      if (id === 'renga') gains.push('連擊觸發率 +12%');
      if (id === 'senku') gains.push('穿透衰減減半');
      if (id === 'enbu') gains.push('命中 ≥ 4 名敵人縮減 20% 冷卻');
      if (id === 'ice_strike') gains.push('掃擊末端額外射出 2 枚寒冰錐刺');
    }
    if (nextLv === 8) {
      if (id === 'aurorathrust') gains.push('刺擊穿透增傷 +20%');
      if (id === 'renga') gains.push('第 3 斬終結傷害提升至 1.30x');
      if (id === 'senku') gains.push('同時發射 2 發平行穿透劍氣');
      if (id === 'enbu') gains.push('暴擊率 +15%');
      if (id === 'earth_slash') gains.push('X 型交叉地裂附帶【破甲】檢定');
      if (id === 'dark_curse') gains.push('單體降咒鎖定目標增至 4 名');
    }
    if (id === 'aurora_lightning') {
      if (nextLv === 2) gains.push('雷電超載暴傷倍率提升至 +60%、對感電暴擊 +15%');
      if (nextLv === 3) gains.push('超載門檻降至每 4 次命中、暴傷倍率提升至 +70%');
    }
    if (id === 'renga_fire') {
      if (nextLv === 2) gains.push('火花觸發率升至 45%、劍傷灼印增傷提升至 +19%');
      if (nextLv === 3) gains.push('第 4 斬傷害 1.35x、劍傷灼印增傷提升至 +22%');
    }
    if (id === 'senku_wind') {
      gains.push('光柱射程 +10%');
      if (nextLv === 2) gains.push('真空風渦半徑擴大至 180px、下發光柱寬度 +20%');
      if (nextLv === 3) gains.push('風渦牽引強化、下發光柱寬度 +25%、對牽引/失衡壓制增傷 +15%');
    }

    if (id === 'fire1' && nextLv % 2 === 0) gains.push('火箭發射數量 +1 發');
    if (id === 'thunder1' && nextLv % 2 === 0) gains.push('落雷道數 +1 道');
    if ((id === 'fire4' || id === 'ice4') && nextLv % 3 === 0) gains.push('隕石數量 +1 顆');
    if (id === 'thunder4' && nextLv % 3 === 0) gains.push('落雷道數 +1 道');
    if (id === 'fire5' || id === 'ice5') gains.push('隕石數量 +1 顆、殘留領域擴大');
    if (id === 'thunder5') gains.push('落雷道數 +1 道、雷擊範圍擴大');
    if (id === 'holypoly') gains.push('聖光漩渦半徑擴大');
    if (id === 'ice2') gains.push('冰霧領域範圍 +6%');
    if (id === 'ice3' && nextLv === sk.iceCrystal.upgradeLv) {
      const ice = getIceCrystalStats(nextLv, sk.iceCrystal);
      gains.push(`基礎寒冰球增至 ${ice.orbCount} 顆、散射傷害提升至冰彈術基傷的 ${Math.round(ice.scatterDamageMult * 100)}%`);
    }
    if (id === 'thunder3') {
      const previous = getThunderBallStats(nextLv - 1, sk.thunderBall);
      const thunder = getThunderBallStats(nextLv, sk.thunderBall);
      if (thunder.ballCount !== previous.ballCount) gains.push(`基礎雷球增至 ${thunder.ballCount} 顆，每顆最多命中 ${thunder.hitCount} 名敵人`);
      if (thunder.arcCount !== previous.arcCount) gains.push(`每次撞擊最多引動 ${thunder.arcCount} 條電弧`);
      if (thunder.arcHits !== previous.arcHits) gains.push(`每條電弧最多命中 ${thunder.arcHits} 名敵人`);
    }
    if ((id === 'windblade' || id === 'firearrow' || id === 'thunder') && nextLv % 3 === 0) gains.push('落雷數量 +1');
    if (id === 'armorbreak') {
      gains.push('扇形範圍 +4%');
      if (nextLv === 3) gains.push('扇形角度擴大至 126°、擊退力 +20%');
      if (nextLv === 5) gains.push('撞擊傷害提升至 65%、擊退力再 +20%');
      if (nextLv === 8) gains.push('命中【破甲】目標暴擊率 +20%');
    }
    if (id === 'earthhammer') {
      gains.push('震地範圍 +3%');
      if (nextLv === 3) gains.push('聖印異常觸發率額外 +15%');
      if (nextLv === 6) gains.push('震地冷卻額外縮減 15%');
      if (nextLv === 8) gains.push('震地範圍額外 +10%、本次暴擊率 +15%');
    }
    if (id === 'frenzyhammer') {
      if (nextLv === 2) gains.push('第 3 錘終結範圍擴大 +25%');
      if (nextLv === 3) gains.push('第 3 錘終結傷害提升至 1.35x');
    }
    if (id === 'healLight' && nextLv % 2 === 1) {
      const nextHeal = Math.min(2.0, 0.8 + Math.floor((nextLv - 1) / 2) * 0.3).toFixed(1);
      gains.push(`光陣回血提升至 ${nextHeal}%/秒`);
    }
    if (id === 'radiance' && nextLv % 5 === 0) gains.push('光陣持續時間 +0.5 秒');
    if (['enbu', 'radiance', 'ice2', 'thunder2', 'fire2', 'fire4', 'ice4', 'thunder4'].includes(id)) {
      gains.push('攻擊範圍擴大');
    }
    if (id === 'divinePrayer') {
      if (nextLv === 3 || nextLv === 6 || nextLv === 9) gains.push('基礎冷卻 -10%');
      if (nextLv === 4 || nextLv === 7 || nextLv === 10) gains.push('追尾光彈數量 +1 顆');
      if (nextLv === 8) gains.push('小範圍爆破半徑擴大');
    }
    if (id === 'spiralHammer') {
      if (nextLv === 3 || nextLv === 7) gains.push('基礎冷卻 -10%');
      if (nextLv === 3 || nextLv === 8) gains.push('判定半徑 +12%、擊退力道強化');
      if (nextLv === 5) gains.push('持續時間延長至 1.5s、擊退力道強化');
      if (nextLv === 10) gains.push('擊退力道最大化');
    }
    if (id === 'sky_whirl_spear' && nextLv === 4) gains.push('升級為前方扇形 3 連揮');
    if (id === 'shining_spear') {
      if (nextLv === 4) gains.push('槍陣突刺距離與寬度擴大 +25%');
      if (nextLv === 6) gains.push('連刺段數升級為 4 連刺');
      if (nextLv === 8) gains.push('暴擊率額外 +20%');
    }
    if (id === 'swallow_spear') {
      if (nextLv === 4) gains.push('同時鎖定敵人增至 2 名');
      if (nextLv === 6) gains.push('同時鎖定敵人增至 3 名');
      if (nextLv === 8) gains.push('擊中分裂小射彈增至 3 顆');
    }
    if (id === 'flame_spear_dance' && nextLv === 5) gains.push('烈焰爆破半徑擴大 +25%');
    if (id === 'eight_whirl' && nextLv === 5) gains.push('360° 旋槍半徑擴大 +20%');
    if (id === 'crimson_wave') gains.push('龍頭射程與矩形寬度大幅擴大（LV.3 滿級翻倍）');
    if (id === 'sky_fire_dragon') {
      gains.push('火龍範圍半徑擴大至 ' + (nextLv === 2 ? '175px' : '205px（與滿級挑釁光圈同大）'));
      if (nextLv === 3) gains.push('火龍連擊段數提升至 4 段');
    }
    if (id === 'red_dragon_sky' && nextLv === 3) gains.push('赤蓮神龍增至 3 條');
    if (id === 'earth_quake') {
      gains.push('圓形地裂範圍 +15%、對【破甲】目標暴傷提升至 +' + (nextLv === 2 ? '20%' : '25%'));
    }
    if (id === 'ice_strike_evo') {
      gains.push('雨刷範圍 +15%、無傷害追蹤寒霜彈增至 ' + (nextLv === 2 ? '5' : '6') + ' 枚、單體碎冰傷提升至 ' + (nextLv === 2 ? '120%' : '140%'));
    }
    if (id === 'shadow_sword') {
      gains.push('加長矩形長度 +15%、雙暗影分身追擊傷害提升至 ' + (nextLv === 2 ? '80%' : '90%'));
    }
    if (id === 'sky_earth_wave') {
      gains.push('三道同心圓半徑擴大、已有【破甲】目標暴傷與無視抗性提升');
    }
    if (id === 'ice_breaker') {
      gains.push('破魔冰刃範圍 +15%、單體碎冰額外傷提升至 ' + (nextLv === 2 ? '175%' : '200%'));
    }
    if (id === 'inherited_sword') {
      gains.push('猛虎扇形範圍 +15%、第 5 段終結斬傷害提升至 ' + (nextLv === 2 ? '135%' : '150%'));
    }
    if (id === 'poison_slash') {
      if (nextLv === 3 || nextLv === 6) gains.push('斬擊範圍 +10%、冷卻 -0.05s');
      if (nextLv === 5) gains.push('暗蝕異常觸發率額外 +10%');
      if (nextLv === 8) gains.push('冷卻 -0.05s（達標可昇華【劇毒狂斬】）');
    }
    if (id === 'charge_slash') {
      if (nextLv === 3 || nextLv === 6) gains.push('冷卻 -0.05s、擊殺擴散光波半徑 +15%');
      if (nextLv === 8) gains.push('冷卻 -0.05s（達標可昇華【滿月斬】）');
    }
    if (id === 'wind_wheel') {
      if (nextLv === 3 || nextLv === 6) gains.push('冷卻 -0.05s、風輪範圍 +12%');
      if (nextLv === 4) gains.push('升級為 3 段迴旋風輪');
      if (nextLv === 7) gains.push('升級為 4 段迴旋風輪');
      if (nextLv === 8) gains.push('冷卻 -0.05s（達標可昇華【氣漩飛花】）');
    }
    if (id === 'poison_slash_evo') gains.push('三連斬與劇毒霧氣跳傷大幅提升');
    if (id === 'full_moon') gains.push('滿月斬單刀倍率提升（最多 6 刀獨立斬擊）');
    if (id === 'petal_vortex') gains.push('花瓣風暴範圍與 4 段連斬倍率提升');
    if (id === 'sword_qi') {
      gains.push('突刺射程小幅延長');
      if (nextLv === 4) gains.push('冷卻縮短至 0.68s、劍氣寬度 +15%');
      if (nextLv === 7) gains.push('冷卻縮短至 0.60s、暴擊率 +10%');
    }
    if (id === 'pierce_qi') gains.push('高壓氣砲射程擴大、單體獨立檢定 2x～4x 高倍氣勁觸發率 +5%');
    if (id === 'kunai_throw') {
      if (nextLv === 2 || nextLv === 4 || nextLv === 5 || nextLv === 7 || nextLv === 8) gains.push('分頭遞進連射苦無 +1 發');
      if (nextLv === 5) gains.push('基礎暴擊率提升至 +15%');
    }
    if (id === 'shadow_clone') {
      if (nextLv === 2) gains.push('同時現身影分身增至 4 名');
      if (nextLv === 3) gains.push('影分身單體斬擊傷害大幅提升');
    }

    if (id === 'thunder_fang') gains.push('雙斧交叉斬與地面電流軌跡傷害大幅提升');
    if (id === 'shuriken_throw') {
      if (nextLv === 3 || nextLv === 5 || nextLv === 7) gains.push('鎖定直擊手裡劍上限 +1 枚');
    }

    return gains.join('、');
  }

  // 動態計算並彙整主動技能「目前等級」已累積的實際狀態敘述（供 Tooltip 與 ESC 面板顯示）
  function getSkillCurrentStatusText(id, sk, lv, isEvo) {
    const parts = [];
    if (id === 'fire1') parts.push(`單次發射 ${1 + Math.floor(lv / 2)} 發射彈`);
    if (id === 'holylight') {
      const extraShots = getBonusSkillProjectiles(sk.behaviorTags, getDerivedCombatStats());
      parts.push(`單次發射 ${1 + Math.floor(lv / 2) + extraShots} 發，每發可穿透 ${sk.projectileHitLimit - 1} 次，最多命中 ${sk.projectileHitLimit} 名敵人`);
    }
    if (id === 'radiance') {
      const radBonus = Math.round((lv - 1) * (50 / 9));
      const dur = (3.0 + Math.floor(lv / 5) * 0.5).toFixed(1);
      parts.push(`領域範圍 +${radBonus}%｜持續 ${dur} 秒，每 0.5 秒灼燒敵人，有機率附加【聖印】`);
    }
    if (id === 'fire3') parts.push(`環繞火球 ${4 + Math.floor(lv / 2)} 顆`);
    if (id === 'ice1') parts.push(`單次投射 ${1 + Math.floor(lv / 4)} 發（每發可彈跳 ${1 + Math.floor(lv / 2)} 次）`);
    if (id === 'ice2') parts.push(`領域範圍 +${(lv - 1) * 6}%｜基礎凍結觸發率 15%（受 MR 加成）`);
    if (id === 'fire2') parts.push(`單次投射 ${1 + Math.floor(lv / 3)} 發`);
    if (id === 'ice3') {
      const ice = getIceCrystalStats(lv, sk.iceCrystal);
      const bonus = getBonusSkillProjectiles(sk.behaviorTags, getDerivedCombatStats());
      parts.push(`寒冰球 ${ice.orbCount + bonus} 顆${bonus ? `（基礎 ${ice.orbCount} ＋ 額外 ${bonus}）` : ''}，每次碾壓為冰晶術基傷的 ${Math.round(ice.crushDamageMult * 100)}%`);
      parts.push(`畫面內有敵人時，每顆寒冰球約 ${ice.firstScatterDelay.toFixed(2)} 秒後首次散射，之後每 ${ice.scatterInterval.toFixed(2)} 秒發射 1 顆冰彈，傷害為冰彈術 LV.${ownedSkills.ice1?.lv || 1} 基傷的 ${Math.round(ice.scatterDamageMult * 100)}%`);
    }
    if (id === 'fire4' || id === 'ice4') parts.push(`單次召喚 ${1 + Math.floor(lv / 3)} 顆隕石`);
    if (id === 'thunder1') parts.push(`單次落下 ${3 + Math.floor(lv / 2)} 道單體落雷`);
    if (id === 'thunder2') parts.push(`雙段電環極限半徑 +${(lv - 1) * 5}%（0.7s 擴散／0.3s 回縮）`);
    if (id === 'thunder3') {
      const thunder = getThunderBallStats(lv, sk.thunderBall);
      const bonus = getBonusSkillProjectiles(sk.behaviorTags, getDerivedCombatStats());
      parts.push(`雷球 ${thunder.ballCount + bonus} 顆${bonus ? `（基礎 ${thunder.ballCount} ＋ 額外 ${bonus}）` : ''}，每顆最多命中 ${thunder.hitCount} 名敵人`);
      parts.push(`每次撞擊最多引動 ${thunder.arcCount} 條電弧，每條最多命中 ${thunder.arcHits} 名敵人，傷害為該顆雷球基傷的 ${Math.round(thunder.arcDamageMult * 100)}%`);
    }

    if (id === 'thunder4') parts.push(`單次落下 ${4 + Math.floor(lv / 2)} 道神雷`);
    if (id === 'thunder5') parts.push(`單次落下 ${4 + Math.floor(lv / 2)} 道紫霄神雷（附帶二次範圍電環）`);
    if (id === 'fire5') parts.push(`單次召喚 ${1 + Math.floor(lv / 2)} 顆天罰隕石（殘留灼燒火海）`);
    if (id === 'ice5') parts.push(`單次召喚 ${1 + Math.floor(lv / 2)} 顆太陰冰隕（殘留極凍冰霧）`);
    if (id === 'holypoly') parts.push(`牽引敵人 ${sk.zoneDuration} 秒，期間不造成傷害，每秒有機率附加 1 層【聖印】。`);
    if (id === 'windblade' || id === 'firearrow' || id === 'thunder') parts.push(`單次發動 ${1 + Math.floor(lv / 3)} 道`);
    if (id === 'windblade' && lv >= 4) parts.push('風刃穿透 2 名敵人');
    if (id === 'armorbreak') {
      const wType = (typeof saveData !== 'undefined' && saveData.equip && saveData.equip.weapon) ? saveData.equip.weapon.type : '';
      const slamPct = lv >= 5 ? 65 : 45;
      const radPct = (lv - 1) * 4;
      parts.push(`扇形範圍 +${radPct}%｜擊退撞擊 ${slamPct}% 傷害${wType === 'staff' ? '（法杖模式：僅疊聖印）' : ''}`);
      if (lv >= 3) parts.push('廣角 126°');
      if (lv >= 8) parts.push('破甲目標暴率 +20%');
    }
    if (id === 'earthhammer') {
      const radPct = (lv - 1) * 3 + (lv >= 8 ? 10 : 0);
      parts.push(`360° 零擊退震波（範圍 +${radPct}%）`);
      if (lv >= 3) parts.push('聖印機率 +15%');
      if (lv >= 6) parts.push('額外冷卻 -15%');
      if (lv >= 8) parts.push('震地暴率 +15%');
    }
    if (id === 'frenzyhammer') {
      const lRes = typeof getResonanceParams === 'function' ? getResonanceParams('holy') : null;
      const bMult = lRes ? lRes.hammerMult : 3.0;
      parts.push(`0.60s 三連重錘（聖印引爆 ${bMult.toFixed(2)}x [H+DEF×0.8]｜第 3 錘聖印率 +25%）`);
      if (lv >= 2) parts.push('第 3 錘範圍 1.25x');
      if (lv >= 3) parts.push('第 3 錘傷害 1.35x');
    }
    if (id === 'healLight') {
      const healPct = Math.min(2.0, 0.8 + Math.floor((lv - 1) / 2) * 0.3).toFixed(1);
      parts.push(`光陣每秒回復 ${healPct}% 最大生命（殘留光陣無傷害）`);
    }
    if (id === 'divinePrayer') {
      const bolts = 2 + Math.floor((lv - 1) / 3) + getBonusSkillProjectiles(sk.behaviorTags, getDerivedCombatStats());
      const blast = lv >= 8 ? '聖光爆破（範圍已擴大）' : '小範圍聖光爆破';
      parts.push(`召喚 ${bolts} 顆追尾光彈，落點引發${blast}。重複鎖定同一目標時，後續光彈傷害為 30%。`);
    }

    if (id === 'spiralHammer') {
      const dur = lv >= 5 ? 1.5 : 1.2;
      const radPct = (lv >= 3 ? 12 : 0) + (lv >= 8 ? 12 : 0);
      const kbPct = lv >= 10 ? 110 : (lv >= 8 ? 80 : (lv >= 5 ? 50 : (lv >= 3 ? 25 : 0)));
      parts.push(`旋轉持續 ${dur.toFixed(1)}s（每 0.3s 判定 1 次｜半徑 +${radPct}%｜擊退力 +${kbPct}%，撞怪觸發物理撞擊）`);
    }
    if (id === 'aurorathrust') parts.push(`窄圓錐突刺（末端100%／前端70%）${lv >= 4 ? '｜突刺距離+25%' : ''}${lv >= 6 ? '｜暴率+12%' : ''}${lv >= 8 ? '｜穿透傷+20%' : ''}`);
    if (id === 'renga') parts.push(`扇形 ${lv >= 4 ? 3 : 2} 連劈砍${lv >= 6 ? '｜連擊+12%' : ''}${lv >= 8 ? '｜第3斬1.30x' : ''}`);
    if (id === 'senku') parts.push(`單次發射 ${lv >= 8 ? 2 : 1} 道穿透新月劍氣${lv >= 4 ? '｜射程+25%' : ''}`);
    if (id === 'enbu') parts.push(`360° 迴旋刀斬${lv >= 4 ? '｜範圍+15%' : ''}${lv >= 6 ? '｜群怪減CD' : ''}${lv >= 8 ? '｜暴率+15%' : ''}`);
    if (id === 'aurora_lightning') {
      const needHits = lv >= 3 ? 4 : 5;
      const cdmg = (new Array(50, 60, 70))[Math.min(2, lv - 1)];
      parts.push(`3 道極光雷閃｜每累計 ${needHits} 命中觸發超載（下發距離+30%、暴傷+${cdmg}%）`);
    }
    if (id === 'renga_fire') {
      const spCh = lv >= 2 ? 45 : 35;
      const brPct = (new Array(16, 19, 22))[Math.min(2, lv - 1)];
      parts.push(`4 連烈焰重劈｜${spCh}% 機率火花掛灼印（物理增傷+${brPct}%，點燃再+8%）`);
    }
    if (id === 'senku_wind') {
      const wBon = (new Array(15, 20, 25))[Math.min(2, lv - 1)];
      const rBon = (lv - 1) * 10;
      parts.push(`遠距衝擊光柱（射程+${rBon}%）｜每 3 次施放捲起 2.0s 真空風渦（下發光柱寬度+${wBon}%${lv >= 3 ? '、壓制增傷+15%' : ''}）`);
    }

    if (id === 'sky_whirl_spear') parts.push(`扇形 ${lv >= 4 ? 3 : 2} 連揮`);
    if (id === 'shining_spear') parts.push(`前方 ${lv >= 6 ? 4 : 3} 連交錯閃耀槍陣（100% 全額傷）${lv >= 4 ? '｜範圍+25%' : ''}${lv >= 8 ? '｜暴率+20%' : ''}`);
    if (id === 'swallow_spear') {
      const locks = lv >= 6 ? 3 : (lv >= 4 ? 2 : 1);
      const splits = lv >= 8 ? 3 : 2;
      parts.push(`鎖定 ${locks} 敵｜擊中分裂 ${splits} 顆 50% 小槍氣`);
    }
    if (id === 'flame_spear_dance') parts.push(`近身單體 100% 直擊 ＋ 周邊 75% 烈焰爆破${lv >= 5 ? '（範圍+25%）' : ''}`);
    if (id === 'eight_whirl') parts.push(`自身 360° 圓形旋掃（半徑 ${lv >= 5 ? 132 : 110}px）`);
    if (id === 'crimson_wave') {
      const idx = Math.min(2, lv - 1);
      const rPx = new Array(280, 420, 560)[idx];
      const wPx = new Array(72, 108, 144)[idx];
      parts.push(`前方 ${rPx}×${wPx}px 矩形龍頭 3 段連擊｜對【破甲】無視 40% 抗性＋暴傷 +35%`);
    }
    if (id === 'sky_fire_dragon') {
      const rPx = new Array(145, 175, 205)[Math.min(2, lv - 1)];
      parts.push(`自身 360° 火龍（半徑 ${rPx}px）${lv >= 3 ? 4 : 3} 段重擊｜擊殺【點燃】觸發紅蓮爆碎`);
    }
    if (id === 'red_dragon_sky') parts.push(`喚出 ${lv >= 3 ? 3 : 2} 條赤蓮神龍範圍轟炸`);
    if (id === 'earth_slash') parts.push(`鎖定落點 X 型雙段深黃地裂（長度 +${Math.round((lv - 1) * (50 / 7))}%）${lv >= 8 ? '｜附帶【破甲】檢定' : ''}`);
    if (id === 'ice_strike') parts.push(`藍色雨刷式左右雙向橫掃${lv >= 4 ? '｜範圍+20%、寒氣率+10%' : ''}${lv >= 6 ? '｜畫面內有目標時，末端射 2 冰錐' : ''}`);
    if (id === 'dark_curse') parts.push(`鎖定 ${lv >= 8 ? 4 : (lv >= 4 ? 3 : 2)} 名敵人單體降咒＋異常目標追加 75% 單體暗影追擊`);
    if (id === 'earth_quake') parts.push(`鎖定目標圓形深黃地裂 2 段重擊（範圍 +${(lv - 1) * 15}%）｜對【破甲】目標暴傷 +${10 + lv * 5}%`);
    if (id === 'ice_strike_evo') parts.push(`藍色雨刷雙掃＋散射 ${3 + lv} 枚無傷追蹤寒霜彈｜【凍結】目標單體碎冰傷 +${80 + lv * 20}%`);
    if (id === 'shadow_sword') parts.push(`0.00s左掃➔0.14s右掃➔0.28s矩形重斬➔0.42s雙影分身動態交叉補刀（${50 + lv * 10}%×2）`);
    if (id === 'sky_earth_wave') parts.push(`自身中心 3 道遞增震盪波（第 3 道 2 段傷）｜受擊前已【破甲】目標暴傷 +${30 + lv * 10}%`);
    if (id === 'ice_breaker') parts.push(`3 道交錯藍色破魔冰刃｜【凍結】單體碎冰傷 +${125 + lv * 25}% 並擴散無傷寒氣波`);
    if (id === 'inherited_sword') parts.push(`前方 5 段漸進猛虎劈砍（75%➔85%➔95%➔105%➔${lv >= 3 ? 150 : (lv >= 2 ? 135 : 120)}%）`);
    if (id === 'poison_slash') parts.push(`突刺（40%）＋橫斬（60%）二連擊｜暗蝕檢定${lv >= 5 ? '（異常率+10%）' : ''}`);
    if (id === 'charge_slash') parts.push(`單體重劈（固定暴擊率+10%）｜擊殺時該下完整傷害 100% 繼承擴散光波`);
    if (id === 'wind_wheel') parts.push(`向前推進 ${lv >= 7 ? 4 : (lv >= 4 ? 3 : 2)} 段迴旋青風飛輪｜機率附加【鎌鼬】`);
    if (id === 'poison_slash_evo') parts.push(`突刺＋雙交叉橫斬三連擊｜命中【暗蝕】引爆 2.0s 毒霧（0.33s/跳）`);
    if (id === 'full_moon') parts.push(`滿月圓形範圍一刀切開，最多 6 刀獨立斬擊（單體疊加遞減 20%、固定暴率+15%）`);
    if (id === 'petal_vortex') parts.push(`櫻青花瓣風渦周身 4 段高速花刃連斬清場`);
    if (id === 'sword_qi') parts.push(`窄圓錐全段 100% 突刺氣刃${lv >= 4 ? '｜寬度+15%' : ''}${lv >= 7 ? '｜暴率+10%' : ''}`);
    if (id === 'pierce_qi') parts.push(`超長無限穿透氣砲（全段 100% 傷｜單體獨立 ${45 + lv * 5}% 機率觸發 2x～4x 倍增爆發）`);
    if (id === 'kunai_throw') {
      const kCount = lv >= 8 ? 6 : (lv >= 7 ? 5 : (lv >= 5 ? 4 : (lv >= 4 ? 3 : (lv >= 2 ? 2 : 1))));
      parts.push(`分頭遞進連射 ${kCount} 發苦無（可被攔截、目標不足時集中射擊｜基礎暴率 +${lv >= 5 ? 15 : 10}%）`);
    }
    if (id === 'shadow_clone') {
      const cCount = lv >= 2 ? 4 : 3;
      parts.push(`同時現身 ${cCount} 名影分身停頓後穿身 180° 純單體齊斬（每擊殺 1 名敵人補充 1 名影分身追斬，最多追加 2 輪）`);
    }

    if (id === 'thunder_fang') parts.push(`2 道貼地紫電交叉斬 ＋ 第 3 刀 230px 紫電月牙波（留下 1.0s 電流軌跡）`);
    if (id === 'shuriken_throw') {
      const sCount = lv >= 7 ? 5 : (lv >= 5 ? 4 : (lv >= 3 ? 3 : 2));
      parts.push(`鎖定範圍內最多 ${sCount} 名敵人發射直擊手裡劍（無穿透、不被沿途攔截）`);
    }

    if (isEvo && !sk.isSuperWeapon) parts.push('昇華增傷 +45%');
    const evolutionPct = getEvolvedDamagePercent(ownedSkills[id], lv);
    if (evolutionPct < 100) parts.push(`提前昇華・目前造成 ${evolutionPct}% 傷害，LV.3 恢復完整傷害`);
  
    return parts.length > 0 ? parts.join(' ｜ ') : '基礎初始狀態（LV.1）';
  }

  // [第 2 段：主動技能發射器 triggerSkills（接續第 105 行至檔案結尾）]
function triggerSkills(dt) {
    const cs = typeof getDerivedCombatStats === 'function' ? getDerivedCombatStats() : { statusDurMult: 1, statusChanceBonus: 0, extraProj: 0 };
    const spellBase = getSpellBase();
    for (const [id, st] of Object.entries(ownedSkills)) {
      const sk = ACTIVE_SKILLS[id];
      if (!sk || st.disabled || ((sk.timer = (sk.timer || 0) - dt) > 0)) continue;
      const cdFactor = getEffectiveCdMult(1.0);
      const bTags = sk.behaviorTags || [];
      const sTags = Array.isArray(sk.statusTags) ? sk.statusTags : [];
      const isMeleeSkill = bTags.includes('melee') || bTags.includes('近戰');
      const areaFactor = (bTags.includes('範圍') || bTags.includes('aoe')) ? player.areaMult : 1.0;
      const bonusProj = getBonusSkillProjectiles(bTags, cs);
      const rawDmg = getSkillRawDmg(id, st.lv, st.evolved);
      const partnerId = sk.resonancePartner || sk.resonanceSkill;
      const hasResonance = (st.evolved || sk.isSuperWeapon) && partnerId && ownedSkills[partnerId] && !ownedSkills[partnerId].disabled;
      const tMode = sk.targetMode || 'nearest';
  
      if (id === 'sky_whirl_spear') {
        const swings = st.lv >= 4 ? 3 : 2;
        const range = 136 * (1 + (st.lv - 1) * 0.03) * areaFactor;
        const target = findTargetEnemy(range + 50, tMode, getVisibleSkillTargets(range + 50));
        if (!target) { sk.timer = 0; continue; }
        const aimAng = Math.atan2(target.y - player.y, target.x - player.x);
        for (let s = 0; s < swings; s++) {
          const execWhirl = () => {
            slashes.push({ type: 'renga', angle: aimAng + (s - 1) * 0.18, range, arc: 1.85, life: 0.18 });
            damageArea(player.x, player.y, range, aimAng, 1.85, rawDmg, 0, {
              element: 'physical', isPhysSkill: true
            });
          };
          if (s === 0) execWhirl();
          else if (typeof delayedActions !== 'undefined') delayedActions.push({ delay: s * 0.10, fn: execWhirl });
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'shining_spear') {
        const scaleMult = st.lv >= 4 ? 1.25 : 1.0;
        const range = 185 * scaleMult * areaFactor;
        const arc = 0.65 * scaleMult;
        const baseW = 24 * scaleMult * areaFactor;
        const hits = st.lv >= 6 ? 4 : 3;
        const target = findTargetEnemy(range + 60, tMode, getVisibleSkillTargets(range + 60));
        if (!target) { sk.timer = 0; continue; }
        const aimAng = Math.atan2(target.y - player.y, target.x - player.x);
        const offsets = new Array(-0.22, 0.22, 0, -0.11);
        for (let h = 0; h < hits; h++) {
          const execShining = () => {
            const bAng = aimAng + offsets[h % offsets.length];
            slashes.push({ type: 'aurora_needle', angle: bAng, range, baseW, life: 0.20, maxLife: 0.20 });
            damageArea(player.x, player.y, range, aimAng, arc, rawDmg, 0, {
              element: 'physical', isPhysSkill: true,
              bonusCritFn: () => (st.lv >= 8 ? 0.20 : 0)
            });
          };
          if (h === 0) execShining();
          else if (typeof delayedActions !== 'undefined') delayedActions.push({ delay: h * 0.08, fn: execShining });
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'swallow_spear') {
	      const locks = (st.lv >= 6 ? 3 : (st.lv >= 4 ? 2 : 1)) + bonusProj;
        const splitCount = st.lv >= 8 ? 3 : 2;
        const lanceSpdMult = 1 + ((ownedPassives.lanceCharge || 0) * 0.08);
        const spd = 650 * lanceSpdMult;
        const lifeDur = 1.25 * lanceSpdMult;
        const cands = getVisibleSkillTargets(680 * lanceSpdMult);
        if (cands.length === 0) { sk.timer = 0; continue; }
        cands.sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
        const targets = cands.slice(0, locks);
        const spawnSwallowMain = (ang) => {
          projectiles.push({
            type: 'wind', elem: 'physical', skillId: 'swallow_spear', isPhysSkill: true,
            splitCount, speed: spd,
            x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            radius: 11 * areaFactor, dmg: rawDmg, pierce: 1, life: lifeDur, hitSet: new Set()
          });
        };
        for (const target of targets) {
          spawnSwallowMain(Math.atan2(target.y - player.y, target.x - player.x));
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'flame_spear_dance') {
        const lockRange = 220 * areaFactor;
        const target = findTargetEnemy(lockRange, tMode);
        if (!target) { sk.timer = 0; continue; }
        const tx = target.x, ty = target.y;
        const boomR = (st.lv >= 5 ? 95 : 75) * areaFactor;
        const tIdx = enemies.indexOf(target);
        if (tIdx !== -1 && !target.isDead) {
          applyStatusTagsOnHit(target, ['fire'], spellBase, cs, { isMelee: true });
          hitEnemy(tIdx, rawDmg, { element: 'fire', isPhysSkill: true });
        }
        slashes.push({ type: 'fireboom', x: tx, y: ty, range: boomR, arc: Math.PI * 2, life: 0.22 });
        damageArea(tx, ty, boomR, 0, Math.PI * 2, rawDmg * 0.75, 0, {
          element: 'fire', isPhysSkill: true,
          onTargetHit: (e) => { if (e !== target) applyStatusTagsOnHit(e, ['fire'], spellBase, cs, { isMelee: true }); }
        });
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'eight_whirl') {
        const range = (st.lv >= 5 ? 132 : 110) * areaFactor;
        if (!findTargetEnemy(range + 30, tMode, getVisibleSkillTargets(range + 30))) { sk.timer = 0; continue; }
        slashes.push({ type: 'enbu', angle: player.facingAngle, range, arc: Math.PI * 2, life: 0.22 });
        damageArea(player.x, player.y, range, 0, Math.PI * 2, rawDmg, 0, {
          element: 'physical', isPhysSkill: true
        });
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'crimson_wave') {
        const lvIdx = Math.min(2, st.lv - 1);
        const rectLen = (new Array(280, 420, 560)[lvIdx]) * areaFactor;
        const rectW = (new Array(72, 108, 144)[lvIdx]) * areaFactor;
        const target = findTargetEnemy(rectLen + 50, tMode, getVisibleSkillTargets(rectLen + 50));
        if (!target) { sk.timer = 0; continue; }
        const aimAng = Math.atan2(target.y - player.y, target.x - player.x);
        const cosA = Math.cos(aimAng), sinA = Math.sin(aimAng);
        slashes.push({ type: 'crimson_dragon_rect', x: player.x, y: player.y, angle: aimAng, length: rectLen, width: rectW, life: 0.34, maxLife: 0.34 });
        for (let h = 0; h < 3; h++) {
          const execDragonHit = () => {
            for (let i = enemies.length - 1; i >= 0; i--) {
              const e = enemies[i];
              if (!e || e.isDead) continue;
              const dx = e.x - player.x, dy = e.y - player.y;
              const along = dx * cosA + dy * sinA;
              const perp = Math.abs(-dx * sinA + dy * cosA);
              if (along >= -10 && along <= rectLen + e.radius && perp <= (rectW / 2) + e.radius) {
                hitEnemy(i, rawDmg, { element: 'physical', isPhysSkill: true, isCrimsonWave: true });
              }
            }
          };
          if (h === 0) execDragonHit();
          else if (typeof delayedActions !== 'undefined') delayedActions.push({ delay: h * 0.08, fn: execDragonHit });
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'sky_fire_dragon') {
        const hits = st.lv >= 3 ? 4 : 3;
        const baseRad = new Array(145, 175, 205)[Math.min(2, st.lv - 1)];
        const range = baseRad * areaFactor;
        if (!findTargetEnemy(range + 30, tMode, getVisibleSkillTargets(range + 30))) { sk.timer = 0; continue; }
        for (let h = 0; h < hits; h++) {
          const execSkyDragon = () => {
            slashes.push({ type: 'fireboom', x: player.x, y: player.y, range, arc: Math.PI * 2, life: 0.24 });
            slashes.push({ type: 'enbu', angle: player.facingAngle + h * 0.7, range, arc: Math.PI * 2, life: 0.20 });
            damageArea(player.x, player.y, range, 0, Math.PI * 2, rawDmg, 0, {
              element: 'fire', isPhysSkill: true, isSkyFireDragon: true,
              onTargetHit: (e) => applyStatusTagsOnHit(e, ['fire'], spellBase, cs, { isMelee: true })
            });
          };
          if (h === 0) execSkyDragon();
          else if (typeof delayedActions !== 'undefined') delayedActions.push({ delay: h * 0.11, fn: execSkyDragon });
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'red_dragon_sky') {
        const dragons = st.lv >= 3 ? 3 : 2;
        const range = 195 * areaFactor;
        if (!findTargetEnemy(range + 90, tMode, getVisibleSkillTargets(range + 90))) { sk.timer = 0; continue; }
        for (let d = 0; d < dragons; d++) {
          const execRedSky = () => {
            const ang = player.facingAngle + (d - (dragons - 1) / 2) * 0.8;
            const cx = player.x + Math.cos(ang) * 75;
            const cy = player.y + Math.sin(ang) * 75;
            slashes.push({ type: 'fireboom', x: cx, y: cy, range, arc: Math.PI * 2, life: 0.28 });
            damageArea(cx, cy, range, 0, Math.PI * 2, rawDmg, 0, {
              element: 'fire', isPhysSkill: true,
              onTargetHit: (e) => applyStatusTagsOnHit(e, ['fire'], spellBase, cs, { isMelee: true })
            });
          };
          if (d === 0) execRedSky();
          else if (typeof delayedActions !== 'undefined') delayedActions.push({ delay: d * 0.15, fn: execRedSky });
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (typeof triggerBorisSkill === 'function' && triggerBorisSkill(id, st, sk, rawDmg, cdFactor, areaFactor, spellBase, cs, tMode)) {
        continue;
      } else if (typeof triggerMaximinSkill === 'function' && triggerMaximinSkill(id, st, sk, rawDmg, cdFactor, areaFactor, spellBase, cs, tMode)) {
        continue;
      } else if (typeof triggerNayaSkill === 'function' && triggerNayaSkill(id, st, sk, rawDmg, cdFactor, areaFactor, spellBase, cs, tMode)) {
        continue;
      } else if (id === 'aurorathrust') {
        const lenMult = (1 + (st.lv - 1) * 0.03) * (st.lv >= 4 ? 1.25 : 1.0);
        const range = 150 * lenMult * areaFactor;
        const arc = (st.lv >= 4 ? 0.28 : 0.24) * 1.15;
        const baseW = (st.lv >= 4 ? 20 : 16) * 1.15 * areaFactor;
        const target = findTargetEnemy(range + 60, tMode, getVisibleSkillTargets(range + 60));
        if (!target) { sk.timer = 0; continue; }
        const aimAng = Math.atan2(target.y - player.y, target.x - player.x);
        const dmgMult = st.lv >= 8 ? 1.20 : 1.0;
        slashes.push({ type: 'aurora_needle', angle: aimAng, range, baseW, life: 0.20, maxLife: 0.20 });
        damageArea(player.x, player.y, range, aimAng, arc, rawDmg * dmgMult, 12, {
          element: 'physical', isPhysSkill: true,
          dmgModFn: (e) => (Math.hypot(e.x - player.x, e.y - player.y) >= range * 0.65 ? 1.0 : 0.70),
          bonusCritFn: () => (st.lv >= 6 ? 0.12 : 0)
        });
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'aurora_lightning') {
        const needHits = st.lv >= 3 ? 4 : 5;
        const isOverload = !!st.overloadReady;
        const range = 175 * (isOverload ? 1.30 : 1.0) * areaFactor;
        const baseW = (isOverload ? 22 : 16) * 1.15 * areaFactor;
        const target = findTargetEnemy(range + 60, tMode, getVisibleSkillTargets(range + 60));
        if (!target) { sk.timer = 0; continue; }
        if (isOverload) st.overloadReady = false;
        const aimAng = Math.atan2(target.y - player.y, target.x - player.x);
        const extraCritDmg = isOverload ? ([0.50, 0.60, 0.70][Math.min(2, st.lv - 1)]) : 0;
        const beamOffsets = [-0.185, 0, 0.185];
        beamOffsets.forEach((off) => {
          const bAng = aimAng + off;
          slashes.push({ type: 'aurora_needle', angle: bAng, range, baseW, isThunder: true, isOverload, life: 0.22, maxLife: 0.22 });
          damageArea(player.x, player.y, range, bAng, 0.28, rawDmg, 10, {
            element: 'lightning', isPhysSkill: true, bonusCritDmg: extraCritDmg,
            onTargetHit: () => {
              if (!isOverload) {
                st.hitCounter = (st.hitCounter || 0) + 1;
                if (st.hitCounter >= needHits) {
                  st.hitCounter = 0;
                  st.overloadReady = true;
                  damageTexts.push({ x: player.x, y: player.y - 36, txt: '⚡雷電超載就緒！', color: '#38bdf8', fontSize: 13, life: 0.70 });
                }
              }
            }
          });
        });
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'renga') {
        const swings = st.lv >= 4 ? 3 : 2;
        const range = 132 * (1 + (st.lv - 1) * 0.04) * (st.lv >= 4 ? 1.15 : 1.0) * areaFactor;
        const target = findTargetEnemy(range + 50, tMode, getVisibleSkillTargets(range + 50));
        if (!target) { sk.timer = 0; continue; }
        const aimAng = Math.atan2(target.y - player.y, target.x - player.x);
        for (let s = 0; s < swings; s++) {
          const isLast = (swings === 3 && s === 2);
          const sDmg = rawDmg * (isLast && st.lv >= 8 ? 1.30 : 1.0);
          const dirSign = s % 2 === 0 ? -1 : 1; // 第 1 刀向左掃、第 2 刀向右回掃、第 3 刀再向左掃
          const execSlash = () => {
            slashes.push({ type: 'renga', angle: aimAng, range, arc: 1.90, dir: dirSign, life: 0.20, maxLife: 0.20 });
            damageArea(player.x, player.y, range, aimAng, 1.90, sDmg, 14, {
              element: 'physical', isPhysSkill: true
            });
          };
          if (s === 0) execSlash();
          else if (typeof delayedActions !== 'undefined') delayedActions.push({ delay: s * 0.14, fn: execSlash });
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'renga_fire') {
        const range = 205 * areaFactor;
        const sparkChance = st.lv >= 2 ? 0.45 : 0.35;
        const brandBonus = [0.16, 0.19, 0.22][Math.min(2, st.lv - 1)];
        const target = findTargetEnemy(range + 50, tMode, getVisibleSkillTargets(range + 50));
        if (!target) { sk.timer = 0; continue; }
        const aimAng = Math.atan2(target.y - player.y, target.x - player.x);
        for (let s = 0; s < 4; s++) {
          const isLast = s === 3;
          const sDmg = rawDmg * (isLast && st.lv >= 3 ? 1.35 : 1.0);
          const dirSign = s % 2 === 0 ? -1 : 1; // 4 連烈焰雨刷：左 ➔ 右 ➔ 左 ➔ 右
          const execFireSlash = () => {
            slashes.push({ type: 'renga_fire', angle: aimAng, range, arc: 2.05, dir: dirSign, life: 0.20, maxLife: 0.20 });
            damageArea(player.x, player.y, range, aimAng, 2.05, sDmg, 14, {
              element: 'fire', isPhysSkill: true,
              onTargetHit: (e) => {
                if (Math.random() < sparkChance) {
                  e.swordBrandTimer = 2.0;
                  e.swordBrandBonus = brandBonus;
                  const sparkDmg = Math.max(1, Math.round(sDmg * 0.12));
                  slashes.push({ type: 'fireboom', x: e.x, y: e.y, range: 65 * areaFactor, arc: Math.PI * 2, life: 0.18 });
                  damageArea(e.x, e.y, 65 * areaFactor, 0, Math.PI * 2, sparkDmg, 4, { element: 'fire', noCrit: true });
                }
              }
            });
          };
          if (s === 0) execFireSlash();
          else if (typeof delayedActions !== 'undefined') delayedActions.push({ delay: s * 0.10, fn: execFireSlash });
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'senku') {
        const shots = (st.lv >= 8 ? 2 : 1) + bonusProj;
        const spd = 600 * (st.lv >= 4 ? 1.25 : 1.0);
        const lifeDur = st.lv >= 4 ? 1.35 : 1.15;
        const target = findTargetEnemy(720, tMode, getVisibleSkillTargets(720));
        if (!target) { sk.timer = 0; continue; }
        const baseAng = Math.atan2(target.y - player.y, target.x - player.x);
        for (let i = 0; i < shots; i++) {
          const ang = baseAng + (i - (shots - 1) / 2) * 0.14;
          projectiles.push({
            type: 'wind', elem: 'physical', skillId: 'senku',
            x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            radius: 16 * areaFactor, dmg: rawDmg, pierce: st.lv >= 6 ? 5 : 3, life: lifeDur, hitSet: new Set()
          });
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'senku_wind') {
        const range = 380 * (1 + (st.lv - 1) * 0.10) * areaFactor;
        const target = findTargetEnemy(range + 60, tMode, getVisibleSkillTargets(range + 60));
        if (!target) { sk.timer = 0; continue; }
        st.castCounter = (st.castCounter || 0) + 1;
        const isVortexCast = (st.castCounter % 3 === 0);
        const isPowered = !!st.nextBeamWide;
        if (isPowered) st.nextBeamWide = false;
        const widthMult = isPowered ? (1 + [0.15, 0.20, 0.25][Math.min(2, st.lv - 1)]) : 1.0;
        const arc = 0.58 * widthMult;
        const aimAng = Math.atan2(target.y - player.y, target.x - player.x);
        slashes.push({ type: 'senku_pillars', angle: aimAng, range, arc, life: 0.32, maxLife: 0.32 });
        damageArea(player.x, player.y, range, aimAng, arc, rawDmg, 18, {
          element: 'wind', isPhysSkill: true,
          dmgModFn: (e) => (st.lv >= 3 && (e.windUnbalanceTimer || 0) > 0) ? 1.15 : 1.0
        });

        if (isVortexCast) {
          st.nextBeamWide = true;
          const vx = player.x + Math.cos(aimAng) * (range * 0.52);
          const vy = player.y + Math.sin(aimAng) * (range * 0.52);
          const vRad = (st.lv >= 2 ? 180 : 160) * areaFactor;
          zones.push({
            kind: 'wind_vortex', x: vx, y: vy, radius: vRad, life: 2.0, tickTimer: 0.5,
            dmg: Math.max(1, Math.round(rawDmg * 0.10)), pullForce: st.lv >= 3 ? 85 : 62, lv: st.lv
          });
          damageTexts.push({ x: vx, y: vy - 20, txt: '🌪️真空風渦！', color: '#6ee7b7', fontSize: 13, life: 0.75 });
        }
        sk.timer = sk.baseCd * cdFactor;
      
      } else if (id === 'enbu') {
        const range = 128 * (1 + (st.lv - 1) * 0.04) * (st.lv >= 4 ? 1.15 : 1.0) * areaFactor;
        if (!findTargetEnemy(range + 30, tMode, getVisibleSkillTargets(range + 30))) { sk.timer = 0; continue; }
        const abRes = typeof getResonanceParams === 'function' ? getResonanceParams('armor_break') : null;
        let hitEnemies = 0;
        slashes.push({ type: 'enbu', angle: player.facingAngle, range, arc: Math.PI * 2, life: 0.22 });
        damageArea(player.x, player.y, range, 0, Math.PI * 2, rawDmg, st.lv >= 4 ? 42 : 28, {
          element: 'physical', isPhysSkill: true,
          skyEarthIgnore: abRes ? 0.30 : 0,
          bonusCritFn: () => (st.lv >= 8 ? 0.15 : 0),
          onTargetHit: (e) => {
            hitEnemies++;
            if (abRes && (e.armorBreakTimer || 0) > 0 && !e.isDead) {
              const eIdx = enemies.indexOf(e);
              if (eIdx !== -1) hitEnemy(eIdx, rawDmg * abRes.shatterMult, { element: 'physical', isPhysSkill: true, skyEarthIgnore: 0.30 });
            }
          }
        });

        const cdRefund = (st.lv >= 6 && hitEnemies >= 4) ? 0.80 : 1.0;
        sk.timer = sk.baseCd * cdFactor * cdRefund;
      } else if (id === 'windblade' || id === 'firearrow' || id === 'thunder') {
        const shots = 1 + Math.floor(st.lv / 3) + bonusProj;
        const visibleTargets = getVisibleSkillTargets(750);
        const mainTarget = findTargetEnemy(750, tMode, visibleTargets);
        if (!mainTarget) { sk.timer = 0; continue; }
        const struckTargets = new Set();
        for (let i = 0; i < shots; i++) {
          let t = null;
          if (i === 0 && mainTarget && !mainTarget.isDead) {
            t = mainTarget;
          } else {
            const avail = visibleTargets.filter(cand => !cand.isDead && !struckTargets.has(cand));
            if (avail.length > 0) t = avail[Math.floor(Math.random() * avail.length)];
          }
          if (!t) continue; // 場上無更多獨立目標時，不對同一目標重複鎖定
          struckTargets.add(t);
          const ang = Math.atan2(t.y - player.y, t.x - player.x);
          if (id === 'thunder') {
            applyStatusTagsOnHit(t, 'lightning', spellBase, cs);
            lightnings.push({ x1: t.x, y1: t.y - 80, x2: t.x, y2: t.y, life: 0.22 });
            hitEnemy(enemies.indexOf(t), rawDmg, { element: 'lightning' });
          } else {
            projectiles.push({ type: id === 'windblade' ? 'wind' : 'fire', elem: id === 'windblade' ? 'wind' : 'fire', x: player.x, y: player.y, vx: Math.cos(ang) * 560, vy: Math.sin(ang) * 560, radius: 10 * areaFactor, dmg: rawDmg, pierce: (id === 'windblade' && st.lv >= 4) ? 2 : 1, life: 1.4, hitSet: new Set() });
          }
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'holylight') {
        const shots = 1 + Math.floor(st.lv / 2) + bonusProj;
        const t = findTargetEnemy(750, tMode, getVisibleSkillTargets(750));
        if (!t) { sk.timer = 0; continue; }
        const baseAng = Math.atan2(t.y - player.y, t.x - player.x);
        for (let i = 0; i < shots; i++) {
          const ang = baseAng + (i - (shots - 1) / 2) * 0.14;
          projectiles.push({ type: 'holy', elem: 'holy', statusTags: sTags, x: player.x, y: player.y, vx: Math.cos(ang) * 620, vy: Math.sin(ang) * 620, radius: 9 * areaFactor, dmg: rawDmg, pierce: sk.projectileHitLimit, life: 1.3, hitSet: new Set() });
        }
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'radiance' || id === 'healLight' || id === 'holypoly') {
        const target = findTargetEnemy(650, tMode, getVisibleSkillTargets(650));
        if (!target) { sk.timer = 0; continue; }
        const tx = target.x, ty = target.y;
        const lvScale = id === 'radiance' ? (1 + (st.lv - 1) * (0.50 / 9)) : 1.0;
        const rad = (id === 'holypoly' ? (140 + st.lv * 20) : (110 * lvScale)) * areaFactor;
        if (id === 'healLight') {
          slashes.push({ type: 'holywave', x: tx, y: ty, range: rad, arc: Math.PI * 2, life: 0.25 });
          damageArea(tx, ty, rad, 0, Math.PI * 2, rawDmg, 10, {
            element: 'holy',
            onTargetHit: (e) => applyStatusTagsOnHit(e, 'holy', spellBase, cs, { isMelee: false })
          });
        }
        const dur = id === 'holypoly' ? sk.zoneDuration : (3.0 + Math.floor(st.lv / 5) * 0.5);
        zones.push({ kind: id, statusTags: sTags, x: tx, y: ty, radius: rad, life: dur, tickTimer: id === 'holypoly' ? 1.0 : 0.5, dmg: rawDmg, lv: st.lv });
        sk.timer = sk.baseCd * cdFactor;  
      } else if (id === 'armorbreak') {
        const wType = (typeof saveData !== 'undefined' && saveData.equip && saveData.equip.weapon) ? saveData.equip.weapon.type : '';
        const effTags = (wType === 'staff') ? sTags.filter(tag => tag !== 'armor_break') : sTags;
        const range = 145 * (1 + (st.lv - 1) * 0.04) * areaFactor;
        const arc = st.lv >= 3 ? 2.2 : 1.7;
        const kbMult = 1 + (st.lv >= 3 ? 0.20 : 0) + (st.lv >= 5 ? 0.20 : 0);
        const near = findTargetEnemy(range + 50, tMode, getVisibleSkillTargets(range + 50));
        if (!near) { sk.timer = 0; continue; }
        const aimAng = Math.atan2(near.y - player.y, near.x - player.x);
        slashes.push({ type: 'holywave', x: player.x, y: player.y, angle: aimAng, range, arc, life: 0.22 });
        damageArea(player.x, player.y, range, aimAng, arc, rawDmg, 18, {
          element: 'holy',
          isStrike: true,
          hasKnockback: true,
          kbRange: { min: 15 * kbMult, max: 22 * kbMult },
          bonusCritFn: (e) => (st.lv >= 8 && (e.armorBreakTimer || 0) > 0) ? 0.20 : 0,
          onTargetHit: (e) => {
            if (effTags.length > 0) applyStatusTagsOnHit(e, effTags, spellBase, cs, { isMelee: isMeleeSkill });
          }
        });
        sk.timer = sk.baseCd * cdFactor;
      } else if (id === 'divinePrayer') {
        const bolts = 2 + Math.floor((st.lv - 1) / 3) + bonusProj;
        const boomR = (st.lv >= 8 ? 46 : 34) * player.areaMult;
        const cdScale = 1 - Math.floor(st.lv / 3) * 0.10;
        const visibleTargets = getVisibleSkillTargets(760);
        const mainTarget = findTargetEnemy(760, tMode, visibleTargets);
        if (!mainTarget) { sk.timer = 0; continue; }
        const usedTargets = new Set();
        for (let i = 0; i < bolts; i++) {
          let targetObj = mainTarget;
          if (i > 0) {
            const avail = visibleTargets.filter(cand => !usedTargets.has(cand));
            if (avail.length > 0) targetObj = avail[Math.floor(Math.random() * avail.length)];
          }
          const isDupLock = usedTargets.has(targetObj);
          usedTargets.add(targetObj);
          const boltDmg = isDupLock ? (rawDmg * 0.30) : rawDmg;
          const spreadAngle = -Math.PI * 0.8 + (bolts > 1 ? (i / (bolts - 1)) * Math.PI * 0.6 : Math.PI * 0.3);
          const offX = Math.cos(spreadAngle) * 34;
          const offY = Math.sin(spreadAngle) * 26 - 12;
          projectiles.push({
            type: 'holy', elem: 'holy', skillId: 'divinePrayer', isDivinePrayer: true,
            statusTags: sTags, targetObj,
            x: player.x + offX, y: player.y + offY, offX, offY,
            hoverTimer: 0.40 + i * 0.06, flightTime: 0,
            startX: player.x + offX, startY: player.y + offY,
            targetX: targetObj.x, targetY: targetObj.y,
            waveSign: (i % 2 === 0 ? 1 : -1),
            radius: 9, boomRadius: boomR,
            dmg: boltDmg, pierce: 1, life: 2.2, hitSet: new Set()
          });
        }
        sk.timer = sk.baseCd * cdScale * cdFactor;
      } else if (id === 'spiralHammer') {
        const wType = (typeof saveData !== 'undefined' && saveData.equip && saveData.equip.weapon) ? saveData.equip.weapon.type : '';
        const effTags = (wType === 'mace') ? sTags : [];
        const dur = st.lv >= 5 ? 1.50 : 1.20;
        const radScale = 1 + (st.lv >= 3 ? 0.12 : 0) + (st.lv >= 8 ? 0.12 : 0);
        const rad = 95 * radScale * areaFactor;
        if (!findTargetEnemy(rad + 40, tMode, getVisibleSkillTargets(rad + 40))) { sk.timer = 0; continue; }
        const kbPower = st.lv >= 10 ? 24.0 : (st.lv >= 8 ? 21.0 : (st.lv >= 5 ? 18.0 : (st.lv >= 3 ? 15.0 : 12.0)));
        const cdScale = 1 - (st.lv >= 7 ? 0.20 : (st.lv >= 3 ? 0.10 : 0));
        zones.push({
          kind: 'spiral_hammer', statusTags: effTags, x: player.x, y: player.y,
          radius: rad, life: dur, maxLife: dur, tickTimer: 0.01,
          dmg: rawDmg, kbPower, spinAngle: player.facingAngle, lv: st.lv
        });
        sk.timer = sk.baseCd * cdScale * cdFactor;
      } else if (id === 'earthhammer') {
        const range = 135 * (1 + (st.lv - 1) * 0.03 + (st.lv >= 8 ? 0.10 : 0)) * areaFactor;
        if (!findTargetEnemy(range + 30, tMode, getVisibleSkillTargets(range + 30))) { sk.timer = 0; continue; }
        const hammerCs = st.lv >= 3 ? { ...cs, statusChanceBonus: (cs.statusChanceBonus || 0) + 0.15 } : cs;
        const extraCd = st.lv >= 6 ? 0.85 : 1.0;
        slashes.push({ type: 'holywave', x: player.x, y: player.y, angle: 0, range, arc: Math.PI * 2, life: 0.24 });
        damageArea(player.x, player.y, range, 0, Math.PI * 2, rawDmg, 0, {
          element: 'holy',
          isStrike: true,
          bonusCritFn: () => (st.lv >= 8 ? 0.15 : 0),
          onTargetHit: (e) => {
            if (sTags.length > 0) applyStatusTagsOnHit(e, sTags, spellBase, hammerCs, { isMelee: isMeleeSkill });
          }
        });
        sk.timer = sk.baseCd * getEffectiveCdMult(extraCd);
      } else if (id === 'frenzyhammer') {
        if (!findTargetEnemy(190 * areaFactor, tMode, getVisibleSkillTargets(190 * areaFactor))) { sk.timer = 0; continue; }
        const lRes = typeof getResonanceParams === 'function' ? getResonanceParams('holy') : null;
        const burstMult = lRes ? lRes.hammerMult : 3.0;
        const otherTags = sTags.filter(tag => tag !== 'holy');
        for (let hitIdx = 0; hitIdx < 3; hitIdx++) {
          const isLastHit = hitIdx === 2;
          const hitRange = 150 * ((isLastHit && st.lv >= 2) ? 1.25 : 1.0) * areaFactor;
          const hitDmg = rawDmg * ((isLastHit && st.lv >= 3) ? 1.35 : 1.0);
          const lastSealBonus = isLastHit ? 0.25 : 0;
          const strikeCs = isLastHit ? { ...cs, statusChanceBonus: (cs.statusChanceBonus || 0) + 0.25 } : cs;
          const execStrike = () => {
            slashes.push({ type: 'holywave', x: player.x, y: player.y, angle: 0, range: hitRange, arc: Math.PI * 2, life: 0.20 });
            damageArea(player.x, player.y, hitRange, 0, Math.PI * 2, hitDmg, 0, {
              element: 'holy',
              isStrike: true,
              consumeSeal: true,
              usePhysSealBase: true,
              noSealWave: true,
              sealBurstMult: burstMult,
              sealBonusChance: lastSealBonus,
              onTargetHit: (e) => {
                if (otherTags.length > 0) applyStatusTagsOnHit(e, otherTags, spellBase, strikeCs, { isMelee: isMeleeSkill });
              },
              onAfterHit: (e) => {
                applyStatusTagsOnHit(e, ['holy'], spellBase, strikeCs, { isMelee: isMeleeSkill });
              }
            });
          };
          if (hitIdx === 0) execStrike();
          else if (typeof delayedActions !== 'undefined') delayedActions.push({ delay: hitIdx * 0.30, fn: execStrike });
        }
        sk.timer = sk.baseCd * cdFactor;
  
      } else if (id.startsWith('fire') || id.startsWith('ice') || id.startsWith('thunder')) {
        const elem = id.startsWith('fire') ? 'fire' : (id.startsWith('ice') ? 'ice' : 'lightning');
        if (id === 'ice2') {
          const t = findTargetEnemy(650, tMode, getVisibleSkillTargets(650));
          if (!t) { sk.timer = 0; continue; }
          const tx = t.x, ty = t.y;
          const ice2Radius = 110 * (1 + (st.lv - 1) * 0.06) * areaFactor;
          zones.push({ kind: 'ice2', statusTags: sTags, x: tx, y: ty, radius: ice2Radius, life: 3.0 + Math.floor(st.lv / 3) * 0.5, tickTimer: 0.5, dmg: rawDmg, lv: st.lv });
          sk.timer = sk.baseCd * cdFactor;
          continue;
        }
        if (id === 'thunder2') {
          const maxR = 145 * (1 + (st.lv - 1) * 0.05) * areaFactor;
          zones.push({
            kind: 'thunder2', statusTags: sTags, x: player.x, y: player.y,
            radius: 25, maxRadius: maxR, elapsed: 0, life: 1.0,
            dmg: rawDmg, lv: st.lv, outHitSet: new Set(), inHitSet: new Set()
          });
          sk.timer = sk.baseCd * cdFactor;
          continue;
        }
  
        const iceCrystal = id === 'ice3' ? getIceCrystalStats(st.lv, sk.iceCrystal) : null;
        const thunderBall = id === 'thunder3' ? getThunderBallStats(st.lv, sk.thunderBall) : null;
        const baseCount = (id === 'fire1' || id === 'fire5' || id === 'ice5') ? (1 + Math.floor(st.lv / 2))
          : (id === 'fire3' ? (4 + Math.floor(st.lv / 2))
          : (id === 'ice1' ? (1 + Math.floor(st.lv / 4))
          : (thunderBall ? thunderBall.ballCount
          : (iceCrystal ? iceCrystal.orbCount
          : (id === 'thunder1' ? (3 + Math.floor(st.lv / 2))
          : ((id === 'thunder4' || id === 'thunder5') ? (4 + Math.floor(st.lv / 2)) : (1 + Math.floor(st.lv / 3))))))));
        const count = baseCount + bonusProj;
        const visibleTargets = getVisibleSkillTargets(750);
        const mainTarget = findTargetEnemy(750, tMode, visibleTargets);
        if (!mainTarget) { sk.timer = 0; continue; }
        const struckTargets = new Set();

        for (let i = 0; i < count; i++) {
          let t = null;
          if (id === 'thunder1' || id === 'thunder4' || id === 'thunder5' || id === 'fire1') {
            if (i === 0 && mainTarget && !mainTarget.isDead) {
              t = mainTarget;
            } else {
              const avail = visibleTargets.filter(cand => !cand.isDead && !struckTargets.has(cand));
              if (avail.length > 0) t = avail[Math.floor(Math.random() * avail.length)];
            }
            if (!t) continue;
            struckTargets.add(t);
          } else {
            t = i === 0 ? mainTarget : visibleTargets[Math.floor(Math.random() * visibleTargets.length)];
          }

          const spreadOffset = (i === 0 || (id === 'fire1' && t)) ? 0 : (i - (count - 1) / 2) * 0.16;
          const ang = id === 'fire3' ? (Math.PI * 2 / count) * i : Math.atan2(t.y - player.y, t.x - player.x) + spreadOffset;
          if (id === 'thunder1') {
            if (!t || t.isDead) continue; // 場上敵人少於落雷道數時，同一目標絕不吃第二道雷
            const tIdx = enemies.indexOf(t);
            if (tIdx !== -1) {
              lightnings.push({ x1: t.x, y1: t.y - 115, x2: t.x, y2: t.y, life: 0.22, kind: 'normal' });
              applyStatusTagsOnHit(t, 'lightning', spellBase, cs);
              hitEnemy(tIdx, rawDmg, { element: 'lightning' });
            }
          } else if (id === 'thunder4' || id === 'thunder5') {
            if (!t || t.isDead) continue; // 同一目標本輪最多只鎖定 1 道狂雷／紫霄
            const isSuper = id === 'thunder5';
            const tx = t.x, ty = t.y;
            const hitR = (isSuper ? 105 : 85) * areaFactor;
            lightnings.push({ x1: tx + 16, y1: ty - 150, x2: tx, y2: ty, life: 0.28, kind: isSuper ? 'purple_super' : 'purple' });
            slashes.push({ type: 'thunderwave', x: tx, y: ty, range: hitR, arc: Math.PI * 2, life: 0.22 });
            damageArea(tx, ty, hitR, 0, Math.PI * 2, rawDmg, 12, {
              element: 'lightning', onTargetHit: (e) => applyStatusTagsOnHit(e, 'lightning', spellBase, cs)
            });
            if (isSuper) {
              const ringR = 165 * player.areaMult;
              slashes.push({ type: 'thunderring', x: tx, y: ty, range: ringR, arc: Math.PI * 2, life: 0.32 });
              damageArea(tx, ty, ringR, 0, Math.PI * 2, rawDmg * 0.35, 8, {
                element: 'lightning', onTargetHit: (e) => applyStatusTagsOnHit(e, 'lightning', spellBase, cs)
              });
            }
          } else if (id === 'fire2') {
            const targetObj = t;
            const { x: destX, y: destY } = getElementalImpact(targetObj, i > 0 ? 70 : 0);
            const dist = Math.hypot(destX - player.x, destY - player.y);
            const flightDur = Math.max(0.45, Math.min(0.80, dist / 520));
            projectiles.push({
              type: 'fire', elem: 'fire', skillId: 'fire2', isLob: true, targetObj,
              x: player.x, y: player.y, startX: player.x, startY: player.y, targetX: destX, targetY: destY,
              elapsed: 0, flightDur, arcHeight: 95, z: 0,
              radius: 18 * areaFactor, dmg: rawDmg, pierce: 1, life: flightDur + 0.1, hitSet: new Set()
            });
          } else if (id === 'fire4' || id === 'fire5' || id === 'ice4' || id === 'ice5') {
            const { x: destX, y: destY } = getElementalImpact(t, i > 0 ? 95 : 0);
            const fallDur = 0.42 + i * 0.08;
            const isSuper = id.endsWith('5');
            projectiles.push({
              type: elem, elem, skillId: id, isMeteor: true,
              x: destX + 140, y: destY - 420, startX: destX + 140, startY: destY - 420, targetX: destX, targetY: destY,
              elapsed: 0, fallDur, radius: (isSuper ? 32 : 26) * areaFactor,
              boomRadius: (isSuper ? 145 : 120) * areaFactor,
              dmg: rawDmg, pierce: 1, life: fallDur + 0.1, hitSet: new Set()
            });
          } else {
            const isOrb = !!iceCrystal, isIceBounce = id === 'ice1', isThunderBall = !!thunderBall, isFireOrb = id === 'fire3';
            const spd = isIceBounce ? 680 : (isThunderBall ? 620 : (isOrb ? 210 : (isFireOrb ? 420 : 520)));
            const baseRad = isOrb ? 22 : (isFireOrb ? 18 : (isThunderBall ? 14 : (id.endsWith('4') || id.endsWith('5') ? 26 : 11)));
            const pierceCount = isOrb ? 99 : (isIceBounce ? (2 + Math.floor(st.lv / 2)) : (thunderBall?.hitCount ?? 1));
            projectiles.push({
              type: elem, elem, skillId: id, lv: st.lv, isBounce: isIceBounce || isThunderBall, speed: spd,
              x: player.x, y: player.y,
              vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
              radius: baseRad * areaFactor,
              dmg: rawDmg, pierce: pierceCount,
              life: iceCrystal?.orbLifetime ?? 1.5,
              ...(iceCrystal && { orbShootCd: iceCrystal.firstScatterDelay }),
              hitSet: new Set(), crushCds: new Map()
            });
          }
        }
        sk.timer = sk.baseCd * cdFactor;
      }
    }
  }
