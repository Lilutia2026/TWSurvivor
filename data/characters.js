// 七大類型定位「自動必升 +1 ＋ 凹點機率 +1」與自由配點規則（V2.4 定案）
const ARCHETYPE_RULES = {
  S:       { name: '刺擊型',   autoStat: 'S',   bonusStat: 'DEX', primaryStats: ['S'] },
  H:       { name: '劈砍型',   autoStat: 'H',   bonusStat: 'DEF', primaryStats: ['H'] },
  'S+H':   { name: '複合型',   autoStat: 'S',   bonusStat: 'DEX', primaryStats: ['S', 'H'] },
  'H+I':   { name: '魔劍型',   autoStat: 'H',   bonusStat: 'AGI', primaryStats: ['H', 'I'] },
  I:       { name: '攻擊型',   autoStat: 'I',   bonusStat: 'DEX', primaryStats: ['I'] },
  MR:       { name: '輔助型',   autoStat: 'MR',  bonusStat: 'AGI', primaryStats: ['MR'] },
  'DEF+H':  { name: '戰鬥型',   autoStat: 'DEF', bonusStat: 'H',   primaryStats: ['DEF', 'H'] },
  H_STRIKE: { name: '打擊型',   autoStat: 'H',   bonusStat: 'DEF', primaryStats: ['H'] }
};

// 全 8 位經典角色台版正統類型與初始數值總表（共 22 筆資料，初始 AGI 皆為 1）
const CHARACTERS = {
  lucien: {
    id: 'lucien', name: '路西安．卡爾茲', title: '卡雷德的貴公子', color: '#3b82f6', playable: false,
    unavailableReason: '維修中',
    defaultVariant: 'longsword',
    equipTags: ['all', 'heavy', 'shield', 'longsword', 'blade', 'rapier'],
    skillTags: ['lucien_unique', 'aurorathrust', 'renga', 'senku', 'enbu', 'fire1', 'thunder1', 'windblade'],
    resonances: {
      lightning: { overloadHits:5, overloadCritDmg: [0.50, 0.60, 0.70], shockCritBonus: 0.15, arcPct: 0.10 },
      fire:      { sparkChance: [0.55, 0.65, 0.65], sparkPct: 0.12, brandDmgBonus: [0.16, 0.19, 0.22], burnExtraBonus: 0.08 },
      wind:      { vortexDur: 2.0, unbalanceDur: 1.0, widthBonus: [0.15, 0.20, 0.25], lv3SuppressBonus: 0.15, cutPct: 0.12 }
    },
    variants: {
      longsword: { wName: '長劍', archetype: 'S+H', initHp: 220, defaultTpl: 'w_long_0', baseStats: { S: 4, H: 3, I: 1, DEF: 2, MR: 1, DEX: 2, AGI: 1 } },
      blade:     { wName: '彎刀', archetype: 'H',   initHp: 240, defaultTpl: 'w_bld_0',  baseStats: { S: 3, H: 4, I: 1, DEF: 2, MR: 1, DEX: 2, AGI: 1 } },
      rapier:    { wName: '細劍', archetype: 'S',   initHp: 200, defaultTpl: 'w_rap_0',  baseStats: { S: 4, H: 3, I: 1, DEF: 3, MR: 1, DEX: 1, AGI: 1 } }
    }
  },

  tichiel: {
    id: 'tichiel', name: '蒂琪愛兒．朱斯彼昂', title: '天真爛漫的聖女', color: '#f472b6', playable: true,
    defaultVariant: 'wand',
    equipTags: ['all', 'robe', 'crystal', 'wand', 'staff', 'mace'],
    skillTags: ['tichiel_magic', 'staff_mace', 'tichiel_unique'],
    resonances: {
      fire:      { mult: [1.50, 1.80, 2.15, 2.50, 2.90], radius: 115 },
      ice:       { mult: [2.80, 3.40, 4.10, 4.80, 5.60] },
      lightning: { mult: [1.80, 2.20, 2.65], jumps: 3, icd: 0.25 },
      holy:      { polyMult: [2.60, 3.20, 3.90, 4.60, 5.40], hammerMult: [3.00, 3.70, 4.50, 5.20, 6.00], waveRadiusBonus: [0, 0.10, 0.20, 0.30, 0.40] }
    },
    variants: {
      wand:  { wName: '法杖', archetype: 'I',     initHp: 170, defaultTpl: 'w_wand_0', baseStats: { S: 1, H: 1, I: 5, DEF: 1, MR: 3, DEX: 1, AGI: 2 } },
      staff: { wName: '權杖', archetype: 'MR',    initHp: 185, defaultTpl: 'w_stf_0',  baseStats: { S: 1, H: 1, I: 3, DEF: 2, MR: 5, DEX: 1, AGI: 1 } },
      mace:  { wName: '釘錘', archetype: 'DEF+H', initHp: 215, defaultTpl: 'w_mace_0', baseStats: { S: 1, H: 3, I: 2, DEF: 4, MR: 3, DEX: 1, AGI: 1 } }
    }

  },
  boris: {
    id: 'boris', name: '波里斯．貞奈曼', title: '冷徹的冬霜劍士', color: '#60a5fa', playable: true,
    defaultVariant: 'tachi',
    equipTags: ['all', 'heavy', 'knuckle', 'tachi', 'greatsword', 'longsword', 'blade'],
    skillTags: ['boris_unique', 'earth_slash', 'ice_strike', 'dark_curse', 'renga', 'enbu', 'ice1'],
    resonances: {
      ice: { name: '❄️ 冬霜碎冰共鳴', mult: [1.4, 1.6, 1.8, 2.0, 2.2], desc: '同時持有【冰彈術】時啟動：冰系技能命中【凍結】目標時觸發純單體【碎冰處決】爆發' },
      dark: { name: '🌑 暗影咒蝕共鳴', mult: [1.25, 1.35, 1.45, 1.55, 1.65], desc: '同時持有【暗咒術】時啟動：暗咒術對已帶異常狀態敵人的單體暗影追擊倍率提升' },
      armor_break: { name: '🔨 裂地破甲共鳴', shatterMult: [0.45, 0.50, 0.55, 0.60, 0.65], desc: '同時持有【圓月斬】時啟動：太刀超武與圓月斬命中【破甲】目標時額外追加 45%～65%【碎甲震盪】物理傷害並無視 30% 抗性' }
    },

    variants: {
      tachi:      { wName: '太刀',   archetype: 'S+H', initHp: 200, defaultTpl: 'w_tach_0', baseStats: { S: 3, H: 4, I: 1, DEF: 2, MR: 2, DEX: 1, AGI: 1 } },
      greatsword: { wName: '雙手劍', archetype: 'H+I', initHp: 185, defaultTpl: 'w_gs_0',   baseStats: { S: 2, H: 4, I: 2, DEF: 2, MR: 2, DEX: 1, AGI: 1 } },
      blade:      { wName: '彎刀',   archetype: 'H',   initHp: 220, defaultTpl: 'w_bld_0',  baseStats: { S: 2, H: 5, I: 1, DEF: 2, MR: 2, DEX: 1, AGI: 1 } }
    }
  },

  maximin: {
    id: 'maximin', name: '麥克斯明．里伯克列', title: '叛逆的疾風劍士', color: '#a855f7', playable: true,
    defaultVariant: 'tachi',
    equipTags: ['all', 'heavy', 'shield', 'knuckle', 'tachi', 'greatsword', 'blade'],
    skillTags: ['maximin_unique', 'poison_slash', 'charge_slash', 'wind_wheel', 'renga', 'earth_slash', 'windblade', 'thunder1', 'dark_curse', 'dark_weaken'],
    resonances: {
      dark: { name: '🌑 毒咒蝕骨共鳴', mult: [1.30, 1.42, 1.55], desc: '同時持有【暗咒術】時啟動：劇毒狂斬引爆毒霧與暗咒追擊傷害大幅強化' },
      lightning: { name: '⚡ 雷鳴魔劍共鳴', jumps: 3, chainMult: [0.45, 0.55, 0.65], desc: '同時持有【落雷術】時啟動：滿月斬命中【感電】敵人時向周圍竄出連鎖閃電清場' },
      wind: { name: '🌪️ 疾風漩渦共鳴', burstMult: [0.40, 0.50, 0.60], desc: '同時持有【龍捲刃術】時啟動：氣漩飛花切割【鎌鼬】目標時引爆疾風氣爆並彈射追蹤小風刃' }
    },

    variants: {
      tachi:      { wName: '太刀',   archetype: 'S+H', initHp: 190, defaultTpl: 'w_tach_0', baseStats: { S: 4, H: 4, I: 1, DEF: 1, MR: 1, DEX: 2, AGI: 1 } },
      greatsword: { wName: '雙手劍', archetype: 'H+I', initHp: 175, defaultTpl: 'w_gs_0',   baseStats: { S: 2, H: 4, I: 2, DEF: 1, MR: 2, DEX: 2, AGI: 1 } },
      blade:      { wName: '彎刀',   archetype: 'H',   initHp: 210, defaultTpl: 'w_bld_0',  baseStats: { S: 3, H: 5, I: 1, DEF: 1, MR: 1, DEX: 2, AGI: 1 } }
    }
  },

  naya: {
    id: 'naya', name: '娜雅特蕾依', title: '沉默的暗影忍姬', color: '#ef4444', playable: true,
    defaultVariant: 'dagger',
    equipTags: ['all', 'heavy', 'ninja', 'dagger', 'dual_blade', 'axe'],
    skillTags: ['naya_unique', 'sword_qi', 'kunai_throw', 'renga', 'shuriken_throw', 'ice1', 'dark_curse', 'thunder1'],
    resonances: {
      ice:       { name: '❄️ 寒氣貫刺共鳴', mult: [1.45, 1.65, 1.85], desc: '同時持有【冰彈術】時啟動：貫氣劍式命中【凍結】目標時觸發單體【寒冰穿心刺】爆發' },
      dark:      { name: '🌑 影咒暗殺共鳴', mult: [1.30, 1.45, 1.60], cloneBonusChance: 0.10, desc: '同時持有【暗咒術】時啟動：分身亂擊與暗咒追擊增傷，暗殺本能影分身追擊率額外 +10% 並必傳【暗蝕】' },
      lightning: { name: '⚡ 雷牙奔雷共鳴', jumps: 3, chainMult: [0.45, 0.55, 0.65], desc: '同時持有【落雷術】時啟動：雷鳴雙牙命中【感電】目標時引動落雷劈擊與電弧彈跳' }
    },
    variants: {
      dagger:     { wName: '短劍', archetype: 'S',   initHp: 185, defaultTpl: 'w_dag_0', baseStats: { S: 4, H: 2, I: 1, DEF: 1, MR: 1, DEX: 4, AGI: 1 } },
      dual_blade: { wName: '短刀', archetype: 'S+H', initHp: 205, defaultTpl: 'w_db_0',  baseStats: { S: 4, H: 3, I: 1, DEF: 1, MR: 1, DEX: 3, AGI: 1 } },
      axe:        { wName: '雙斧', archetype: 'H',   initHp: 225, defaultTpl: 'w_axe_0', baseStats: { S: 2, H: 4, I: 1, DEF: 1, MR: 1, DEX: 4, AGI: 1 } }
    }
  },

  sivelin: {
    id: 'sivelin', name: '希培林．武', title: '失憶的紅蓮槍豪', color: '#f97316', playable: true,
    defaultVariant: 'spear',
    equipTags: ['all', 'heavy', 'knuckle', 'spear', 'polearm'],
    skillTags: ['spear_art', 'sivelin_unique'],
    resonances: {
      crimsonWave:   { rangeByLv: new Array(280, 420, 560), widthByLv: new Array(72, 108, 144), hits: 3, armorBreakIgnoreRes: 0.40, armorBreakCritDmg: 0.35 },
      skyFireDragon: { hitsByLv: new Array(3, 3, 4), radiusByLv: new Array(145, 175, 205), burstRadius: 115, burstMult: 0.85 }
    },
    variants: {
      spear:   { wName: '槍', archetype: 'S',        initHp: 220, defaultTpl: 'w_spr_0',  baseStats: { S: 5, H: 2, I: 1, DEF: 2, MR: 1, DEX: 2, AGI: 1 } },
      polearm: { wName: '棍', archetype: 'H_STRIKE', initHp: 240, defaultTpl: 'w_pole_0', baseStats: { S: 4, H: 4, I: 1, DEF: 2, MR: 1, DEX: 1, AGI: 1 } }
    }
  },

  mila: {
    id: 'mila', name: '美菈．奈伯拉斯卡', title: '紅海的狂野女船長', color: '#ec4899', playable: false,
    defaultVariant: 'whip',
    equipTags: ['all', 'heavy', 'ninja', 'whip', 'flail'],
    variants: {
      whip:  { wName: '鞭',   archetype: 'H',   initHp: 210, defaultTpl: 'w_bld_1',  baseStats: { S: 2, H: 4, I: 1, DEF: 1, MR: 2, DEX: 3, AGI: 1 } },
      flail: { wName: '鏈錘', archetype: 'S+H', initHp: 190, defaultTpl: 'w_long_1', baseStats: { S: 4, H: 4, I: 1, DEF: 1, MR: 1, DEX: 2, AGI: 1 } }
    }
  },

  ispin: {
    id: 'ispin', name: '伊絲萍．查爾斯', title: '男裝的王國公主', color: '#eab308', playable: false,
    defaultVariant: 'longsword',
    equipTags: ['all', 'heavy', 'shield', 'longsword', 'blade', 'rapier'],
    variants: {
      longsword: { wName: '長劍', archetype: 'S+H', initHp: 200, defaultTpl: 'w_long_1', baseStats: { S: 4, H: 3, I: 1, DEF: 2, MR: 1, DEX: 2, AGI: 1 } },
      blade:     { wName: '彎刀', archetype: 'H',   initHp: 220, defaultTpl: 'w_bld_1',  baseStats: { S: 3, H: 4, I: 1, DEF: 2, MR: 1, DEX: 2, AGI: 1 } },
      rapier:    { wName: '細劍', archetype: 'S',   initHp: 185, defaultTpl: 'w_rap_1',  baseStats: { S: 4, H: 3, I: 1, DEF: 2, MR: 1, DEX: 2, AGI: 1 } }
    }
  }
};
function getCurrentCharData() {
  const cid = (typeof saveData !== 'undefined' && saveData.charId) ? saveData.charId : 'lucien';
  return CHARACTERS[cid] || CHARACTERS.lucien;
}

function getCurrentCharVariant() {
  const ch = getCurrentCharData();
  const vid = (typeof saveData !== 'undefined' && saveData.variantId && ch.variants[saveData.variantId])
    ? saveData.variantId : ch.defaultVariant;
  return { id: vid, ...ch.variants[vid] };
}

function getCurrentArchetypeRule() {
  const v = getCurrentCharVariant();
  return ARCHETYPE_RULES[v.archetype] || ARCHETYPE_RULES['S+H'];
}

// 自由配點消耗：本職專長屬性與機能屬性 (DEF/DEX/AGI) 固定 1 pt，跨系輸出屬性 2 pt
function getStatPointCost(statKey) {
  if (['DEF', 'DEX', 'AGI'].includes(statKey)) return 1;
  const rule = getCurrentArchetypeRule();
  return rule.primaryStats.includes(statKey) ? 1 : 2;
}
