// ============================================================================
// 《TW倖存者》雷蒂亞村莊的移動與互動
// ============================================================================

const TOWN_STATE = {
    active: false,
    canvas: null,
    ctx: null,
    viewWidth: 960,
    viewHeight: 640,
    rafId: null,
    lastTime: 0,
    player: { x: 996, y: 586, speed: 240, flipX: false, walkTime: 0, targetX: null, targetY: null },
    camX: 356,
    camY: 176,
    zoom: 1,
    keys: {},
    isMouseDown: false,
    activeTarget: null,
    bgImg: null,
    bgLoaded: false,
    bgLoadFailed: false,
    npcImages: new Map(),
    toolbarCollapsed: false,
    localPlayerId: null,
    roomCode: 'RAID-' + Math.random().toString(36).substring(2, 6).toUpperCase(),
    roomMembers: [], // 預留私人房主世界（1~4 人）同步接口
    isNight: null,   // null = 自動同步真實時間（18:00~05:59 為星夜）；true/false = 手動切換
    hasSpawned: false
};

// 取得目前雷蒂亞是否為星夜狀態
function getRaidiaNightMode() {
    if (typeof TOWN_STATE.isNight === 'boolean') return TOWN_STATE.isNight;
    const h = new Date().getHours();
    return h >= 18 || h < 6;
}

// 切換雷蒂亞白晝／星夜光影與對應 BGM（彩蛋互動）
function toggleTownDayNight() {
    TOWN_STATE.isNight = !getRaidiaNightMode();
    applyRaidiaBgm();
    if (typeof updateTownHeaderInfo === 'function') updateTownHeaderInfo();
}

// 依目前日夜狀態播放雷蒂亞專屬配樂
function applyRaidiaBgm() {
    if (typeof AudioManager === 'undefined') return;
    const night = getRaidiaNightMode();
    AudioManager.play(night ? 'raidia_night' : 'raidia_day');
}

// 初始化並進入樹上精靈村・雷蒂亞（keepPos = true 時保留按 F 互動當下座標）
function enterTownRaidia(keepPos = false) {
    const townView = document.getElementById('town-raidia-view');
    if (!townView) return;

    ['login-select-view', 'stage-select-view'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    townView.style.display = 'flex';
    TOWN_STATE.active = true;
    if (!TOWN_STATE.canvas) {
        TOWN_STATE.canvas = document.getElementById('town-canvas');
        TOWN_STATE.ctx = TOWN_STATE.canvas.getContext('2d');
        bindTownEvents();
    }

       // 1. 滿版無邊框容器設定
       const wrap = TOWN_STATE.canvas.parentElement;
       if (wrap) {
           wrap.style.flex = '1';
           wrap.style.minHeight = '0';
           wrap.style.width = '100%';
           wrap.style.overflow = 'hidden';
       }
       TOWN_STATE.canvas.style.width = '100%';
       TOWN_STATE.canvas.style.height = '100%';
       TOWN_STATE.canvas.style.maxWidth = 'none';
       TOWN_STATE.canvas.style.maxHeight = 'none';
       TOWN_STATE.canvas.style.border = 'none';
       TOWN_STATE.canvas.style.borderRadius = '0';
   
       // 2. 動態貼合視窗實際像素 ＋ 維持原版 640px 視野距離感
       syncTownViewportSize();
   
       if (!keepPos || !TOWN_STATE.hasSpawned) {
           TOWN_STATE.player.x = TOWN_RAIDIA_MAP.spawnPoint.x;
           TOWN_STATE.player.y = TOWN_RAIDIA_MAP.spawnPoint.y;
           TOWN_STATE.hasSpawned = true;
           const visW = TOWN_STATE.viewWidth / TOWN_STATE.zoom;
           const visH = TOWN_STATE.viewHeight / TOWN_STATE.zoom;
           TOWN_STATE.camX = Math.max(0, Math.min(TOWN_RAIDIA_MAP.width - visW, TOWN_STATE.player.x - visW / 2));
           TOWN_STATE.camY = Math.max(0, Math.min(TOWN_RAIDIA_MAP.height - visH, TOWN_STATE.player.y - visH / 2));
       }
   
    TOWN_STATE.player.targetX = null;
    TOWN_STATE.player.targetY = null; 
    TOWN_STATE.player.walkTime = 0;
    TOWN_STATE.player.spriteAnimation = {};
    TOWN_STATE.activeTarget = null;
    MobileControls.setTownTarget(null);

    if (!TOWN_STATE.bgImg && TOWN_RAIDIA_MAP.bgImage) {
        const img = new Image();
        img.onload = () => { TOWN_STATE.bgLoaded = true; };
        img.onerror = () => { TOWN_STATE.bgLoadFailed = true; };
        img.src = TOWN_RAIDIA_MAP.bgImage;
        TOWN_STATE.bgImg = img;
    }
    for (const item of TOWN_RAIDIA_MAP.interactables) {
        const src = item.sprite?.src;
        if (!src || TOWN_STATE.npcImages.has(src)) continue;
        const image = new Image();
        image.src = src;
        TOWN_STATE.npcImages.set(src, image);
    }

    applyRaidiaBgm();
    if (typeof updateTownHeaderInfo === 'function') updateTownHeaderInfo();
    if (TOWN_STATE.rafId) cancelAnimationFrame(TOWN_STATE.rafId);
    TOWN_STATE.lastTime = performance.now();
    TOWN_STATE.rafId = requestAnimationFrame(townLoop);
}

// 離開雷蒂亞村莊
function leaveTownRaidia() {
    TOWN_STATE.active = false;
    MobileControls.clear(true);
    if (TOWN_STATE.rafId) {
        cancelAnimationFrame(TOWN_STATE.rafId);
        TOWN_STATE.rafId = null;
    }
    const townView = document.getElementById('town-raidia-view');
    if (townView) townView.style.display = 'none';
}

function isAnyTownModalOpen() {
    const modal = document.getElementById('npc-modal-overlay');
    return modal && modal.style.display === 'flex';
}

// 分發呼叫對應的獨立 NPC 功能檔案或傳送門新頁面
function triggerTownInteractable(target) {
    if (!target || !target.handler) return;
    if (typeof window[target.handler] === 'function') {
        window[target.handler](target);
    } else {
        console.warn(`[Town] 尚未掛載互動模組: ${target.handler}`);
    }
}

function getTownSpriteBounds(item) {
    if (!item.sprite) return null;
    const { src, scale, anchorX } = item.sprite;
    const image = TOWN_STATE.npcImages.get(src);
    if (!image?.complete || !image.naturalWidth) return null;
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    return { image, x: item.x - (anchorX ?? image.naturalWidth / 2) * scale, y: item.y - height, width, height };
}
// ============================================================================
// 雷蒂亞畫布與操作
// ============================================================================
function syncTownViewportSize() {
    const canvas = TOWN_STATE.canvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || Math.max(1, window.innerWidth);
    const h = rect.height || Math.max(1, window.innerHeight - 52);
    // 手機橫向保留廣場上下視野，讓櫃台和傳送門能同時進入畫面。
    const zoom = MobileControls.enabled ? Math.max(0.55, h / 550) : Math.max(1, h / 650);
    const { viewWidth, viewHeight, zoom: previousZoom } = TOWN_STATE;
    if (w !== viewWidth || h !== viewHeight || zoom !== previousZoom) {
        const visibleWidth = w / zoom, visibleHeight = h / zoom;
        TOWN_STATE.camX = Math.max(0, Math.min(TOWN_RAIDIA_MAP.width - visibleWidth,
            TOWN_STATE.camX + (viewWidth / previousZoom - visibleWidth) / 2));
        TOWN_STATE.camY = Math.max(0, Math.min(TOWN_RAIDIA_MAP.height - visibleHeight,
            TOWN_STATE.camY + (viewHeight / previousZoom - visibleHeight) / 2));
    }
    // 以 CSS 像素計算鏡頭和輸入，再依螢幕像素密度配置畫布。
    TOWN_STATE.viewWidth = w;
    TOWN_STATE.viewHeight = h;
    TOWN_STATE.zoom = zoom;
    const density = Math.min(window.devicePixelRatio || 1, 3);
    const pixelWidth = Math.max(1, Math.round(w * density));
    const pixelHeight = Math.max(1, Math.round(h * density));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
}

function bindTownEvents() {
    const syncActiveViewport = () => { if (TOWN_STATE.active) syncTownViewportSize(); };
    // 旋轉時 Canvas 版面尺寸可能在視窗 resize 事件之後才更新。
    const viewportObserver = new ResizeObserver(syncActiveViewport);
    viewportObserver.observe(TOWN_STATE.canvas);
    window.addEventListener('resize', syncActiveViewport);

    window.addEventListener('keydown', (e) => {
        if (!TOWN_STATE.active || MobileControls.portrait) return;
        const key = e.key.toLowerCase();

        // ESC 預設關閉所有市集對話視窗
        if (key === 'escape') {
            if (isAnyTownModalOpen() && typeof closeNpcModalShell === 'function') {
                e.preventDefault();
                closeNpcModalShell();
            }
            return;
        }

        // 快捷鍵 I（背包）、C（素質配點）、P（組隊與世界成員列表）
        if (key === 'i') { e.preventDefault(); toggleTownShortcutModal('bag'); return; }
        if (key === 'c') { e.preventDefault(); toggleTownShortcutModal('stats'); return; }
        if (key === 'p') { e.preventDefault(); toggleTownShortcutModal('party'); return; }

        if (isAnyTownModalOpen()) return;
        TOWN_STATE.keys[key] = true;
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
            TOWN_STATE.player.targetX = null;
            TOWN_STATE.player.targetY = null;
        }
        if (key === 'f' && TOWN_STATE.activeTarget) {
            e.preventDefault();
            triggerTownInteractable(TOWN_STATE.activeTarget);
        }
    });

    window.addEventListener('keyup', (e) => { TOWN_STATE.keys[e.key.toLowerCase()] = false; });

    const recordTownMousePos = (e) => {
        const rect = TOWN_STATE.canvas.getBoundingClientRect();
        TOWN_STATE.mouseScreenX = e.clientX - rect.left;
        TOWN_STATE.mouseScreenY = e.clientY - rect.top;
        const z = TOWN_STATE.zoom || 1;
        const mx = TOWN_STATE.mouseScreenX / z + TOWN_STATE.camX;
        const my = TOWN_STATE.mouseScreenY / z + TOWN_STATE.camY;
        const b = TOWN_RAIDIA_MAP.walkBounds;
        TOWN_STATE.player.targetX = Math.max(b.minX, Math.min(b.maxX, mx));
        TOWN_STATE.player.targetY = Math.max(b.minY, Math.min(b.maxY, my));
        return { mx, my };
    };

    TOWN_STATE.canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || e.sourceCapabilities?.firesTouchEvents || !TOWN_STATE.active || MobileControls.portrait || isAnyTownModalOpen()) return;
        e.preventDefault();
        const { mx, my } = recordTownMousePos(e);
        for (const item of TOWN_RAIDIA_MAP.interactables) {
            if (Math.hypot(TOWN_STATE.player.x - item.x, TOWN_STATE.player.y - item.y) > item.radius) continue;
            const sprite = getTownSpriteBounds(item);
            const clickedSprite = sprite && mx >= sprite.x && mx <= sprite.x + sprite.width &&
                my >= sprite.y && my <= sprite.y + sprite.height;
            if (clickedSprite || Math.hypot(mx - item.x, my - item.y) <= 45) {
                TOWN_STATE.isMouseDown = false;
                TOWN_STATE.player.targetX = null;
                TOWN_STATE.player.targetY = null;
                triggerTownInteractable(item);
                return;
            }
        }
        TOWN_STATE.isMouseDown = true;
    });

    window.addEventListener('mousemove', (e) => {
        if (!TOWN_STATE.isMouseDown) return;
        if ((e.buttons & 1) === 0 || !TOWN_STATE.active || isAnyTownModalOpen()) {
            TOWN_STATE.isMouseDown = false;
            return;
        }
        recordTownMousePos(e);
    });

    window.addEventListener('mouseup', (e) => {
        if (e.button === 0) TOWN_STATE.isMouseDown = false;
    });

    window.addEventListener('blur', () => { TOWN_STATE.isMouseDown = false; });
}

function townLoop(now) {
    if (!TOWN_STATE.active) return;
    const dt = Math.min(0.05, (now - TOWN_STATE.lastTime) / 1000);
    TOWN_STATE.lastTime = now;
    if (TOWN_STATE.bgLoaded && !MobileControls.portrait) updateTownPlayer(dt);
    drawTownScene();
    TOWN_STATE.rafId = requestAnimationFrame(townLoop);
}

function updateTownPlayer(dt) {
    if (isAnyTownModalOpen()) return;
    const p = TOWN_STATE.player, k = TOWN_STATE.keys;
    let dx = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0);
    let dy = (k['s'] || k['arrowdown'] ? 1 : 0) - (k['w'] || k['arrowup'] ? 1 : 0);
    const touch = MobileControls.movement;
    if (touch.active) {
        dx = touch.x; dy = touch.y;
        TOWN_STATE.isMouseDown = false;
        p.targetX = p.targetY = null;
    }

    let nextX = p.x, nextY = p.y;
    p.vx = 0; p.vy = 0;
    if (TOWN_STATE.isMouseDown && TOWN_STATE.mouseScreenX !== undefined) {
        const z = TOWN_STATE.zoom || 1;
        const b = TOWN_RAIDIA_MAP.walkBounds;
        p.targetX = Math.max(b.minX, Math.min(b.maxX, TOWN_STATE.mouseScreenX / z + TOWN_STATE.camX));
        p.targetY = Math.max(b.minY, Math.min(b.maxY, TOWN_STATE.mouseScreenY / z + TOWN_STATE.camY));
    }
    if (dx !== 0 || dy !== 0) {
        TOWN_STATE.isMouseDown = false;
        const len = touch.active ? 1 : Math.hypot(dx, dy);
        p.vx = dx / len; p.vy = dy / len;
        nextX += p.vx * p.speed * dt;
        nextY += p.vy * p.speed * dt;
        if (dx !== 0) p.flipX = dx < 0;
        p.walkTime += dt * 10;
    } else if (p.targetX !== null && p.targetY !== null) {
        const dist = Math.hypot(p.targetX - p.x, p.targetY - p.y);
        if (dist > 6) {
            p.vx = (p.targetX - p.x) / dist;
            p.vy = (p.targetY - p.y) / dist;
            nextX += p.vx * p.speed * dt;
            nextY += p.vy * p.speed * dt;
            if (Math.abs(p.vx) > 0.05) p.flipX = p.vx < 0;
            p.walkTime += dt * 10;
        } else {
            if (!TOWN_STATE.isMouseDown) { p.targetX = p.targetY = null; }
            p.walkTime = 0;
        }
    } else { p.walkTime = 0; }

           // 樹上精靈村・雷蒂亞 15 頂點多邊形木棧道碰撞 ＋ 中央雕像圓形障礙判定
           const isPointInPolyArray = (px, py, poly) => {
            if (!Array.isArray(poly) || poly.length < 3) return false;
            let inside = false;
            for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
                const xi = poly[i].x, yi = poly[i].y;
                const xj = poly[j].x, yj = poly[j].y;
                const intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi + 0.00001) + xi);
                if (intersect) inside = !inside;
            }
            return inside;
        };
    
        const isPointInRaidiaPoly = (px, py) => {
            const poly = TOWN_RAIDIA_MAP.walkablePolygon;
            if (Array.isArray(poly) && poly.length >= 3 && !isPointInPolyArray(px, py, poly)) return false;
            if (Array.isArray(TOWN_RAIDIA_MAP.blockedPolygons)) {
                for (const bPoly of TOWN_RAIDIA_MAP.blockedPolygons) {
                    if (isPointInPolyArray(px, py, bPoly)) return false;
                }
            }
            return true;
        };
    
        const resolveRaidiaCollision = (nx, ny) => {
            let fx = p.x, fy = p.y;
            // 分軸滑動檢測：沿木棧道懸崖邊緣與櫃台禁行多邊形移動時可平滑滑行不卡死
            if (isPointInRaidiaPoly(nx, fy)) fx = nx;
            if (isPointInRaidiaPoly(fx, ny)) fy = ny;
    
            // 中央精靈雕像圓形碰撞推開
            if (Array.isArray(TOWN_RAIDIA_MAP.obstacles)) {
                for (const ob of TOWN_RAIDIA_MAP.obstacles) {
                    const dist = Math.hypot(fx - ob.x, fy - ob.y);
                    if (dist < ob.radius && dist > 0.001) {
                        const pushX = ob.x + ((fx - ob.x) / dist) * ob.radius;
                        const pushY = ob.y + ((fy - ob.y) / dist) * ob.radius;
                        if (isPointInRaidiaPoly(pushX, pushY)) { fx = pushX; fy = pushY; }
                    }
                }
            }
            return { x: fx, y: fy };
        };
    
        const resolvedPos = resolveRaidiaCollision(nextX, nextY);
        if (isPointInRaidiaPoly(resolvedPos.x, resolvedPos.y)) {   
        p.x = resolvedPos.x;
        p.y = resolvedPos.y;
    } else {
        // 萬一因視窗卡頓或誤點出界，自動拉回最近的安全出生點
        p.x = TOWN_RAIDIA_MAP.spawnPoint.x;
        p.y = TOWN_RAIDIA_MAP.spawnPoint.y;
        p.targetX = null;
        p.targetY = null;
    }

    // 原版平滑鏡頭跟隨角色（含縮放倍率換算 ＋ 地圖四邊界夾緊）
    const z = TOWN_STATE.zoom || 1;
    const viewW = TOWN_STATE.viewWidth / z;
    const viewH = TOWN_STATE.viewHeight / z;
    const maxCamX = Math.max(0, TOWN_RAIDIA_MAP.width - viewW);
    const maxCamY = Math.max(0, TOWN_RAIDIA_MAP.height - viewH);
    const targetCamX = Math.max(0, Math.min(maxCamX, p.x - viewW / 2));
    const targetCamY = Math.max(0, Math.min(maxCamY, p.y - viewH / 2));
    TOWN_STATE.camX += (targetCamX - TOWN_STATE.camX) * Math.min(1, dt * 10);
    TOWN_STATE.camY += (targetCamY - TOWN_STATE.camY) * Math.min(1, dt * 10);

    let nearest = null, minDist = Infinity;
    for (const item of TOWN_RAIDIA_MAP.interactables) {
        const d = Math.hypot(p.x - item.x, p.y - item.y);
        if (d <= item.radius && d < minDist) { minDist = d; nearest = item; }
    }
    TOWN_STATE.activeTarget = nearest;
    if (MobileControls.enabled) MobileControls.setTownTarget(nearest);
}

function drawTownScene() {
    const { ctx, canvas, viewWidth: viewW, viewHeight: viewH } = TOWN_STATE;
    const W = TOWN_RAIDIA_MAP.width, H = TOWN_RAIDIA_MAP.height;
    const z = TOWN_STATE.zoom || 1;
    const isNight = getRaidiaNightMode();
    ctx.setTransform(canvas.width / viewW, 0, 0, canvas.height / viewH, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, viewW, viewH);
    if (!TOWN_STATE.bgLoaded) {
        ctx.save();
        ctx.fillStyle = '#0b1120';
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '16px sans-serif';
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(TOWN_STATE.bgLoadFailed ? '雷蒂亞地圖載入失敗' : '雷蒂亞地圖載入中…', viewW / 2, viewH / 2);
        ctx.restore();
        return;
    }
    ctx.save();
    ctx.scale(z, z);
    ctx.translate(-TOWN_STATE.camX, -TOWN_STATE.camY);

    ctx.drawImage(TOWN_STATE.bgImg, 0, 0, W, H);

    const list = TOWN_RAIDIA_MAP.interactables.map(d => ({ kind: 'item', y: d.y + (d.sortOffsetY || 0), data: d }));
    list.push({ kind: 'player', y: TOWN_STATE.player.y, data: TOWN_STATE.player });
    list.sort((a, b) => a.y - b.y);

    for (const ent of list) {
        if (ent.kind === 'player') {
            const p = ent.data, bob = Math.abs(Math.sin(p.walkTime)) * 4;
            const charId = saveData?.charId || 'lucien';
            const cObj = (typeof CHARACTERS !== 'undefined') ? CHARACTERS[charId] : null;
            const charColor = (cObj && cObj.color) ? cObj.color : '#3b82f6';
            const isMoving = p.walkTime > 0;

            if (typeof SpriteAnimManager !== 'undefined') {
                p.dirInfo = SpriteAnimManager.resolveDir8(isMoving ? p.vx : 0, isMoving ? p.vy : 0, p.dirInfo?.dir8 || 'down');
            }
            const drewSprite = (typeof SpriteAnimManager !== 'undefined') &&
                SpriteAnimManager.drawCharacter(ctx, charId, p.x, p.y, {
                    isMoving, dirInfo: p.dirInfo, animationState: p.spriteAnimation, scale: 0.92, townPose: true
                });

            if (!drewSprite) {
                ctx.fillStyle = charColor; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(p.x - 15, p.y - 44 - bob, 30, 44, 8); ctx.fill(); ctx.stroke();
            }
            const nameOffsetY = drewSprite ? 82 : (54 + bob);
            ctx.save();
            ctx.textAlign = 'center'; ctx.font = 'bold 14px sans-serif'; ctx.fillStyle = charColor;
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
            const pName = saveData?.charName || (cObj && cObj.name) || '冒險者';
            ctx.strokeText(pName, p.x, p.y - nameOffsetY);
            ctx.fillText(pName, p.x, p.y - nameOffsetY);
            ctx.restore();
        } else {
            const it = ent.data, hi = TOWN_STATE.activeTarget?.id === it.id;
            const sprite = getTownSpriteBounds(it);
            if (sprite || MobileControls.enabled) {
                drawTownMapMarker(ctx, it, hi, sprite);
                continue;
            }
            ctx.beginPath(); ctx.arc(it.x, it.y, it.radius, 0, Math.PI * 2);
            ctx.fillStyle = hi ? 'rgba(250,204,21,0.22)' : 'rgba(255,255,255,0.06)'; ctx.fill();
            ctx.strokeStyle = hi ? '#facc15' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = hi ? 2.5 : 1; ctx.stroke();

            ctx.fillStyle = it.color; ctx.beginPath(); ctx.roundRect(it.x - 16, it.y - 44, 32, 46, 8); ctx.fill();

            ctx.textAlign = 'center'; ctx.font = 'bold 13px sans-serif'; ctx.fillStyle = '#fef08a';
            ctx.fillText(it.subtitle, it.x, it.y - 68);
            ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(it.name, it.x, it.y - 52);
            if (hi) {
                ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(it.x - 52, it.y - 102, 104, 22, 6); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#facc15'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('[F] 互動開啟', it.x, it.y - 87);
            }
        }
    }

    // 5. 【星夜光影與暖色精靈光暈】讀取 TOWN_RAIDIA_MAP.lanternCoords 渲染 1600×1200 精靈燈籠暖光
    if (isNight) {
        ctx.save();
        ctx.fillStyle = 'rgba(8, 15, 38, 0.48)';
        ctx.fillRect(0, 0, W, H);

        ctx.globalCompositeOperation = 'lighter';
        const lanterns = Array.isArray(TOWN_RAIDIA_MAP.lanternCoords) ? TOWN_RAIDIA_MAP.lanternCoords : [];
        const lights = [
            { x: TOWN_STATE.player.x, y: TOWN_STATE.player.y - 20, r: 145, c: 'rgba(253, 224, 71, 0.22)' },
            ...lanterns.flatMap(lt => [
                { x: lt.x, y: lt.y, r: lt.radius || 130, c: 'rgba(251, 191, 36, 0.36)' },
                { x: lt.x, y: lt.y, r: Math.round((lt.radius || 130) * 0.38), c: 'rgba(254, 249, 195, 0.50)' }
            ]),
            ...TOWN_RAIDIA_MAP.interactables.map(it => ({
                x: it.x, y: it.y - 20,
                r: it.type === 'portal' ? 165 : 120,
                c: it.type === 'portal' ? 'rgba(56, 189, 248, 0.26)' : 'rgba(253, 224, 71, 0.16)'
            }))
        ];
        for (const lt of lights) {
            const grad = ctx.createRadialGradient(lt.x, lt.y, 8, lt.x, lt.y, lt.r);
            grad.addColorStop(0, lt.c);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.arc(lt.x, lt.y, lt.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }
    ctx.restore();
}

function drawTownMapMarker(ctx, item, nearby, sprite) {
    const { x, y } = item;
    ctx.save();
    ctx.strokeStyle = nearby ? '#ffe29c' : '#a99063';
    ctx.lineWidth = nearby ? 2 : 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (sprite) {
        ctx.drawImage(sprite.image, sprite.x, sprite.y, sprite.width, sprite.height);
        if (!MobileControls.enabled) {
            ctx.font = 'bold 12px sans-serif';
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#20271e';
            ctx.strokeText(item.subtitle, x, sprite.y - 34);
            ctx.fillStyle = '#fef08a';
            ctx.fillText(item.subtitle, x, sprite.y - 34);
            ctx.strokeStyle = nearby ? '#ffe29c' : '#a99063';
            ctx.lineWidth = nearby ? 2 : 1;
        }
    } else {
        ctx.beginPath();
        ctx.ellipse(x, y, 22, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = nearby ? '#efc6787a' : '#20271eb0';
        ctx.fill();
        ctx.stroke();
        ctx.font = '23px sans-serif';
        ctx.fillStyle = item.color;
        ctx.fillText(item.subtitle.split(' ')[0], x, y - 21);
    }
    const name = sprite && nearby && !MobileControls.enabled ? `[F] ${item.name}` : item.name;
    const labelY = sprite ? sprite.y - 14 : y - 43;
    ctx.font = 'bold 13px sans-serif';
    const width = ctx.measureText(name).width + 16;
    ctx.beginPath();
    ctx.roundRect(x - width / 2, labelY - 11, width, 21, 6);
    ctx.fillStyle = nearby ? '#554029' : '#26352dea';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff4d6';
    ctx.fillText(name, x, labelY);
    ctx.restore();
}

function getTownPlayerId() {
    if (saveData.accountId) return String(saveData.accountId);
    if (!TOWN_STATE.localPlayerId) {
        const key = 'tws_local_player_id';
        const digits = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase();
        TOWN_STATE.localPlayerId = `TW-${digits}`;
        try {
            const stored = localStorage.getItem(key);
            if (stored) TOWN_STATE.localPlayerId = stored;
            else localStorage.setItem(key, TOWN_STATE.localPlayerId);
        } catch (e) { /* 本次遊戲仍可顯示本機 ID */ }
    }
    return TOWN_STATE.localPlayerId;
}

function toggleTownToolbar() {
    const fold = document.getElementById('town-fold');
    const actions = document.getElementById('town-actions');
    if (!fold || !actions) return;
    TOWN_STATE.toolbarCollapsed = !TOWN_STATE.toolbarCollapsed;
    const collapsed = TOWN_STATE.toolbarCollapsed;
    if (collapsed && actions.contains(document.activeElement)) fold.focus();
    fold.setAttribute('aria-expanded', String(!collapsed));
    fold.setAttribute('aria-label', collapsed ? '展開城鎮功能' : '收起城鎮功能');
    actions.inert = collapsed;
}

function openTownSettings() {
    const stats = DEV_ONLY ? getDevPlayCounts() : null;
    openNpcModalShell('設定', '', '#c7aee9', `
        <div class="town-settings-actions">
            <button type="button" class="music-toggle" data-music-toggle onclick="AudioManager.toggle()">背景音樂</button>
            <button type="button" onclick="toggleTownDayNight();openTownSettings()">城鎮時段 · ${getRaidiaNightMode() ? '星夜' : '白晝'}</button>
            <button type="button" onclick="closeNpcModalShell();logoutToCharacterSelect()">登出</button>
        </div>
        ${stats ? `<div class="town-settings-dev">
            <button type="button" onclick="closeNpcModalShell();enterSandboxArena()">木樁修鍊場</button>
            <small>本機試玩 ${stats.sessions} 人次・出征 ${stats.runs} 場・通關 ${stats.clears} 場</small>
        </div>` : ''}`);
    AudioManager.syncToggleButtons(document.getElementById('npc-modal-box'));
}

function updateTownHeaderInfo() {
    const el = document.getElementById('town-header-status');
    if (!el || typeof saveData === 'undefined') return;
    const cName = saveData.charName || (typeof CHARACTERS !== 'undefined' && CHARACTERS[saveData.charId]?.name) || '冒險者';
    const collapsed = TOWN_STATE.toolbarCollapsed;
    el.innerHTML = `<div class="town-profile">
            <img alt="" width="36" height="40">
            <div><strong></strong><span></span></div>
        </div>
        <nav class="town-rail" aria-label="城鎮功能">
            <button type="button" id="town-fold" class="town-fold" aria-controls="town-actions"
                aria-expanded="${!collapsed}" aria-label="${collapsed ? '展開城鎮功能' : '收起城鎮功能'}" onclick="toggleTownToolbar()">
                <i aria-hidden="true"></i>
            </button>
            <div id="town-actions" ${collapsed ? 'inert' : ''}>
                <button type="button" onclick="openTownStatsModal()"><span>角色</span></button>
                <button type="button" onclick="openTownBagModal()"><span>背包</span></button>
                <button type="button" onclick="openTownCardPoolModal()"><span>技能</span></button>
                <button type="button" onclick="openTownMetaUpgradeModal()"><span>強化</span></button>
                <button type="button" onclick="openTownPartyModal(true)"><span>社交</span></button>
                <button type="button" onclick="openTownMailbox()"><span>信箱</span></button>
                <button type="button" onclick="openTownSettings()"><span>設定</span></button>
            </div>
        </nav>`;
    const profile = el.querySelector('.town-profile');
    const portrait = profile.querySelector('img');
    const character = CHARACTERS[saveData.charId] || CHARACTERS.lucien;
    portrait.addEventListener('error', () => { portrait.hidden = true; }, { once: true });
    portrait.src = `assets/characters/portraits/${character.id}.png`;
    profile.querySelector('strong').textContent = getTownPlayerId();
    profile.querySelector('span').textContent = cName;
}

// 臨時功能：預覽當前角色與武器配置在局內可抽到的完整主動／被動卡池
function openTownCardPoolModal() {
    const actPool = typeof getActiveSkillPool === 'function' ? getActiveSkillPool() : {};
    const pasPool = typeof getActivePassivePool === 'function' ? getActivePassivePool() : {};
    const w = saveData?.equip?.weapon;
    const wTypeNames = { longsword: '長劍', blade: '彎刀', rapier: '細劍', tachi: '太刀', greatsword: '巨劍', spear: '槍', polearm: '棍', dagger: '短劍', dual_blade: '雙斧', axe: '戰斧', whip: '鞭', flail: '鏈錘', wand: '魔杖', staff: '權杖', mace: '釘錘' };
    const rawType = w ? (w.subType || w.type) : '';
    const typeLabel = wTypeNames[rawType] || rawType || '未知';
    const wName = w ? `${w.name} (${typeLabel}${w.wandElem ? '・' + w.wandElem : ''})` : '徒手';

    const evolutionRoutes = getSkillEvolutionRoutes(actPool, pasPool);
    const actEntries = Object.entries(actPool).filter(([, sk]) => !sk.isSuperWeapon);
    const pasEntries = Object.entries(pasPool);

    const actHtml = actEntries.map(([id, sk]) => {
        const evolution = evolutionRoutes[id];
        const badge = evolution ? '<span style="color:#38bdf8;font-size:11px;">[可昇華]</span>' : '';
        return `<div style="padding:6px 8px;background:#0f172a;border-radius:6px;margin-bottom:5px;border-left:3px solid #38bdf8;">
            <div style="font-size:13px;font-weight:bold;color:#f8fafc;">${sk.icon || '✨'} ${sk.name} ${badge}</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${sk.desc || ''}</div>
            ${evolution ? `<div style="font-size:11px;color:#facc15;margin-top:3px;">[昇華] ${evolution.name}</div>` : ''}
        </div>`;
    }).join('') || '<div style="color:#64748b;font-size:12px;">無可用主動技能</div>';

    const pasHtml = pasEntries.map(([id, p]) => {
        const isUnique = Array.isArray(p.reqChar) && p.reqChar.length > 0;
        const evolves = actEntries.filter(([skillId, skill]) => evolutionRoutes[skillId] && skill.reqPassive === id).map(([, skill]) => skill.name);
        return `<div style="padding:6px 8px;background:#0f172a;border-radius:6px;margin-bottom:5px;border-left:3px solid ${isUnique ? '#c084fc' : '#4ade80'};">
            <div style="font-size:13px;font-weight:bold;color:${isUnique ? '#e9d5ff' : '#f8fafc'};">${p.name} ${isUnique ? '<span style="color:#c084fc;font-size:11px;">[專屬]</span>' : ''}</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${p.desc || ''}</div>
            ${evolves.length ? `<div style="font-size:11px;color:#facc15;margin-top:3px;">昇華前置｜${evolves.join('、')}</div>` : ''}
        </div>`;
    }).join('') || '<div style="color:#64748b;font-size:12px;">無可用被動卡片</div>';

    openNpcModalShell('技能・當前卡池', `角色：${escapeTownText(saveData.charName || '冒險者')} ｜ 武器：${escapeTownText(wName)}`, '#c084fc', `
        <div class="town-skill-pools">
            <section class="town-window-panel">
                <h3>主動技能 (${actEntries.length} 張)</h3>
                <div class="town-skill-list" tabindex="0" aria-label="主動技能">${actHtml}</div>
            </section>
            <section class="town-window-panel">
                <h3>被動技能 (${pasEntries.length} 張)</h3>
                <div class="town-skill-list" tabindex="0" aria-label="被動技能">${pasHtml}</div>
            </section>
        </div>`, 'skills');
}

        let TOWN_ACTIVE_SHORTCUT = null;

        function toggleTownShortcutModal(mode) {
            if (isAnyTownModalOpen() && TOWN_ACTIVE_SHORTCUT === mode) {
                TOWN_ACTIVE_SHORTCUT = null;
                if (typeof closeNpcModalShell === 'function') closeNpcModalShell();
                return;
            }
            TOWN_ACTIVE_SHORTCUT = mode;
            if (mode === 'bag') openTownBagModal();
            else if (mode === 'stats') openTownStatsModal();
            else if (mode === 'party') openTownPartyModal();
        }
        
const TOWN_BAG_FILTERS = {
    weapon: { icon: 'sword', label: '只顯示武器' },
    armor: { icon: 'armor', label: '只顯示防具' },
    rarity: { icon: 'rarity', label: '按稀有度由高到低排序' },
    newest: { icon: 'clock', label: '按獲取時間由新到舊排序' }
};
const TOWN_BAG_ARMOR_SLOTS = new Set(['head', 'armor', 'gloves', 'shoes']);
const TOWN_BAG_SLOT_ICONS = {
    weapon: 'sword', head: 'hat', armor: 'armor', gloves: 'glove', sub: 'shield',
    shoes: 'boot', back: 'wing', relic: 'ring', cape: 'cape'
};
const TOWN_BAG_WEAPON_ICONS = { spear: 'spear', polearm: 'spear', wand: 'wand', staff: 'wand', mace: 'wand' };
const TOWN_BAG_RARITY = { gold: 5, purple: 4, blue: 3, green: 2, white: 1 };
const TOWN_BAG_SHORT_PRICE = new Intl.NumberFormat('zh-TW', { notation: 'compact', maximumSignificantDigits: 3 });
const TOWN_BAG_FULL_PRICE = new Intl.NumberFormat('zh-TW');
const TOWN_BAG_VIEW = { filter: '', sort: '', selected: null, charId: null };

function escapeTownText(value) {
    return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function getTownEquipmentIcon(item, slot) {
    const template = item?.identified ? EQUIP_TEMPLATES.find(entry => entry.tplId === item.tplId) : null;
    const art = template?.iconImage;
    const type = item?.identified ? (item.subType || item.type || template?.subType) : '';
    const symbol = item?.identified && slot === 'armor' && item.equipTag === 'heavy'
        ? 'mail' : TOWN_BAG_WEAPON_ICONS[type] || TOWN_BAG_SLOT_ICONS[slot] || 'ring';
    const fallback = `assets/ui/town-equipment/${symbol}.png`;
    const src = typeof art === 'string' && /^assets\/(?:[\w-]+\/)*[\w-]+\.(?:png|webp)$/i.test(art) ? art : fallback;
    return `<img src="${src}" data-fallback="${fallback}" alt="" draggable="false">`;
}

function renderPaperDoll() {
    const canvas = document.getElementById('paperDollCanvas');
    const charId = saveData.charId;
    const pose = SpriteAnimManager.getShowcasePose(charId);
    const atlas = SpriteAnimManager.ensureLoaded(charId);
    if (!canvas || !pose || !atlas) return;
    const ctx = canvas.getContext('2d');
    const { dirInfo, previewPose, frames } = pose;
    const scale = Math.min(canvas.width * .58 / Math.max(...frames.map(f => f.w)),
        canvas.height * .74 / Math.max(...frames.map(f => f.h)));
    const bottom = Math.max(...frames.map(f => f.ay + f.h)) * scale;
    const floorY = canvas.height * .88;
    const center = canvas.width / 2;
    const animationState = {};
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = now => {
        if (!canvas.isConnected || !isAnyTownModalOpen()) return;
        if (atlas.loading) {
            requestAnimationFrame(draw);
            return;
        }
        if (!atlas.loaded) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.beginPath();
        ctx.ellipse(center, floorY - 2, canvas.width * .26, 10, 0, 0, 2 * Math.PI);
        ctx.strokeStyle = '#b89bd877';
        ctx.fillStyle = '#73518a32';
        ctx.fill();
        ctx.stroke();
        SpriteAnimManager.drawCharacter(ctx, charId, center, floorY - bottom, {
            dirInfo, previewPose, footSink: 0, scale, animationState, timeSec: reducedMotion ? 0 : now / 1000
        });
        if (!reducedMotion && frames.length > 1) requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
}

function openTownBagModal(resetScroll = false) {
    const view = TOWN_BAG_VIEW;
    if (view.charId !== saveData.charId) {
        view.charId = saveData.charId;
        view.selected = null;
        resetScroll = true;
    }
    const oldList = document.querySelector('.town-bag-list');
    const scrollTop = resetScroll ? 0 : oldList?.scrollTop || 0;
    repairBrokenIdentifiedItems();
    const bag = (saveData.bag || []).filter(Boolean);
    const entries = bag.filter(item => view.filter === 'weapon' ? item.slot === 'weapon'
        : view.filter === 'armor' ? TOWN_BAG_ARMOR_SLOTS.has(item.slot) : true).map(item => {
        const wear = canEquipItem(item);
        const priority = wear.ok ? 0 : !item.identified ? 2 : wear.reason?.includes('需要角色等級') ? 1 : 3;
        return { item, wear, priority };
    });
    entries.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        const rankDiff = (TOWN_BAG_RARITY[b.item.rarity] || 0) - (TOWN_BAG_RARITY[a.item.rarity] || 0);
        const levelDiff = (b.item.reqLv || 0) - (a.item.reqLv || 0);
        if (view.sort === 'newest') {
            const timeDiff = (b.item.acquiredAt || 0) - (a.item.acquiredAt || 0);
            return timeDiff || (Number(b.item.uid) - Number(a.item.uid)) || levelDiff || rankDiff;
        }
        return view.sort === 'rarity' ? rankDiff || levelDiff : levelDiff || rankDiff;
    });
    let selected = entries.find(entry => entry.item.uid === view.selected) || entries[0];
    const eq = saveData.equip || {};
    const slotRows = Object.entries(TOWN_BAG_SLOT_ICONS).map(([slot]) => {
        const item = eq[slot];
        const name = item?.name || '未裝備';
        return `<div class="town-slot-row" data-equip-slot="${slot}">
          <span class="town-equip-icon">${getTownEquipmentIcon(item, slot)}</span>
          <span class="town-equip-slot">${SLOT_NAMES[slot]}</span>
          <strong title="${escapeTownText(name)}">${escapeTownText(name)}</strong>
          ${item ? '<button class="town-small-button" type="button" data-unequip>卸下</button>' : ''}
        </div>`;
    }).join('');
    const filterButtons = Object.entries(TOWN_BAG_FILTERS).map(([id, {icon, label}]) =>
        `<button class="town-bag-filter" type="button" data-bag-filter="${id}" aria-label="${label}" aria-pressed="${view.filter === id || view.sort === id}">
            <img src="assets/ui/town-equipment/${icon}.png" alt=""><span class="town-filter-tip" aria-hidden="true">${label}</span>
        </button>`).join('');
        const itemRows = entries.map(({ item, wear }, index) => {
            const color = (RARITIES[item.rarity] || RARITIES.white).color;
            const srcSuffix = item.sourceStageName ? `・${item.sourceStageName}` : '';
            const title = item.identified ? (item.name || '未知裝備') : `未鑑定${srcSuffix}・${SLOT_NAMES[item.slot] || '裝備'}`;
            const status = wear.ok ? '可穿戴' : !item.identified ? '需鑑定'
                : wear.reason?.includes('需要角色等級') ? `LV.${item.reqLv}可穿` : '不可穿戴';
            const sellPrice = getEquipSellPrice(item);
            const fullPrice = TOWN_BAG_FULL_PRICE.format(sellPrice);
            const buttonPrice = sellPrice >= 10000 ? TOWN_BAG_SHORT_PRICE.format(sellPrice) : String(sellPrice);
            const isLocked = !!item.locked;
            return `<div class="town-bag-row" data-bag-row="${index}">
                <button class="town-bag-item" type="button" aria-pressed="false" title="${escapeTownText(wear.reason || '')}">
                  ${getTownEquipmentIcon(item, item.slot)}
                  <strong style="color:${color}">${escapeTownText(title)}${item.tradable === false ? ' [綁]' : ''}</strong>
                  <small>${status}</small>
                </button>
                <button class="town-small-button town-bag-lock" type="button" data-bag-lock aria-pressed="${isLocked}"
                    aria-label="鎖定 ${escapeTownText(title)}" title="${isLocked ? '點擊解鎖' : '上鎖以防誤賣'}">${isLocked ? '已鎖' : '上鎖'}</button>
                <button class="town-small-button town-bag-sell" type="button" ${isLocked ? 'disabled title="請先解鎖"' : `title="出售可獲得 ${fullPrice} Seed"`}
                    aria-label="${isLocked ? '已鎖定，無法出售' : `出售 ${escapeTownText(title)}，可獲得 ${fullPrice} Seed`}">${isLocked ? '不可賣' : `賣 ${buttonPrice}`}</button>
            </div>`;
        }).join('');
    
    openNpcModalShell('背包', '', '#d7c4eb', `
        <div class="town-bag-layout">
          <section class="town-window-panel">
            <h3>穿戴裝備</h3>
            <div class="town-equipment-layout">
              <div class="town-slot-rows">${slotRows}</div>
              <div class="town-paper-doll"><canvas id="paperDollCanvas" width="180" height="170" aria-label="角色紙娃娃"></canvas></div>
            </div>
          </section>
          <section class="town-window-panel town-inventory-panel">
            <div class="town-inventory-head"><h3>背包 <small>${entries.length}${entries.length !== bag.length ? ' / ' + bag.length : ''} 件</small></h3>
              <div class="town-bag-filters" aria-label="背包分類與排序">${filterButtons}</div></div>
            <div class="town-bag-list" tabindex="0" aria-label="背包道具列表">${itemRows || '<p>此分類沒有裝備</p>'}</div>
            <div class="town-bag-footer">
              <span class="town-bag-selected" aria-live="polite"></span>
              <small class="town-bag-full-price" aria-live="polite"></small>
              ${saveData.legacyBag?.length ? `<button class="town-small-button" type="button" onclick="openLegacyBagRecoveryModal()">舊背包（${saveData.legacyBag.length}）</button>` : ''}
              <button class="town-small-button town-primary-button" type="button" data-bag-equip>穿戴</button>
            </div>
          </section>
        </div>`, 'bag');
    const box = document.getElementById('npc-modal-box');
    const list = box.querySelector('.town-bag-list');
    const equipButton = box.querySelector('[data-bag-equip]');
    const updateSelection = () => {
        view.selected = selected?.item.uid;
        for (const row of list.querySelectorAll('[data-bag-row]')) {
            const pressed = entries[Number(row.dataset.bagRow)] === selected;
            row.querySelector('.town-bag-item').setAttribute('aria-pressed', String(pressed));
        }
        box.querySelector('.town-bag-selected').textContent = selected
            ? `${selected.item.name || '未鑑定裝備'} · ${SLOT_NAMES[selected.item.slot] || '裝備'}`
            : '';
        const price = selected ? getEquipSellPrice(selected.item) : 0;
        box.querySelector('.town-bag-full-price').textContent = price >= 10000
            ? `售價 ${TOWN_BAG_FULL_PRICE.format(price)} Seed`
            : '';
        equipButton.disabled = !selected?.wear.ok;
    };
    const equipSelected = () => {
        if (!selected?.wear.ok) return;
        hideLobbyTooltip();
        equipFromBag(selected.item.uid);
        openTownBagModal();
    };
    const bindTooltip = (element, source, key) => {
        element.addEventListener('pointerenter', event => {
            if (event.pointerType === 'mouse') showLobbyEquipTooltip(event, source, key);
        });
        element.addEventListener('pointermove', event => {
            if (event.pointerType === 'mouse' && document.getElementById('lobbyTooltip')?.style.display === 'block') moveLobbyTooltip(event);
        });
        element.addEventListener('pointerleave', hideLobbyTooltip);
    };
    for (const image of box.querySelectorAll('img[data-fallback]')) {
        image.addEventListener('error', () => { if (!image.src.endsWith(image.dataset.fallback)) image.src = image.dataset.fallback; }, { once: true });
    }
    for (const line of box.querySelectorAll('[data-equip-slot]')) {
        const slot = line.dataset.equipSlot;
        if (!eq[slot]) continue;
        bindTooltip(line, 'equip', slot);
        line.querySelector('[data-unequip]').onclick = () => {
            hideLobbyTooltip();
            unequipSlot(slot);
            openTownBagModal();
        };
    }
    let touchClick = null;
    for (const row of list.querySelectorAll('[data-bag-row]')) {
        const entry = entries[Number(row.dataset.bagRow)];
        const itemButton = row.querySelector('.town-bag-item');
        if (entry.item.identified) bindTooltip(row, 'bag', entry.item.uid);
        itemButton.onclick = event => {
            const now = performance.now();
            const touch = event.pointerType === 'touch';
            const repeated = touch && touchClick?.entry === entry && now - touchClick.at <= 420;
            touchClick = touch && !repeated ? { entry, at: now } : null;
            selected = entry;
            updateSelection();
            if (repeated) equipSelected();
        };
        itemButton.ondblclick = () => {
            if (!itemButton.isConnected) return;
            selected = entry;
            equipSelected();
        };
        row.querySelector('[data-bag-lock]').onclick = () => toggleBagItemLockByUid(entry.item.uid);
        row.querySelector('.town-bag-sell').onclick = () => sellBagItemByUid(entry.item.uid);
    }
    for (const button of box.querySelectorAll('[data-bag-filter]')) {
        button.onclick = () => {
            const id = button.dataset.bagFilter;
            const field = id === 'weapon' || id === 'armor' ? 'filter' : 'sort';
            view[field] = view[field] === id ? '' : id;
            openTownBagModal(true);
        };
    }
    equipButton.onclick = equipSelected;
    list.scrollTop = scrollTop;
    updateSelection();
    renderPaperDoll();
}

function openLegacyBagRecoveryModal() {
    const items = saveData.legacyBag || [];
    const rows = items.map((item, index) => {
        if (!item) return '';
        const slot = SLOT_NAMES[item.slot] || '裝備';
        const rarity = RARITIES[item.rarity];
        const title = item.identified === false ? `[未鑑定] ${rarity?.name || ''}${slot}` : (item.name || slot);
        const safeTitle = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
        return `<div class="bag-item">
            <span style="color:${rarity?.color || '#f8fafc'};">${safeTitle}${Number(item.reqLv) > 0 ? '（LV.' + Number(item.reqLv) + '）' : ''}</span>
            <button type="button" class="stat-btn" style="width:auto;padding:0 8px;" data-item-uid="${encodeURIComponent(String(item.uid))}"
                onclick="if(claimLegacyBagItem(${index}, decodeURIComponent(this.dataset.itemUid))) openLegacyBagRecoveryModal()">領取</button>
        </div>`;
    }).join('');
    openNpcModalShell('舊背包領取區', `目前領取角色為 ${saveData.charName}`, '#38bdf8', `
        <p style="font-size:13px;color:#cbd5e1;margin-bottom:10px;">道具會移入目前角色的背包。切換角色後，可以分配剩餘的道具。</p>
        <div style="max-height:360px;overflow-y:auto;">${rows || '<p>所有舊背包道具已領取。</p>'}</div>
        <button type="button" class="stat-btn" style="width:auto;padding:0 8px;margin-top:10px;" onclick="openTownBagModal()">返回背包</button>`);
}

function toggleBagItemLockByUid(uid) {
    if (!Array.isArray(saveData.bag)) return;
    const target = saveData.bag.find(it => it && it.uid === uid);
    if (!target) return;
    target.locked = !target.locked;
    if (typeof writeSave === 'function') writeSave();
    openTownBagModal();
}

function sellBagItemByUid(uid) {
    if (!Array.isArray(saveData.bag)) return;
    const idx = saveData.bag.findIndex(it => it && it.uid === uid);
    if (idx === -1) return;
    const target = saveData.bag[idx];
    if (target.locked) { alert('此裝備已鎖定 🔒，請先解鎖後再出售！'); return; }
    if (target.rarity === 'gold' && target.identified !== false) {
        if (!confirm(`確定要出售金色傳說裝備【${target.name}】嗎？`)) return;
    }
    const gain = typeof getEquipSellPrice === 'function' ? getEquipSellPrice(target) : 100;
    saveData.bag.splice(idx, 1);
    saveData.seed = (saveData.seed || 0) + gain;
    if (typeof hideLobbyTooltip === 'function') hideLobbyTooltip();
    if (typeof writeSave === 'function') writeSave();
    if (typeof updateTownHeaderInfo === 'function') updateTownHeaderInfo();
    openTownBagModal();
}

let TOWN_META_SELECTED_ID = 'atk';

function openTownMetaUpgradeModal() {
    const cfg = typeof TOWN_ECONOMY_CONFIG !== 'undefined' ? TOWN_ECONOMY_CONFIG : {};
    const list = Array.isArray(cfg.metaUpgrades) ? cfg.metaUpgrades : [];
    const costs = Array.isArray(cfg.metaUpgradeCosts) ? cfg.metaUpgradeCosts : new Array(500, 1200, 2500, 5000, 10000, 20000, 35000, 55000, 80000, 120000);
    const meta = (saveData.metaUpgrades ||= { atk: 0, hp: 0, def: 0, cdr: 0, crit: 0, move: 0, exp: 0, greed: 0 });
    const seed = saveData.seed || 0;
    const totalLv = list.reduce((s, u) => s + (meta[u.id] || 0), 0);
    const maxTotalLv = list.reduce((s, u) => s + (u.maxLv || 10), 0);
    const sel = list.find(u => u.id === TOWN_META_SELECTED_ID) || list;
    const selLv = sel ? (meta[sel.id] || 0) : 0;
    const selMax = sel ? (sel.maxLv || 10) : 10;
    const nextCost = (sel && selLv < selMax) ? (costs[selLv] || 120000) : 0;

    const gridHtml = list.map(u => {
        const lv = meta[u.id] || 0;
        const max = u.maxLv || 10;
        const active = sel && sel.id === u.id;
        const pips = Array.from({ length: max }, (_, i) =>
            `<span style="display:inline-block;width:6px;height:6px;border-radius:1px;background:${i < lv ? '#facc15' : 'rgba(148,163,184,0.25)'};"></span>`
        ).join('');
        return `<button type="button" onclick="TOWN_META_SELECTED_ID='${u.id}';openTownMetaUpgradeModal()"
            style="aspect-ratio:1/1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px;border-radius:10px;cursor:pointer;
            background:${active ? 'rgba(126,34,206,0.32)' : 'rgba(15,23,42,0.72)'};
            border:2px solid ${active ? '#facc15' : (lv > 0 ? '#a855f7' : 'rgba(148,163,184,0.28)')};color:#f8fafc;">
            <span style="font-size:28px;line-height:1;">${u.icon}</span>
            <strong style="font-size:13px;">${u.name}</strong>
            <div style="display:flex;gap:2px;flex-wrap:wrap;justify-content:center;max-width:84px;">${pips}</div>
            <small style="font-size:11px;color:${lv >= max ? '#fde047' : '#cbd5e1'};">${lv >= max ? 'MAX' : `LV.${lv}/${max}`}</small>
        </button>`;
    }).join('');

    openNpcModalShell('強化', '', '#d7c4eb', `
        <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="town-window-panel" style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;">
                <div style="display:flex;gap:18px;align-items:center;font-size:13px;">
                    <span>持有 Seed：<strong style="color:#fde047;font-size:15px;">${seed.toLocaleString()}</strong></span>
                    <span>已啟動強化：<strong style="color:#c084fc;">${totalLv} / ${maxTotalLv} 級</strong>（全角色永久共用）</span>
                </div>
                <button type="button" class="town-small-button" onclick="resetTownMetaUpgrades()">重置強化（全額退費）</button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">
                ${gridHtml}
            </div>
            ${sel ? `<div class="town-window-panel" style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;gap:12px;">
                <div>
                    <div style="font-size:15px;font-weight:bold;color:#fde047;">${sel.icon} ${sel.name}（LV.${selLv} / ${selMax}）</div>
                    <div style="font-size:12px;color:#cbd5e1;margin-top:3px;">效果：${sel.perLvText} ｜ 當前累計：<strong style="color:#4ade80;">+${Number((sel.perVal * selLv).toFixed(1))}${sel.unit}</strong></div>
                </div>
                <button type="button" class="town-small-button town-primary-button" style="padding:8px 16px;font-size:13px;white-space:nowrap;"
                    onclick="buyTownMetaUpgrade('${sel.id}')" ${selLv >= selMax || seed < nextCost ? 'disabled' : ''}>
                    ${selLv >= selMax ? '已達滿級 MAX' : `升級 (${nextCost.toLocaleString()} Seed)`}
                </button>
            </div>` : ''}
        </div>`, 'profile');
}

function buyTownMetaUpgrade(id) {
    const cfg = typeof TOWN_ECONOMY_CONFIG !== 'undefined' ? TOWN_ECONOMY_CONFIG : {};
    const u = (cfg.metaUpgrades || []).find(item => item.id === id);
    const costs = cfg.metaUpgradeCosts || new Array(500, 1200, 2500, 5000, 10000, 20000, 35000, 55000, 80000, 120000);
    if (!u) return;
    const meta = (saveData.metaUpgrades ||= {});
    const lv = meta[id] || 0;
    if (lv >= (u.maxLv || 10)) return;
    const cost = costs[lv] || 120000;
    if ((saveData.seed || 0) < cost) return alert('Seed 不足！');
    saveData.seed -= cost;
    meta[id] = lv + 1;
    if (typeof writeSave === 'function') writeSave();
    if (typeof updateTownHeaderInfo === 'function') updateTownHeaderInfo();
    openTownMetaUpgradeModal();
}

function resetTownMetaUpgrades() {
    const cfg = typeof TOWN_ECONOMY_CONFIG !== 'undefined' ? TOWN_ECONOMY_CONFIG : {};
    const costs = cfg.metaUpgradeCosts || new Array(500, 1200, 2500, 5000, 10000, 20000, 35000, 55000, 80000, 120000);
    const meta = saveData.metaUpgrades || {};
    let refund = 0;
    for (const u of (cfg.metaUpgrades || [])) {
        const lv = meta[u.id] || 0;
        for (let i = 0; i < lv; i++) refund += (costs[i] || 120000);
        meta[u.id] = 0;
    }
    if (refund <= 0) return;
    saveData.seed = (saveData.seed || 0) + refund;
    if (typeof writeSave === 'function') writeSave();
    if (typeof updateTownHeaderInfo === 'function') updateTownHeaderInfo();
    openTownMetaUpgradeModal();
}

// [C] 角色素質與配點視窗（右側同步顯示完整即時戰鬥面板總覽）
function openTownStatsModal() {
    const labels = { S: 'STAB', H: 'HACK', I: 'INT', DEF: 'DEF', MR: 'MR', DEX: 'DEX', AGI: 'AGI' };
    const freePts = getWorkingFreePts() || 0;
    const alloc = getWorkingAlloc() || {};
    const d = getDerivedCombatStats();
    const rows = Object.entries(labels).map(([key, name]) => {
        const total = d.st?.[key] ?? getNakedStat(key);
        const cost = getStatCost(key);
        return `<div class="town-stat-row" data-stat-key="${key}">
            <span class="town-stat-value" onmouseenter="showLobbyStatTooltip(event,'${key}')" onmousemove="moveLobbyTooltip(event)" onmouseleave="hideLobbyTooltip()">
                <b>${name}</b> <strong>${total}</strong> <small>(${cost}pt)</small></span>
            <div class="town-stat-steps">
                <button type="button" aria-label="減少 ${name}" onclick="subStat('${key}');openTownStatsModal();" ${(alloc[key] || 0) <= 0 ? 'disabled' : ''}>−</button>
                <button type="button" aria-label="增加 ${name}" onclick="addStat('${key}');openTownStatsModal();" ${freePts < cost ? 'disabled' : ''}>+</button>
                <button type="button" aria-label="${name} 使用剩餘點數" onclick="maxOutStat('${key}');openTownStatsModal();" ${freePts < cost ? 'disabled' : ''}>MAX</button>
            </div>
        </div>`;
    }).join('');
    const bar = pendingAlloc ? `
        <button type="button" class="town-small-button" onclick="cancelStats();openTownStatsModal()">取消</button>
        <button type="button" class="town-small-button town-primary-button" onclick="confirmStats();openTownStatsModal()">確認配點</button>
    ` : '<button type="button" class="town-small-button" onclick="resetStats();openTownStatsModal()">洗點</button>';

    const detailItems = [
        ['物理減傷', `${d.physReducePct || 0}%`, '#4ade80'], ['魔法減傷', `${d.magReducePct || 0}%`, '#38bdf8'],
        ['冷卻縮減', `${Math.round((d.cdReduce || 0) * 100)}%`, '#38bdf8'], ['生命回復', `+${(d.regen || 0).toFixed(1)}/秒`, '#4ade80'],
        ['傷害倍率', `${Math.round(Math.max(d.physDmgMult || 1, d.magDmgMult || 1) * 100)}%`, '#facc15'], ['範圍擴大', `+${Math.round((d.areaBonus || 0) * 100)}%`, '#e2e8f0'],
        ['移動速度', `${Math.round(d.moveSpeed || 235)}`, '#f8fafc'], ['暴擊率', `${((d.critRate || 0.05) * 100).toFixed(1)}%`, '#fb923c'],
        ['暴擊傷害', `${Math.round((d.critDmg || 1.5) * 100)}%`, '#f87171'], ['連擊機率', `${((d.doubleHitChance || 0) * 100).toFixed(1)}%`, '#fb923c'],
        ['異常時長', `+${Math.round(((d.statusDurMult || 1) - 1) * 100)}%`, '#c084fc'], ['異常機率', `${(10 + (d.statusChanceBonus || 0) * 100).toFixed(1)}%`, '#38bdf8'],
        ['經驗獲取', `${Math.round((d.expBonusMult || 1) * 100)}%`, '#38bdf8'], ['拾取範圍', `${d.pickupRange || 115}`, '#f8fafc'],
        ['射彈增加', `+${d.extraProj || 0} 發`, '#f87171'], ['❤️ 最大生命', `${d.maxHp || 200}`, '#4ade80']
    ];
    const detailHtml = detailItems.map(([key, value, color]) => `<div><span>${key}</span><b style="color:${color}">${value}</b></div>`).join('');
    const character = CHARACTERS[saveData.charId] || CHARACTERS.lucien;
    const level = saveData.outLv || 1;
    const progress = level >= MAX_OUT_LV ? 100 : Math.min(100, Math.floor((saveData.outExp || 0) / getNextOutExp(level) * 100));
    const name = escapeTownText(saveData.charName || character.name);
    const variant = escapeTownText(character.variants[saveData.variantId]?.wName || '');
    openNpcModalShell('角色', '', '#d7c4eb', `
        <div class="town-character-layout">
            <section class="town-window-panel town-character-id">
                <div class="town-character-card">
                    <img src="assets/characters/portraits/${character.id}.png" alt="">
                    <div><strong>${name}</strong>${variant ? `<span>${variant}</span>` : ''}</div>
                </div>
                <dl><dt>ID</dt><dd>${escapeTownText(getTownPlayerId())}</dd>
                    <dt>等級</dt><dd>LV. ${level}</dd>
                    <dt>Seed</dt><dd>${(saveData.seed || 0).toLocaleString()}</dd></dl>
                <label class="town-character-exp">經驗值 ${progress}% <progress value="${progress}" max="100"></progress></label>
            </section>
            <section class="town-window-panel town-character-stats">
                <h3>角色素質</h3>
                <div class="town-stat-rows">${rows}</div>
                <div class="town-stat-footer"><span>剩餘點數 ${freePts}</span><div>${bar}</div></div>
            </section>
            <section class="town-window-panel">
                <h3>戰鬥能力</h3>
                <div class="town-combat-stats">${detailHtml}</div>
            </section>
        </div>`, 'profile');
}


        // [P] 組隊與我的世界成員列表視窗
        function openTownPartyModal(fromSocial = false) {
            const hostName = saveData.charName || '冒險者';
            const members = TOWN_STATE.roomMembers || [];
            const listHtml = `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#0f172a;border:1px solid #38bdf8;border-radius:6px;margin-bottom:6px;">
                    <span>👑 <b>${hostName}</b> (房主 /LV.${saveData.outLv || 1})</span>
                    <span style="font-size:12px;color:#38bdf8;">我的世界</span>
                </div>
                ${members.length === 0 ? '<div style="color:#94a3b8;font-size:12px;padding:10px;text-align:center;">目前無其他受邀玩家在你的世界中（上限 4 人）</div>' : members.map(m => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#0f172a;border-radius:6px;margin-bottom:6px;">
                        <span>👤 <b>${m.name}</b> (LV.${m.lv || 1})</span>
                        <button onclick="alert('發起與 ${m.name} 的面對面直接交易（連線接口就緒）')" style="padding:3px 10px;background:#eab308;color:#0f172a;font-weight:bold;border:none;border-radius:5px;cursor:pointer;">🤝 直接交易</button>
                    </div>`).join('')}
            `;
            openNpcModalShell(fromSocial ? '社交・組隊與世界成員' : '👥 組隊與世界成員列表 [P]', `當前人數：${1 + members.length} / 4 ｜ 房間碼：${TOWN_STATE.roomCode}`, '#4ade80', `
                <div style="background:#1e293b;padding:12px;border-radius:8px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px;color:#cbd5e1;">
                        <span>分享房間邀請碼即可讓好友加入你的雷蒂亞村莊：</span>
                        <button onclick="navigator.clipboard?.writeText('${TOWN_STATE.roomCode}');alert('已複製房間邀請碼：${TOWN_STATE.roomCode}');" style="padding:4px 10px;background:#2563eb;color:#fff;border:none;border-radius:5px;cursor:pointer;">📋 複製邀請碼</button>
                    </div>
                    ${listHtml}
                </div>`);
        }
