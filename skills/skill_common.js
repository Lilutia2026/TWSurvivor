// 全域統一技能大卡池與被動池（V2.8 單一大卡池 ＋ 雙向標籤篩選架構）
const GLOBAL_SKILL_POOL = {};
const GLOBAL_PASSIVE_POOL = {};
const CHAR_SKILL_REGISTRY = {};

function registerGlobalSkills(skillsObj) {
  if (!skillsObj) return;
  for (const [id, sk] of Object.entries(skillsObj)) {
    GLOBAL_SKILL_POOL[id] = { ...sk };
  }
}

function registerGlobalPassives(passivesObj) {
  if (!passivesObj) return;
  for (const [id, p] of Object.entries(passivesObj)) {
    GLOBAL_PASSIVE_POOL[id] = { ...p };
  }
}

// 全角色共通輔助技能池（共 14 張，上限 LV.5）
const COMMON_PASSIVES = {
  might:      { name: '⚔️ 鬥志增幅',     skillTags: ['common'], maxLv: 5, desc: '每級全技能最終傷害 +5%（滿級 +25%）' },
  cdr:        { name: '⏳ 迅捷詠唱',     skillTags: ['common'], maxLv: 5, desc: '每級全技能冷卻縮減 +5%（總冷卻縮減上限 65%）' },
  area:       { name: '🌐 領域擴張',     skillTags: ['common'], maxLv: 5, desc: '每級全技能攻擊範圍 +6%（滿級 +30%）' },
  crit:       { name: '🎯 弱點洞察',     skillTags: ['common'], maxLv: 5, desc: '每級全技能暴擊率 +4%（滿級 +20%）' },
  resonance:  { name: '🔮 元素共鳴增幅', skillTags: ['common'], maxLv: 5, desc: '每級元素異常與共鳴觸發傷害 +12%（滿級 +60%）' },
  lucky:      { name: '🍀 幸運女神微笑', skillTags: ['common'], maxLv: 5, desc: '每級裝備袋與寶箱掉落率 +20%（滿級 +100%）' },
  windBoot:   { name: '👟 疾風之祝福',   skillTags: ['common'], maxLv: 5, desc: '每級移動速度 +9%（滿級 +45%）' },
  heal:       { name: '💚 治癒之光',     skillTags: ['common'], maxLv: 5, desc: '每級每秒自然回復 +1.2 生命（滿級 +6.0/秒）' },
  manaShield: { name: '💠 魔力護盾',     skillTags: ['common'], maxLv: 5, desc: '每 12 秒生成 15% 最大生命護盾（每級護盾 +5%、冷卻 -1 秒）' },
  thorns:     { name: '🌵 荊棘反甲',     skillTags: ['common'], maxLv: 5, desc: '受碰撞時對該敵人反彈 DEF×150% 傷害並擊退（每級 +50%）' },
  greed:      { name: '💰 貪婪祝福',     skillTags: ['common'], maxLv: 5, desc: '每級結算獲得 Seed 貨幣 +15%（滿級 +75%）' },
  expBoost:   { name: '📖 博學啟迪',     skillTags: ['common'], maxLv: 5, desc: '每級局內經驗獲取 +10%（滿級 +50%）' },
  curse:      { name: '💀 暗黑詛咒',     skillTags: ['common'], maxLv: 5, desc: '每級怪物生命、移速與刷怪頻率 +10%（滿級 +50%）' },
  magnet:     { name: '🧲 強力磁鐵',     skillTags: ['common'], maxLv: 5, desc: '每級拾取範圍 +20%（滿級 +100%）' }
};

// 2 名以上角色持有的跨角色共用被動（需在角色 skillTags 明確列入鍵值才可選）
const SHARED_PASSIVES = {
  dark_weaken: {
    name: '🌑 衰弱術', skillTags: ['dark_weaken'], maxLv: 5,
    desc: '周身展開暗黑光環，範圍內敵人承受全傷 +4%/級（滿級 +20%）；每 0.33 秒發動一次獨立檢定（每級 +6%，滿級 30%）附加【暗蝕】，光環半徑每級擴大'
  }
};

// 2 名以上角色持有的跨角色共用主動（純由角色 skillTags 挑選，不綁跨角色武器限制）
const SHARED_SKILLS = {
  fire1: {
    name: '火箭術', icon: '🔥', skillTags: ['tichiel_magic', 'common_elem', 'fire1'], wandElem: 'fire', tier: 1,
    type: 'magic', element: 'fire', statusTags: ['fire'], statTags: ['INT'], behaviorTags: ['ranged', 'projectile'], maxLv: 10,
    baseDmg: 22, perLv: 11, baseCd: 1.20, canEvolve: false,
    desc: '【火系魔法・魔法・INT・遠程・射彈】凝聚熾熱魔力射出火焰箭矢，機率附加【點燃】。'
  },
  ice1: {
    name: '冰彈術', icon: '❄️', skillTags: ['tichiel_magic', 'ice1'], wandElem: 'ice', tier: 1,
    type: 'magic', element: 'ice', statusTags: ['ice'], statTags: ['INT'], behaviorTags: ['ranged', 'projectile'], maxLv: 10,
    baseDmg: 17, perLv: 9, baseCd: 1.30, canEvolve: false,
    desc: '【冰系魔法・魔法・INT・遠程・射彈】射出高速彈跳的銳利冰晶箭彈，機率附加【凍結】。'
  },
  thunder1: {
    name: '落雷術', icon: '⚡', skillTags: ['tichiel_magic', 'common_elem', 'thunder1'], wandElem: 'thunder', tier: 1,
    type: 'magic', element: 'lightning', statusTags: ['lightning'], statTags: ['INT'], behaviorTags: ['ranged', 'projectile'], maxLv: 10,
    baseDmg: 16, perLv: 9, baseCd: 0.90, canEvolve: false,
    desc: '【雷系魔法・魔法・INT・遠程・射彈】引導天際雷光化作多道單體落雷分別劈擊不同敵人，機率附加【感電】。'
  },
  windblade: {
    name: '龍捲刃術', icon: '🍃', skillTags: ['common_elem', 'windblade'],
    type: 'magic', element: 'wind', statusTags: ['wind'], statTags: ['INT'], behaviorTags: ['ranged', 'projectile'], maxLv: 10,
    baseDmg: 21, perLv: 6, baseCd: 1.15, canEvolve: false,
    desc: '【風系魔法・魔法・INT・遠程・射彈】凝聚疾風魔力發射高速穿透風刃，機率附加【鎌鼬】。'
  },
  dark_curse: {
    name: '暗咒術', icon: '🌑', skillTags: ['dark_curse'],
    type: 'magic', element: 'dark', statusTags: ['dark'], statTags: ['INT', 'MR'], behaviorTags: ['ranged'], maxLv: 10,
    baseDmg: 26, perLv: 9, baseCd: 1.30, canEvolve: false,
    desc: '【黑魔・魔法・暗・INT+MR・遠程】鎖定 2～4 名敵人降下單體暗黑咒印造成暗屬性傷害並附加【暗蝕】，檢測目標本身已帶異常狀態時額外發動 75% 單體暗影追擊。'
  },
  renga: {
    name: '連牙斬', icon: '⚔️', evoName: '烈焰連牙斬', evoIcon: '🔥',
    skillTags: ['renga'],
    type: 'physical', element: 'physical', statusTags: [], statTags: ['H'], behaviorTags: ['melee', 'aoe'], maxLv: 8,
    baseDmg: 24, perLv: 8, baseCd: 1.30, canEvolve: true, reqPassive: 'guard', evoSkillId: 'renga_fire',
    evoByChar: {
      boris: { reqPassive: 'dark_weaken', evoSkillId: 'shadow_sword', evoName: '殘影劍式', evoIcon: '👥' },
      naya:  { reqPassive: 'thunder_step', evoSkillId: 'thunder_fang', evoName: '雷鳴雙牙', evoIcon: '⚡' }
    },
    disableWhenEvo: true,
    evoDesc: '【刀技・物理・火・H・近戰・範圍】前方大扇形 4 連狂暴烈焰劈砍，高機率引爆火花並附加【劍傷灼印】放大物理連斬傷害。',
    desc: '【刀技・物理・H・近戰・範圍】高速揮刀連續劈砍前方扇形敵群，LV.4 升級為 3 連斬。'
  },
  senku: {
    name: '閃空烈破', icon: '🌙', evoName: '閃空翔烈破', evoIcon: '🌪️',
    skillTags: ['senku'],
    type: 'physical', element: 'physical', statusTags: [], statTags: ['S', 'H'], behaviorTags: ['ranged', 'projectile'], maxLv: 8,
    baseDmg: 25, perLv: 9, baseCd: 1.15, canEvolve: true, reqPassive: 'dualMastery', evoSkillId: 'senku_wind', disableWhenEvo: true,
    evoDesc: '【劍技・物理・風・S+H・遠程・範圍】向前方扇形轟出多道金白色衝擊光柱，每 3 次施放捲起 2.0s【真空風渦】聚怪並擴寬光柱。',
    desc: '【劍技・物理・S+H・遠程・射彈】揮劍斬出高速穿透新月劍氣投射物貫穿直線敵群，LV.8 雙發齊射。'
  },
  aurorathrust: {
    name: '極光刺刃', icon: '🗡️', evoName: '極光雷閃刺', evoIcon: '⚡',
    skillTags: ['sword_art', 'aurorathrust'],
    type: 'physical', element: 'physical', statusTags: [], statTags: ['S'], behaviorTags: ['melee', 'aoe'], maxLv: 8,
    baseDmg: 28, perLv: 10, baseCd: 0.75, canEvolve: true, reqPassive: 'fastsword', evoSkillId: 'aurora_lightning',
    evoByChar: {},
    disableWhenEvo: true,
    evoDesc: '【劍技・物理・雷・S・近戰・範圍】瞬間刺出 3 道交錯極光雷閃錐光，累計命中觸發【雷電超載】延長距離並放大暴擊傷害。',
    desc: '【劍技・物理・S・近戰・範圍】向前方突刺出窄圓錐極光劍芒，劍尖末端（65% 射程外）造成 100% 傷害，前端造成 70% 傷害。'
  },
  enbu: {
    name: '圓月斬', icon: '🌀',
    skillTags: ['enbu'],
    type: 'physical', element: 'physical', statusTags: [], statTags: ['H'], behaviorTags: ['melee', 'aoe'], maxLv: 8,
    baseDmg: 20, perLv: 7, baseCd: 1.45, canEvolve: false,
    desc: '【刀技・物理・H・近戰・範圍】以自身為中心 360° 迴旋揮斬橫掃周身敵群。'
  },
  earth_slash: {
    name: '大地裂斬', icon: '⛰️', evoName: '爆怒地烈破', evoIcon: '🌋',
    skillTags: ['earth_slash'],
    type: 'physical', element: 'physical', statusTags: [], statTags: ['H', 'S'], behaviorTags: ['melee', 'aoe'], maxLv: 8,
    baseDmg: 22, perLv: 8, baseCd: 1.15, canEvolve: true, reqPassive: 'guardian_warrior', evoSkillId: 'earth_quake',
    evoByChar: {
      maximin: { reqPassive: 'sword_wind_resonance', evoSkillId: 'azure_dragon', evoName: '青龍怒哮', evoIcon: '🐉' }
    },
    disableWhenEvo: true,
    evoDesc: '【劍技・物理・H+S・近戰・範圍】以鎖定目標為中心震出深黃色圓形地裂雙段重擊，檢定附加【破甲】，對【破甲】目標暴擊傷害額外 +15%～25%。',
    desc: '【劍技・物理・H+S・近戰・範圍】鎖定最近敵人落點依序滑出兩刀，在目標腳下交錯震開成 X 型雙段深黃地裂；LV.4 範圍擴大 +25%，LV.8 附帶【破甲】檢定。'
  }
};

registerGlobalPassives(COMMON_PASSIVES);
registerGlobalPassives(SHARED_PASSIVES);
registerGlobalSkills(SHARED_SKILLS);

// 雙向標籤篩選：依角色 skillTags、reqChar、reqWeaponTypes 與元素詞條過濾出本局可選主動池
function getActiveSkillPool() {
  const ch = typeof getCurrentCharData === 'function' ? getCurrentCharData() : { id: 'lucien', skillTags: ['sword_art', 'common_elem', 'lucien_unique'] };
  const cid = ch.id || 'lucien';
  const charTags = ch.skillTags || [];
  const curJobTier = (typeof saveData !== 'undefined' && saveData.jobTier) ? saveData.jobTier : 1;
  const w = (typeof saveData !== 'undefined' && saveData.equip) ? saveData.equip.weapon : null;
  if (w && !w.subType && !w.type && typeof EQUIP_TEMPLATES !== 'undefined') {
    const tpl = EQUIP_TEMPLATES.find(t => (w.tplId && t.tplId === w.tplId) || t.name === w.name);
    if (tpl && tpl.subType) { w.subType = tpl.subType; w.type = tpl.subType; }
  }
  const wType = w ? (w.subType || w.type || 'longsword') : 'longsword';
  const pool = {};

  for (const [id, sk] of Object.entries(GLOBAL_SKILL_POOL)) {
    if (sk.reqJobTier && curJobTier < sk.reqJobTier) continue;
    if (Array.isArray(sk.reqChar) && !sk.reqChar.includes(cid)) continue;
    const skTags = Array.isArray(sk.skillTags) ? sk.skillTags : [];
    const matchByTag = skTags.some(t => charTags.includes(t)) || charTags.includes(id);
    if ((skTags.length > 0 || charTags.length > 0) && !matchByTag) continue;
    if (Array.isArray(sk.reqWeaponTypes) && sk.reqWeaponTypes.length > 0) {
      if (!sk.reqWeaponTypes.includes(wType)) continue;
    }
    // 嚴格純化隔離：
    // 1. 小愛拿「魔杖 (wand)」時，禁用白魔/戰錘技能 (staff_mace)，且僅開放與魔杖元素一致的單系元素池
    if (cid === 'tichiel' && wType === 'wand') {
      if (skTags.includes('staff_mace')) continue;
      if (sk.wandElem && (!w || w.wandElem !== sk.wandElem)) continue;
    }
    // 2. 小愛拿「權杖 (staff) 或 釘錘 (mace)」時，禁用元素魔杖卡池 (tichiel_magic)
    if (cid === 'tichiel' && (wType === 'staff' || wType === 'mace')) {
      if (skTags.includes('tichiel_magic')) continue;
    }
    const skCopy = { ...sk, timer: 0.2 };
    if (cid !== 'tichiel' && skCopy.wandElem) {
      delete skCopy.wandElem;
    }
    pool[id] = skCopy;
  }
  return pool;
}

// 雙向標籤篩選：過濾出本局可選被動池（共通被動 ＋ 符合角色標籤的專屬被動）
function getActivePassivePool() {
  const ch = typeof getCurrentCharData === 'function' ? getCurrentCharData() : { id: 'lucien', skillTags: ['lucien_unique'] };
  const cid = ch.id || 'lucien';
  const charTags = ch.skillTags || [];
  const curJobTier = (typeof saveData !== 'undefined' && saveData.jobTier) ? saveData.jobTier : 1;
  const pool = {};

  for (const [id, p] of Object.entries(GLOBAL_PASSIVE_POOL)) {
    if (p.reqJobTier && curJobTier < p.reqJobTier) continue;
    if (Array.isArray(p.reqChar) && !p.reqChar.includes(cid)) continue;
    if (Array.isArray(p.skillTags) && p.skillTags.length > 0) {
      const isCommon = p.skillTags.includes('common');
      if (!isCommon && !p.skillTags.some(t => charTags.includes(t)) && !charTags.includes(id)) continue;
    }
    pool[id] = p;
  }
  return pool;
}

const SIGNATURE_EVOLUTION_WEAPONS = new Set(['longsword', 'blade', 'rapier', 'tachi', 'greatsword', 'spear', 'polearm', 'dagger', 'dual_blade', 'axe']);

function getEarlyEvolutionPenalty(skill, level) {
  return Math.max(0, (skill.maxLv || 10) - level) * (skill.earlyEvolutionDamagePerLevel || 0);
}

function getEvolvedDamageMultiplier(state, level) {
  const penalty = state?.earlyEvolutionPenalty;
  return penalty > 0 && level < 3 ? 1 - penalty * (3 - Math.max(1, level)) / 2 : 1;
}

function getEvolvedDamagePercent(state, level) {
  return Math.round(getEvolvedDamageMultiplier(state, level) * 1000) / 10;
}

// 角色配置決定可走的昇華路線。局內時刻、技能等級及已持有被動由抽卡時檢查。
function getSkillEvolutionRoutes(skillPool, passivePool) {
  const weapon = saveData?.equip?.weapon;
  const weaponType = weapon?.subType || weapon?.type;
  const charId = saveData?.charId || 'lucien';
  const signature = (typeof getCharWeaponStartSkill === 'function' && weaponType)
    ? getCharWeaponStartSkill(charId, weaponType)
    : getWeaponSignatureSkill(weapon);
  const jobTier = saveData?.jobTier || 1;
  const routes = {};

  for (const [id, skill] of Object.entries(skillPool)) {
    if (!skill.canEvolve) continue;
    const charEvolution = skill.evoByChar?.[charId];
    const reqPassiveId = charEvolution?.reqPassive ?? skill.reqPassive;
    if (!reqPassiveId || !passivePool[reqPassiveId]) continue;
    if (SIGNATURE_EVOLUTION_WEAPONS.has(weaponType) && signature && id !== signature) continue;
    const targetId = charEvolution?.evoSkillId ?? skill.evoSkillId;
    const target = targetId ? skillPool[targetId] : null;
    if (targetId && !target) continue;
    if ((target?.reqJobTier || 1) > jobTier) continue;
    const allowedWeapons = target?.reqWeaponTypes || skill.reqWeaponTypes || (skill.reqWeaponType ? [skill.reqWeaponType] : null);
    if (allowedWeapons && weaponType && !allowedWeapons.includes(weaponType)) continue;
    if (target?.wandElem && target.wandElem !== weapon?.wandElem) continue;
    routes[id] = {
      targetId,
      reqPassive: reqPassiveId,
      minLv: skill.evolutionMinLv ?? (skill.maxLv || 10),
      name: charEvolution?.evoName || skill.evoName || target?.name || skill.name,
      desc: target?.desc || skill.evoDesc || skill.desc
    };
  }
  return routes;
}

