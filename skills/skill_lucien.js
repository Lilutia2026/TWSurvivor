// 路西安．卡爾茲（小陸）專屬技能與輔助庫（V2.8 統一大卡池雙向標籤定案版・共 13 張卡片）
const LUCIEN_PASSIVES = {
  fastsword: {
    name: '⚡ 萊格藍治快劍術', reqChar: ['lucien'], skillTags: ['lucien_unique'], maxLv: 5,
    desc: '每級連擊觸發率 +2.5%、全技能冷卻縮減 +3%'
  },
  guard: {
    name: '🛡️ 萊格藍治之護', reqChar: ['lucien'], skillTags: ['lucien_unique'], maxLv: 5,
    desc: '每級物理（碰撞）減傷 +3%、魔法（射彈）減傷 +1.5%'
  },
  dualMastery: {
    name: '⚔️ 劍刀雙修', reqChar: ['lucien'], skillTags: ['lucien_unique'], maxLv: 5,
    desc: '每級物理技能無視抗性 +3%；同時持有劍技與刀技時物理傷害 +2%'
  },
  speedUp: {
    name: '🌪️ 疾速術', reqChar: ['lucien'], skillTags: ['lucien_unique'], maxLv: 5,
    desc: '每級移動速度 +7%、全技能暴擊率 +2%'
  },
  nobleFortune: {
    name: '💰 富豪之道', reqChar: ['lucien'], skillTags: ['lucien_unique'], maxLv: 5,
    desc: '每級局內 Seed 獲取 +15%、經驗獲取 +8%'
  }
};

const LUCIEN_SKILLS = {
  // === 路西安一轉元素昇華（每局依武器選定一條路線，持有對應元素法術才啟動共鳴） ===
    aurora_lightning: {
      name: '極光雷閃刺', icon: '⚡', reqChar: ['lucien'], skillTags: ['sword_art'], reqWeaponTypes: ['rapier'],
      isSuperWeapon: true, evoFrom: 'aurorathrust', resonancePartner: 'thunder1',
      type: 'physical', element: 'lightning', statusTags: [], statTags: ['S'], behaviorTags: ['melee', 'aoe'], maxLv: 3,
      baseDmg: 34, perLv: 12, baseCd: 0.85, canEvolve: false,
      resonanceDesc: '需同時持有【⚡ 落雷術】啟動：命中【感電】目標觸發【靜電導引】。',
      desc: '【劍技・物理・雷・S・近戰・範圍】瞬間刺出 3 道交錯極光雷閃尖刺，觸發【雷電超載】延長距離並放大暴傷。'
    },
    renga_fire: {
      name: '烈焰連牙斬', icon: '🔥', reqChar: ['lucien'], skillTags: ['sword_art'], reqWeaponTypes: ['blade'],
      isSuperWeapon: true, evoFrom: 'renga', resonancePartner: 'fire1',
      type: 'physical', element: 'fire', statusTags: [], statTags: ['H'], behaviorTags: ['melee', 'aoe'], maxLv: 3,
      baseDmg: 30, perLv: 10, baseCd: 1.40, canEvolve: false,
      resonanceDesc: '需同時持有【🔥 火箭術】啟動：命中【點燃】目標觸發【助燃劍氣】，使【劍傷灼印】物理增傷額外再 +8%。',
      desc: '【刀技・物理・火・H・近戰・範圍】大扇形 4 連狂暴烈焰劈砍（LV.3 第 4 斬 1.35x），機率引爆火花並附加 2 秒【劍傷灼印】使物理劍技增傷。'
    },
    senku_wind: {
      name: '閃空翔烈破', icon: '🌪️', reqChar: ['lucien'], skillTags: ['sword_art'], reqWeaponTypes: ['longsword'],
      isSuperWeapon: true, evoFrom: 'senku', resonancePartner: 'windblade',
      type: 'physical', element: 'wind', statusTags: [], statTags: ['S', 'H'], behaviorTags: ['ranged', 'aoe'], maxLv: 3,
      baseDmg: 56, perLv: 19, baseCd: 1.25, canEvolve: false,
      resonanceDesc: '需同時持有【🍃 龍捲刃術】啟動：命中【鎌鼬】目標觸發【氣流撕裂】，延長鎌鼬時間並追加微幅風壓切割。',
      desc: '【劍技・物理・風・S+H・遠程・範圍】向前方遠距離轟出多道金白色衝擊光柱，每 3 次施放捲起 2.0s【真空風渦】與 1.0s 失衡。'
    }
};

CHAR_SKILL_REGISTRY.lucien = { passives: LUCIEN_PASSIVES, skills: LUCIEN_SKILLS };
if (typeof registerGlobalPassives === 'function') registerGlobalPassives(LUCIEN_PASSIVES);
if (typeof registerGlobalSkills === 'function') registerGlobalSkills(LUCIEN_SKILLS);
