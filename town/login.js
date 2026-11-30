// 選角與創角共用角色資料。建立或進村前，試選的型態只存在畫面中。
const LOGIN_ROSTER_POSITIONS = [
    [803, 679, 2.03], [570, 481, 1.73], [465, 659, 1.96], [1187, 674, 1.96], [1030, 492, 1.75]
];
const LOGIN_STAT_LABELS = { HP: '基礎生命', S: '刺擊', H: '砍劈', I: '魔攻', DEF: '物防', MR: '魔防', DEX: '命中', AGI: '敏捷' };
const loginView = document.getElementById('login-select-view');
const loginRoster = document.getElementById('login-char-grid');
const loginCreateDialog = document.getElementById('login-create-dialog');
const loginCreateForm = document.getElementById('login-create-form');
const loginCreateName = document.getElementById('login-create-input');
const loginOpenCreate = document.getElementById('login-open-create');
const loginMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const loginRosterContext = document.getElementById('login-roster-canvas').getContext('2d');
const loginCreateContext = document.getElementById('login-create-canvas').getContext('2d');
let loginRosterPage = 0;
let loginCharacterId = null;
let loginVariantId = null;
let loginPreviewFrame = null;
let loginRosterSprites = [];
let loginCreateSprite = null;
let loginDraftVariantId = null;
let loginEditingTrial = false;
let loginNameComposing = false;
let loginImeEnter = false;

function getLoginRoster() {
    return Object.values(CHARACTERS).sort((a, b) => Number(b.playable) - Number(a.playable));
}

function openLoginSelectScreen() {
    leaveTownRaidia();
    document.getElementById('stage-select-view').style.display = 'none';
    if (loginCreateDialog.open) loginCreateDialog.close();
    loginView.style.display = 'flex';
    const current = CHARACTERS[saveData.charId];
    const available = getLoginRoster().filter(character => character.playable);
    const next = current?.playable ? current :
        available.find(character => hasStartedTrialCharacter(character.id)) || available[0] || current;
    if (next) selectLoginCharacter(next.id);
    AudioManager.play('char_select');
}

function logoutToCharacterSelect() {
    if (typeof saveGame === 'function') saveGame();
    openLoginSelectScreen();
}

function getLoginSprite(charId, position) {
    return {
        charId, position, pose: SpriteAnimManager.getShowcasePose(charId),
        atlas: SpriteAnimManager.ensureLoaded(charId), animationState: {}
    };
}

function renderLoginRoster() {
    const roster = getLoginRoster();
    const size = LOGIN_ROSTER_POSITIONS.length;
    const start = loginRosterPage * size;
    const pageCount = Math.ceil(roster.length / size);
    const visibleRoster = roster.slice(start, start + size);
    const positions = visibleRoster.length < 4
        ? [LOGIN_ROSTER_POSITIONS[2], LOGIN_ROSTER_POSITIONS[0], LOGIN_ROSTER_POSITIONS[3]] : LOGIN_ROSTER_POSITIONS;
    loginRosterSprites = visibleRoster.map((character, index) => getLoginSprite(character.id, positions[index]));
    loginRoster.replaceChildren(...loginRosterSprites.map(({ charId, position: [x, y] }) => {
        const character = CHARACTERS[charId];
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'login-roster-button';
        button.dataset.characterId = charId;
        button.style.left = x / 1672 * 100 + '%';
        button.style.top = y / 941 * 100 + '%';
        button.setAttribute('aria-pressed', String(charId === loginCharacterId));
        button.setAttribute('aria-label', character.name +
            (character.playable ? '' : '，' + (character.unavailableReason || '尚未開放')));
        button.onclick = () => selectLoginCharacter(charId, true);
        return button;
    }));
    document.getElementById('login-pagination').hidden = pageCount <= 1;
    document.getElementById('login-page-number').textContent = (loginRosterPage + 1) + '／' + pageCount;
    document.getElementById('login-prev-page').disabled = loginRosterPage === 0;
    document.getElementById('login-next-page').disabled = loginRosterPage + 1 >= pageCount;
}

function changeLoginRosterPage(offset) {
    const target = getLoginRoster()[(loginRosterPage + offset) * LOGIN_ROSTER_POSITIONS.length];
    if (target) selectLoginCharacter(target.id);
}

function selectLoginCharacter(charId, restoreFocus = false) {
    const character = CHARACTERS[charId];
    if (!character) return;
    const page = Math.floor(getLoginRoster().findIndex(entry => entry.id === charId) / LOGIN_ROSTER_POSITIONS.length);
    const pageChanged = !loginRosterSprites.length || page !== loginRosterPage;
    loginCharacterId = charId;
    const savedVariant = getSavedTrialVariant(charId);
    loginVariantId = character.variants[savedVariant] ? savedVariant : character.defaultVariant;
    loginRosterPage = page;
    if (pageChanged) renderLoginRoster();
    for (const button of loginRoster.children) {
        button.setAttribute('aria-pressed', String(button.dataset.characterId === charId));
    }
    updateLoginSelection();
    requestLoginPreview();
    if (restoreFocus) loginRoster.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

function updateLoginSelection() {
    const character = CHARACTERS[loginCharacterId];
    const started = hasStartedTrialCharacter(character.id);
    const profile = getTrialCharacterProfile(character.id);
    const variant = character.variants[loginVariantId];
    const archetype = ARCHETYPE_RULES[variant.archetype]?.name;
    document.getElementById('login-character-name').textContent = started ? profile.charName || character.name : character.name;
    document.getElementById('login-character-status').textContent = !character.playable ? (character.unavailableReason || '尚未開放') :
        [started ? 'LV.' + profile.outLv : '', variant.wName, archetype].filter(Boolean).join(' ・ ');
    loginOpenCreate.textContent = started && DEV_ONLY ? '試玩型態' : '建立角色';
    loginOpenCreate.disabled = !character.playable || (started && !DEV_ONLY);
    document.getElementById('login-enter-town').disabled = !character.playable || !started;
}

function stopLoginPreview() {
    if (loginPreviewFrame !== null) cancelAnimationFrame(loginPreviewFrame);
    loginPreviewFrame = null;
}

function requestLoginPreview() {
    if (loginPreviewFrame === null) loginPreviewFrame = requestAnimationFrame(drawLoginPreview);
}

function drawLoginSelection(ctx, x, y, radius) {
    const radiusX = radius * 1.38;
    ctx.save();
    ctx.strokeStyle = '#ffe7a2';
    ctx.shadowColor = '#fbb03b';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusX * .37, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

function drawLoginSprite(ctx, sprite, now, selected = false) {
    const { charId, pose, position: [x, y, scale], animationState } = sprite;
    if (pose && SpriteAnimManager.drawCharacter(ctx, charId, x, y, {
        ...pose, animationState, scale, timeSec: now / 1000,
        drawSelection: selected ? drawLoginSelection : undefined
    })) return;
    if (selected) drawLoginSelection(ctx, x, y, 27 * scale);
    ctx.fillStyle = '#453653e8';
    ctx.beginPath();
    ctx.roundRect(x - 25, y - 62, 50, 54, 8);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#f8e9ff';
    ctx.fillText(CHARACTERS[charId].name.charAt(0), x, y - 24);
}

function drawLoginPreview(now) {
    loginPreviewFrame = null;
    if (loginView.style.display !== 'flex') return;
    const time = loginMotion.matches ? 0 : now;
    loginRosterContext.clearRect(0, 0, 1672, 941);
    for (const sprite of loginRosterSprites) {
        drawLoginSprite(loginRosterContext, sprite, time, sprite.charId === loginCharacterId);
    }
    if (loginCreateDialog.open && loginCreateSprite) {
        loginCreateContext.clearRect(0, 0, 520, 600);
        drawLoginSprite(loginCreateContext, loginCreateSprite, time);
    }
    if (!loginMotion.matches || loginRosterSprites.some(sprite => sprite.atlas?.loading) ||
        (loginCreateDialog.open && loginCreateSprite?.atlas?.loading)) requestLoginPreview();
}

function renderLoginCreateVariants(character) {
    const variants = Object.entries(character.variants);
    document.getElementById('login-create-variants').replaceChildren(...variants.map(([id, variant]) => {
        const button = document.createElement('button');
        const icon = document.createElement('span');
        const label = document.createElement('strong');
        const type = document.createElement('small');
        button.type = 'button';
        button.className = 'login-variant';
        button.dataset.variantId = id;
        icon.className = 'login-variant-icon';
        icon.setAttribute('aria-hidden', 'true');
        label.textContent = variant.wName;
        type.textContent = ARCHETYPE_RULES[variant.archetype]?.name || '';
        button.append(icon, label, type);
        button.onclick = () => showLoginCreateVariant(character, id);
        return button;
    }));
    showLoginCreateVariant(character, loginVariantId);
}

function showLoginCreateVariant(character, id) {
    const variant = character.variants[id];
    loginDraftVariantId = id;
    for (const button of document.getElementById('login-create-variants').children) {
        button.setAttribute('aria-pressed', String(button.dataset.variantId === id));
    }
    const starter = ITEM_WEAPONS.find(item => item.tplId === variant.defaultTpl);
    const skillId = CHAR_WEAPON_START_SKILL_MAP[character.id]?.[id] ||
        starter?.startSkill || getCharWeaponStartSkill(character.id, id);
    const randomElement = character.id === 'tichiel' && id === 'wand' && !starter?.wandElem;
    document.getElementById('login-create-starter').textContent = starter?.name || variant.wName;
    document.getElementById('login-create-skill').textContent = randomElement
        ? '隨法杖元素決定' : getSkillDisplayName(skillId);
    const stats = { HP: variant.initHp, ...variant.baseStats };
    document.getElementById('login-create-stats').replaceChildren(...Object.entries(LOGIN_STAT_LABELS).map(([key, label]) => {
        const row = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = label;
        dd.textContent = stats[key];
        row.append(dt, dd);
        return row;
    }));
}

function openLoginCreateDialog() {
    const character = CHARACTERS[loginCharacterId];
    if (!character?.playable || loginCreateDialog.open) return;
    loginEditingTrial = hasStartedTrialCharacter(character.id);
    if (loginEditingTrial && !DEV_ONLY) return;
    document.getElementById('login-create-title').textContent = loginEditingTrial ? '試玩型態' : '建立角色';
    document.getElementById('login-create-name').textContent = character.name;
    document.getElementById('login-create-subtitle').textContent = character.title;
    document.getElementById('login-create-name-field').hidden = loginEditingTrial;
    document.getElementById('login-create-submit').textContent = loginEditingTrial ? '套用型態' : '確認建立';
    loginCreateName.required = !loginEditingTrial;
    loginCreateForm.reset();
    loginCreateName.setCustomValidity('');
    renderLoginCreateVariants(character);
    loginCreateSprite = getLoginSprite(character.id, [260, 434, 2.54]);
    loginCreateDialog.showModal();
    requestLoginPreview();
}

function enterRaidiaFromLogin() {
    if (loginCreateDialog.open) loginCreateDialog.close();
    stopLoginPreview();
    if (typeof saveGame === 'function') saveGame();
    recordDevPlayCount('sessions');
    enterTownRaidia();
}

function confirmEnterTownFromLogin() {
    if (!hasStartedTrialCharacter(loginCharacterId)) return;
    if (switchCharacterVariant(loginCharacterId, loginVariantId)) enterRaidiaFromLogin();
}

loginOpenCreate.onclick = openLoginCreateDialog;
loginCreateDialog.querySelector('.login-create-close').onclick = () => loginCreateDialog.close();
loginCreateDialog.querySelector('[data-close-create]').onclick = () => loginCreateDialog.close();
loginCreateDialog.addEventListener('close', () => {
    loginCreateSprite = null;
    loginNameComposing = false;
    if (loginView.style.display === 'flex' && !loginOpenCreate.disabled) loginOpenCreate.focus({ preventScroll: true });
});
loginCreateName.addEventListener('input', () => loginCreateName.setCustomValidity(''));
loginCreateName.addEventListener('compositionstart', () => { loginNameComposing = true; });
loginCreateName.addEventListener('compositionend', () => { loginNameComposing = false; });
loginCreateName.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || !(event.isComposing || loginNameComposing || event.keyCode === 229)) return;
    // 讓輸入法處理 Enter，僅略過同一次按鍵觸發的表單送出。
    loginImeEnter = true;
    setTimeout(() => { loginImeEnter = false; }, 0);
});
loginCreateForm.addEventListener('submit', event => {
    event.preventDefault();
    if (loginNameComposing || loginImeEnter) return;
    if (loginEditingTrial) {
        loginVariantId = loginDraftVariantId;
        updateLoginSelection();
        loginCreateDialog.close();
        return;
    }
    const name = loginCreateName.value.trim().normalize('NFC');
    if (!isValidTrialCharacterName(name)) {
        loginCreateName.setCustomValidity('請輸入 1 到 16 字的角色名稱，並以文字或數字開頭。');
        loginCreateName.reportValidity();
        return;
    }
    if (switchCharacterVariant(loginCharacterId, loginDraftVariantId, name)) enterRaidiaFromLogin();
});
loginMotion.addEventListener('change', requestLoginPreview);
