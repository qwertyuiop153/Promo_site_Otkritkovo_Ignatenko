// переворачиваемые карточки
document.addEventListener('DOMContentLoaded', () => {
    const cards = document.querySelectorAll('.card');

    cards.forEach(card => {
        card.addEventListener('click', () => {
            const isActive = card.classList.contains('active')
            cards.forEach(c => 
                c.classList.remove('active'))
            
            if (!isActive) {
                card.classList.toggle('active')
            }
        })
    })
})

// анимация конверта
const postcardBtn = document.querySelector('.postcard-btn');
const postcardApp = document.querySelector('.app-postcard');

if (!postcardApp.classList.contains('get') && !postcardApp.classList.contains('put')) {
  postcardApp.classList.add('put');
}

postcardBtn.addEventListener('click', () => {
  postcardApp.classList.toggle('get');
  postcardApp.classList.toggle('put');
});

// открытие и закрытие меню в мобильной версии
const mobileBtn = document.querySelector('.mobile-menu');
const mobileNav = document.querySelector('.nav-mobile');

if (mobileBtn && mobileNav) {
    mobileBtn.addEventListener('click', () => {
        mobileNav.classList.toggle('active');
    });
}

//падающие конверты

function initFallingStamps() {
    const backContainer = document.getElementById('falling-items-container');
    const frontContainer = document.getElementById('falling-items-container-front');
    const hero = document.querySelector('.hero');

    if (!backContainer || !frontContainer || !hero) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const STAMP_SRC = './img/марка.png';
    const isMobile = window.innerWidth < 768;
    const stampCount = isMobile ? 10 : 16;
    const frontStampCount = isMobile ? 3 : 6;
    const spawnSpreadMs = isMobile ? 3000 : 4000;

    function randomBetween(min, max) {
        return min + Math.random() * (max - min);
    }

    function createStamp(isFront = false) {
        const stamp = document.createElement('img');
        stamp.alt = '';
        stamp.className = isFront ? 'falling-stamp falling-stamp--front' : 'falling-stamp';
        stamp.draggable = false;

        const size = isFront
            ? randomBetween(isMobile ? 160 : 260, isMobile ? 240 : 420)
            : randomBetween(isMobile ? 80 : 100, isMobile ? 140 : 210);
        const left = randomBetween(8, 92);
        const rotateStart = randomBetween(-58, 58);
        const rotateEnd = rotateStart + randomBetween(-24, 24);
        const duration = randomBetween(isFront ? 3.2 : 2.6, isFront ? 6.2 : 5.4);
        const delay = randomBetween(0, 0.35);

        stamp.style.setProperty('--stamp-size', `${size}px`);
        stamp.style.setProperty('--stamp-left', `${left}%`);
        stamp.style.setProperty('--stamp-rotate', `${rotateStart}deg`);
        stamp.style.setProperty('--stamp-rotate-end', `${rotateEnd}deg`);
        stamp.style.setProperty('--stamp-duration', `${duration}s`);
        stamp.style.setProperty('--stamp-delay', `${delay}s`);

        const container = isFront ? frontContainer : backContainer;
        let started = false;

        const startFall = () => {
            if (started) return;
            started = true;
            container.appendChild(stamp);
            stamp.addEventListener('animationend', () => stamp.remove(), { once: true });
        };

        stamp.addEventListener('load', startFall, { once: true });
        stamp.addEventListener('error', () => stamp.remove(), { once: true });
        stamp.src = STAMP_SRC;

        if (stamp.complete) {
            startFall();
        }
    }

    for (let i = 0; i < stampCount; i += 1) {
        const spawnAt = (spawnSpreadMs / stampCount) * i;
        window.setTimeout(() => createStamp(false), spawnAt);
    }

    for (let i = 0; i < frontStampCount; i += 1) {
        const spawnAt = randomBetween(200, spawnSpreadMs);
        window.setTimeout(() => createStamp(true), spawnAt);
    }
}

// drag-and-drop для конструктора открытки
const POSTCARD_EDGE_PAD = 12;
const TOUCH_DRAG_THRESHOLD = 10;

function buildPostcardPayload(item) {
    const sourceImg = item.querySelector('img');
    const textNode = item.querySelector('p');

    if (sourceImg) {
        const rect = sourceImg.getBoundingClientRect();
        return {
            type: 'image',
            src: sourceImg.getAttribute('src'),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
        };
    }

    if (textNode) {
        const styles = window.getComputedStyle(textNode);
        return {
            type: 'text',
            text: textNode.textContent.trim(),
            fontSize: styles.fontSize,
            fontFamily: styles.fontFamily,
        };
    }

    return null;
}

function createDroppedItem(payload, dropContainer, dropLayer, x, y) {
    const droppedItem = document.createElement('div');
    droppedItem.className = 'postcard-dropped-item';

    const fallbackSize = payload.type === 'image'
        ? { width: payload.width, height: payload.height }
        : null;

    if (payload.type === 'image') {
        const img = document.createElement('img');
        img.src = payload.src;
        img.alt = '';
        img.draggable = false;
        img.style.width = `${payload.width}px`;
        droppedItem.style.width = `${payload.width}px`;
        droppedItem.appendChild(img);

        img.addEventListener('load', () => {
            setDroppedPosition(droppedItem, dropContainer, x, y, fallbackSize);
        }, { once: true });
    } else {
        droppedItem.classList.add('postcard-dropped-text');
        droppedItem.textContent = payload.text;
        droppedItem.style.fontSize = payload.fontSize;
        droppedItem.style.fontFamily = payload.fontFamily;
    }

    enableDroppedItemMove(droppedItem, dropContainer);
    dropLayer.appendChild(droppedItem);

    if (payload.type === 'image') {
        setDroppedPosition(droppedItem, dropContainer, x, y, fallbackSize);
    } else {
        setDroppedPosition(droppedItem, dropContainer, x, y);
    }

    return droppedItem;
}

function createTouchGhost(payload) {
    const ghost = document.createElement('div');
    ghost.className = 'postcard-touch-ghost';

    if (payload.type === 'image') {
        const img = document.createElement('img');
        img.src = payload.src;
        img.alt = '';
        img.style.width = `${payload.width}px`;
        ghost.appendChild(img);
    } else {
        ghost.classList.add('postcard-dropped-text');
        ghost.textContent = payload.text;
        ghost.style.fontSize = payload.fontSize;
        ghost.style.fontFamily = payload.fontFamily;
    }

    document.body.appendChild(ghost);
    return ghost;
}

function isPointInsideRect(x, y, rect) {
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function initPostcardDragDrop() {
    const dropLayer = document.querySelector('.postcard-drop-layer');
    const dropContainer = document.querySelector('.postcard-base-container');
    const dropTarget = document.querySelector('.postcard-base');
    const sourceItems = document.querySelectorAll('.postcard-elems .elems-elem');

    if (!dropLayer || !dropContainer || !dropTarget || !sourceItems.length) return;

    let dragPayload = null;
    let selectedPayload = null;
    let selectedSourceItem = null;
    let touchDragState = null;

    function clearTouchSelection() {
        if (selectedSourceItem) {
            selectedSourceItem.classList.remove('is-selected');
        }
        selectedSourceItem = null;
        selectedPayload = null;
        dropTarget.classList.remove('is-place-ready');
    }

    function selectTouchItem(item, payload) {
        if (selectedSourceItem === item) {
            clearTouchSelection();
            return;
        }

        clearTouchSelection();
        selectedSourceItem = item;
        selectedPayload = payload;
        item.classList.add('is-selected');
        dropTarget.classList.add('is-place-ready');
    }

    function placePayloadAtPoint(payload, clientX, clientY) {
        const rect = dropContainer.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        createDroppedItem(payload, dropContainer, dropLayer, x, y);
    }

    function resetTouchDragState() {
        if (!touchDragState) return;

        touchDragState.sourceItem?.classList.remove('is-dragging');
        touchDragState.ghost?.remove();
        dropTarget.classList.remove('is-drag-over');
        touchDragState = null;
    }

    sourceItems.forEach((item) => {
        item.setAttribute('draggable', 'true');

        const img = item.querySelector('img');
        if (img) img.setAttribute('draggable', 'false');

        item.addEventListener('dragstart', (event) => {
            const payload = buildPostcardPayload(item);
            if (!payload) {
                event.preventDefault();
                return;
            }

            dragPayload = payload;
            clearTouchSelection();
            item.classList.add('is-dragging');
            dropTarget.classList.add('is-drag-over');
            event.dataTransfer.effectAllowed = 'copy';
            event.dataTransfer.setData('text/plain', 'postcard-item');
        });

        item.addEventListener('dragend', () => {
            item.classList.remove('is-dragging');
            dropTarget.classList.remove('is-drag-over');
            dragPayload = null;
        });

        item.addEventListener('touchstart', (event) => {
            const payload = buildPostcardPayload(item);
            if (!payload) return;

            const touch = event.touches[0];
            touchDragState = {
                payload,
                sourceItem: item,
                startX: touch.clientX,
                startY: touch.clientY,
                dragging: false,
                ghost: null,
            };
        }, { passive: true });
    });

    dropLayer.addEventListener('dragover', (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        dropTarget.classList.add('is-drag-over');
    });

    dropLayer.addEventListener('dragleave', (event) => {
        if (!dropLayer.contains(event.relatedTarget)) {
            dropTarget.classList.remove('is-drag-over');
        }
    });

    dropLayer.addEventListener('drop', (event) => {
        event.preventDefault();
        dropTarget.classList.remove('is-drag-over');

        if (!dragPayload) return;

        placePayloadAtPoint(dragPayload, event.clientX, event.clientY);
        dragPayload = null;
    });

    dropLayer.addEventListener('touchstart', (event) => {
        if (event.target.closest('.postcard-dropped-item')) {
            clearTouchSelection();
        }
    }, { passive: true });

    dropLayer.addEventListener('touchend', (event) => {
        if (!selectedPayload || touchDragState?.dragging) return;

        const touch = event.changedTouches[0];
        placePayloadAtPoint(selectedPayload, touch.clientX, touch.clientY);
        clearTouchSelection();
    }, { passive: true });

    document.addEventListener('touchmove', (event) => {
        if (!touchDragState) return;

        const touch = event.touches[0];
        const dx = touch.clientX - touchDragState.startX;
        const dy = touch.clientY - touchDragState.startY;

        if (!touchDragState.dragging) {
            if (Math.abs(dx) < TOUCH_DRAG_THRESHOLD && Math.abs(dy) < TOUCH_DRAG_THRESHOLD) {
                return;
            }

            touchDragState.dragging = true;
            touchDragState.ghost = createTouchGhost(touchDragState.payload);
            touchDragState.sourceItem.classList.add('is-dragging');
            dropTarget.classList.add('is-drag-over');
            clearTouchSelection();
        }

        event.preventDefault();
        touchDragState.ghost.style.left = `${touch.clientX}px`;
        touchDragState.ghost.style.top = `${touch.clientY}px`;
    }, { passive: false });

    document.addEventListener('touchend', (event) => {
        if (!touchDragState) return;

        const touch = event.changedTouches[0];

        if (touchDragState.dragging) {
            const dropRect = dropContainer.getBoundingClientRect();
            if (isPointInsideRect(touch.clientX, touch.clientY, dropRect)) {
                placePayloadAtPoint(touchDragState.payload, touch.clientX, touch.clientY);
            }
            resetTouchDragState();
            return;
        }

        selectTouchItem(touchDragState.sourceItem, touchDragState.payload);
        touchDragState = null;
    }, { passive: true });

    document.addEventListener('touchcancel', () => {
        resetTouchDragState();
    }, { passive: true });
}

function clampDroppedCoords(item, container, x, y, fallbackSize) {
    const pad = POSTCARD_EDGE_PAD;
    const width = item.offsetWidth || fallbackSize?.width || 0;
    const height = item.offsetHeight || fallbackSize?.height || 0;
    const halfW = width / 2;
    const halfH = height / 2;
    const maxX = container.clientWidth - halfW - pad;
    const maxY = container.clientHeight - halfH - pad;
    const minX = halfW + pad;
    const minY = halfH + pad;

    return {
        x: Math.max(minX, Math.min(x, maxX)),
        y: Math.max(minY, Math.min(y, maxY)),
    };
}

function setDroppedPosition(item, container, x, y, fallbackSize) {
    const coords = clampDroppedCoords(item, container, x, y, fallbackSize);
    item.style.left = `${coords.x}px`;
    item.style.top = `${coords.y}px`;
}

function enableDroppedItemMove(item, container) {
    let isMoving = false;
    let offsetX = 0;
    let offsetY = 0;

    const startMove = (clientX, clientY) => {
        offsetX = clientX - (item.getBoundingClientRect().left + item.offsetWidth / 2);
        offsetY = clientY - (item.getBoundingClientRect().top + item.offsetHeight / 2);
        isMoving = true;
        item.classList.add('is-dragging');
        item.style.zIndex = '10';
    };

    const moveTo = (clientX, clientY) => {
        if (!isMoving) return;

        const containerRect = container.getBoundingClientRect();
        let x = clientX - containerRect.left - offsetX;
        let y = clientY - containerRect.top - offsetY;

        setDroppedPosition(item, container, x, y);
    };

    const stopMove = () => {
        if (!isMoving) return;
        isMoving = false;
        item.classList.remove('is-dragging');
        item.style.zIndex = '3';
    };

    item.addEventListener('mousedown', (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        startMove(event.clientX, event.clientY);
    });

    item.addEventListener('touchstart', (event) => {
        event.preventDefault();
        startMove(event.touches[0].clientX, event.touches[0].clientY);
    }, { passive: false });

    document.addEventListener('mousemove', (event) => moveTo(event.clientX, event.clientY));
    document.addEventListener('touchmove', (event) => {
        if (!isMoving) return;
        event.preventDefault();
        moveTo(event.touches[0].clientX, event.touches[0].clientY);
    }, { passive: false });
    document.addEventListener('mouseup', stopMove);
    document.addEventListener('touchend', stopMove);
}

// карта + самолёт + слайдер функций — одна горизонтальная прокрутка колесиком
function initJourneyScroll() {
    const journeyZone = document.getElementById('journeyZone');
    const mapWrapper = document.querySelector('.map-wrapper');
    const mapFlightLayer = document.getElementById('mapFlightLayer');
    const mapAirline = document.getElementById('mapAirline');
    const mapEndParts = document.querySelectorAll('.map-end-part');
    const mapTitle = document.getElementById('mapTitle');
    const functionsWrapper = document.querySelector('.functions-wrapper');
    const functionItems = document.querySelectorAll('.functions-item');
    const arrowPrev = document.querySelector('.arrow-prev');
    const arrowNext = document.querySelector('.arrow-next');

    if (!journeyZone || !mapWrapper || !functionsWrapper || !functionItems.length) return;

    const MAP_STEP = 0.12;
    const INTERACTION_COOLDOWN = 380;
    const SWIPE_THRESHOLD = 36;
    const PLANE_START = 0;
    const PLANE_END = 100;
    const PLANE_SPEED = 1;
    const PATH_END_X = 2595;
    const MAP_DESIGN_HEIGHT = 1080;
    const PATH_TOP_DESIGN = 125;
    const PLANE_VIEWPORT_X = 0.5;
    const END_CONTENT_VISIBLE_AT = 0.88;

    function getMapScale() {
        return window.innerHeight / MAP_DESIGN_HEIGHT;
    }

    function syncMapScale() {
        const mapScale = getMapScale();
        mapWrapper.style.setProperty('--map-scale', String(mapScale));

        if (mapFlightLayer) {
            mapFlightLayer.style.top = `${PATH_TOP_DESIGN * mapScale}px`;
        }
    }

    let phase = 'map';
    let mapProgress = 0;
    let funcIndex = 0;
    let interactionLocked = false;
    let exitingJourney = false;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchActiveInJourney = false;
    let cameraFollowRaf = null;

    function getMapMaxShift() {
        return Math.max(0, mapWrapper.scrollWidth - window.innerWidth);
    }

    function getCurrentShift() {
        const transform = getComputedStyle(mapWrapper).transform;
        if (!transform || transform === 'none') return 0;
        return Math.abs(new DOMMatrix(transform).m41);
    }

    function clampShift(shift) {
        return Math.max(0, Math.min(shift, getMapMaxShift()));
    }

    function followPlaneCamera() {
        if (!mapAirline) return;

        const planeRect = mapAirline.getBoundingClientRect();
        if (!planeRect.width) return;

        const planeCenterX = planeRect.left + planeRect.width / 2;
        const viewportCenter = window.innerWidth * PLANE_VIEWPORT_X;
        const shift = clampShift(getCurrentShift() + (planeCenterX - viewportCenter));

        mapWrapper.style.transform = `translateX(-${shift}px)`;
    }

    function titleFitsInLines(size, maxWidth, maxLines) {
        if (!mapTitle) return false;

        const lineHeight = size * 0.92;

        mapTitle.style.fontSize = `${size}px`;
        mapTitle.style.whiteSpace = 'nowrap';

        if (maxLines >= 1 && mapTitle.scrollWidth <= maxWidth) {
            return true;
        }

        mapTitle.style.whiteSpace = 'normal';
        return mapTitle.scrollWidth <= maxWidth && mapTitle.scrollHeight <= lineHeight * maxLines + 4;
    }

    function fitMapTitle() {
        if (!mapTitle) return;

        const maxWidth = window.innerWidth - 24;
        const minSize = 28;
        const maxSize = Math.min(96, maxWidth * 0.13);
        let bestSize = minSize;

        for (let size = maxSize; size >= minSize; size -= 1) {
            if (titleFitsInLines(size, maxWidth, 2)) {
                bestSize = size;
                break;
            }
        }

        mapTitle.style.fontSize = `${bestSize}px`;
        mapTitle.style.whiteSpace = 'nowrap';

        if (mapTitle.scrollWidth > maxWidth) {
            mapTitle.style.whiteSpace = 'normal';
        }
    }

    function startCameraFollow(duration = 580) {
        if (cameraFollowRaf) {
            cancelAnimationFrame(cameraFollowRaf);
        }

        const startTime = performance.now();

        function tick(now) {
            followPlaneCamera();

            if (now - startTime < duration) {
                cameraFollowRaf = requestAnimationFrame(tick);
            } else {
                cameraFollowRaf = null;
            }
        }

        followPlaneCamera();
        cameraFollowRaf = requestAnimationFrame(tick);
    }

    function updateMap() {
        syncMapScale();

        const planeProgress = Math.min(1, mapProgress * PLANE_SPEED);
        const planeDistance = PLANE_START + planeProgress * (PLANE_END - PLANE_START);

        if (mapAirline) {
            mapAirline.style.offsetDistance = `${planeDistance}%`;
        }

        mapEndParts.forEach((part) => {
            part.classList.toggle('is-visible', mapProgress >= END_CONTENT_VISIBLE_AT);
        });

        fitMapTitle();
        startCameraFollow();
    }

    function updateFunctions() {
        functionsWrapper.style.transform = `translateX(-${funcIndex * 100}%)`;
        updateArrows();
    }

    function updateArrows() {
        const isFirstFunction = phase === 'functions' && funcIndex === 0;
        const isLastFunction = phase === 'functions' && funcIndex >= functionItems.length - 1;

        if (arrowPrev) {
            arrowPrev.classList.toggle('is-scroll-up', isFirstFunction);
            arrowPrev.setAttribute('aria-label', isFirstFunction ? 'Вернуться к карте' : 'Назад');
        }

        if (arrowNext) {
            arrowNext.classList.toggle('is-scroll-down', isLastFunction);
            arrowNext.setAttribute('aria-label', isLastFunction ? 'Прокрутить вниз' : 'Далее');
        }
    }

    function setPhase(nextPhase) {
        phase = nextPhase;
        journeyZone.classList.toggle('is-functions', phase === 'functions');
        updateArrows();
    }

    function getZoneTop() {
        return journeyZone.getBoundingClientRect().top + window.scrollY;
    }

    function snapToZone() {
        const zoneTop = getZoneTop();
        if (Math.abs(window.scrollY - zoneTop) > 2) {
            window.scrollTo(0, zoneTop);
        }
    }

    function isPostcardVisible() {
        const postcardSection = document.getElementById('postcardSection');
        if (!postcardSection) return false;

        const rect = postcardSection.getBoundingClientRect();
        const visibleHeight = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);

        return visibleHeight > 80;
    }

    function isInJourneyArea() {
        if (isPostcardVisible()) return false;

        const zoneTop = getZoneTop();
        const zoneBottom = zoneTop + journeyZone.offsetHeight;
        const scrollY = window.scrollY;

        return scrollY >= zoneTop - 20 && scrollY < zoneBottom - 20;
    }

    function canLeaveJourney(forward) {
        if (forward) {
            return phase === 'functions' && funcIndex >= functionItems.length - 1;
        }
        return phase === 'map' && mapProgress <= 0;
    }

    function scrollPastJourney(forward) {
        const targetId = forward ? 'contactsSection' : 'postcardSection';
        const targetSection = document.getElementById(targetId);

        if (!targetSection) return;

        exitingJourney = true;
        const targetTop = targetSection.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: targetTop, behavior: 'smooth' });

        setTimeout(() => {
            exitingJourney = false;
        }, 900);
    }

    function clampJourneyScroll() {
        if (exitingJourney || isPostcardVisible()) return;

        const zoneTop = getZoneTop();
        const zoneBottom = zoneTop + journeyZone.offsetHeight;
        const scrollY = window.scrollY;

        if (scrollY < zoneTop - 20 || scrollY >= zoneBottom) return;
        if (scrollY > zoneTop + 2) {
            window.scrollTo(0, zoneTop);
        }
    }

    function handleForward() {
        if (phase === 'map') {
            if (mapProgress >= 1) {
                setPhase('functions');
                return true;
            }

            mapProgress = Math.min(1, mapProgress + MAP_STEP);
            updateMap();
            return true;
        }

        if (funcIndex < functionItems.length - 1) {
            funcIndex += 1;
            updateFunctions();
            return true;
        }

        return false;
    }

    function handleBackward() {
        if (phase === 'functions') {
            if (funcIndex > 0) {
                funcIndex -= 1;
                updateFunctions();
                return true;
            }

            setPhase('map');
            mapProgress = 1;
            updateMap();
            return true;
        }

        if (mapProgress > 0) {
            mapProgress = Math.max(0, mapProgress - MAP_STEP);
            updateMap();
            return true;
        }

        return false;
    }

    function lockInteraction() {
        interactionLocked = true;
        setTimeout(() => {
            interactionLocked = false;
        }, INTERACTION_COOLDOWN);
    }

    function handleJourneyInput(forward) {
        if (canLeaveJourney(forward)) {
            scrollPastJourney(forward);
            return;
        }

        snapToZone();

        if (forward) {
            handleForward();
        } else {
            handleBackward();
        }
    }

    function tryJourneyStep(forward) {
        if (!isInJourneyArea() || interactionLocked) return false;
        lockInteraction();
        handleJourneyInput(forward);
        return true;
    }

    window.addEventListener('scroll', clampJourneyScroll, { passive: true });

    window.addEventListener('wheel', (event) => {
        if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
        if (!isInJourneyArea()) return;

        event.preventDefault();
        tryJourneyStep(event.deltaY > 0);
    }, { passive: false });

    journeyZone.addEventListener('touchstart', (event) => {
        touchActiveInJourney = isInJourneyArea() && event.touches.length === 1;
        if (!touchActiveInJourney) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
    }, { passive: true });

    journeyZone.addEventListener('touchend', (event) => {
        if (!touchActiveInJourney || interactionLocked) {
            touchActiveInJourney = false;
            return;
        }

        const touch = event.changedTouches[0];
        const deltaX = touchStartX - touch.clientX;
        const deltaY = touchStartY - touch.clientY;
        touchActiveInJourney = false;

        if (Math.abs(deltaY) < SWIPE_THRESHOLD || Math.abs(deltaX) > Math.abs(deltaY)) return;

        event.preventDefault();
        tryJourneyStep(deltaY > 0);
    }, { passive: false });

    arrowNext?.addEventListener('click', () => {
        if (phase === 'functions' && funcIndex >= functionItems.length - 1) {
            scrollPastJourney(true);
            return;
        }

        if (phase === 'map') {
            if (mapProgress < 1) {
                mapProgress = 1;
                updateMap();
                return;
            }

            setPhase('functions');
            return;
        }

        if (funcIndex < functionItems.length - 1) {
            funcIndex += 1;
            updateFunctions();
        }
    });

    arrowPrev?.addEventListener('click', () => {
        if (phase === 'functions') {
            if (funcIndex > 0) {
                funcIndex -= 1;
                updateFunctions();
                return;
            }

            setPhase('map');
            mapProgress = 1;
            updateMap();
            return;
        }

        mapProgress = Math.max(0, mapProgress - MAP_STEP * 2);
        updateMap();
    });

    window.addEventListener('resize', updateMap);

    setPhase('map');
    updateMap();
    updateFunctions();
    updateArrows();
}

document.addEventListener('DOMContentLoaded', () => {
    initFallingStamps();
    initPostcardDragDrop();
    initJourneyScroll();
});