'use strict';

function initOffers(list) {
    const items = [...list.querySelectorAll('.offers__item')];
    if (!items.length) return;

    // 상품 번호는 1부터 시작하고 전체 개수는 실제 마크업에서 읽는다.
    const track = list.closest('.offers').querySelector('.offers__track');
    list.dataset.total = String(items.length);
    updateProgress(items[0]);
    if (items.length < 2) return;

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const viewport = list.closest('.offers__viewport');
    const status = list.closest('.offers').querySelector('.offers__status');
    const controls = list.closest('.offers').querySelector('.offers__controls');
    let lastAnnounced = items[0];
    let drag = null;
    let swiped = false;
    let target = items[0];
    let distance = 0;
    let motion = null;
    let pendingStep = 0;

    // 화면에 먼저 보일 상품의 원래 순서로 계산해 카드 재배치와 무관하게 진행률을 유지한다.
    function updateProgress(item) {
        const current = items.indexOf(item) + 1;
        list.dataset.current = String(current);
        track.style.setProperty('--offer-progress', current / items.length);
    }

    // 전환이 끝난 뒤 온전히 보이는 카드만 읽도록 하고, 취소나 리사이즈 시 중복 안내를 막는다.
    function syncAccessibility() {
        const bounds = viewport.getBoundingClientRect();
        for (const item of items) {
            const box = item.getBoundingClientRect();
            const visible = box.left >= bounds.left - 1 && box.right <= bounds.right + 1;
            const link = item.querySelector('.offer-card');
            link.tabIndex = visible ? 0 : -1;
            // 화면 밖으로 밀린 링크에 키보드 포커스가 남지 않도록 한다.
            if (!visible && link === document.activeElement) {
                target.querySelector('.offer-card').focus({ preventScroll: true });
            }
            item.setAttribute('aria-hidden', String(!visible));
        }
        if (lastAnnounced === target) return;
        lastAnnounced = target;
        const title = target.querySelector('.offer-card__title').textContent.trim();
        status.textContent = `${title}, 전체 ${items.length}개 상품 중 ${list.dataset.current}번째`;
    }

    // 카드 시작점 사이의 거리로 반응형 너비와 간격을 소수점까지 함께 측정한다.
    function measureStep() {
        const [first, second] = list.children;
        const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
        if (step === distance) return syncAccessibility();
        resetInput();
        distance = step;
    }

    // 카드 재배치 전에 이웃 상품으로 포커스를 넘겨 슬라이드 안의 같은 위치에서 탐색한다.
    function focusAdjacentCard(step) {
        const current = document.activeElement.closest('.offers__item');
        if (!current || !list.contains(current)) return;
        const next = items[(items.indexOf(current) + step + items.length) % items.length];
        next.setAttribute('aria-hidden', 'false');
        const link = next.querySelector('.offer-card');
        link.tabIndex = 0;
        link.focus({ preventScroll: true });
    }

    // 이전 이동은 마지막 카드를 먼저 앞에 놓고, 다음 이동은 전환 후 첫 카드를 뒤로 보낸다.
    function move(step) {
        if (drag) return;
        if (motion) {
            pendingStep = step;
            return;
        }
        if (step < 0) list.prepend(list.lastElementChild);
        focusAdjacentCard(step);
        settle(step < 0 ? -distance : 0, step > 0 ? 1 : 0, 500);
    }

    // 화살표와 드래그 모두 현재 위치에서 목표 카드까지 같은 곡선으로 이동한다.
    function settle(from, slot, duration) {
        target = list.children[slot];
        updateProgress(target);
        const to = -slot * distance;
        if (reducedMotion.matches || from === to) return complete();
        motion = list.animate({ translate: [`${from}px`, `${to}px`] }, {
            duration,
            easing: 'cubic-bezier(.25,.75,.25,1)',
            fill: 'both',
        });
        motion.onfinish = complete;
    }

    // 복제 없이 원래 상품 번호를 유지하고 연속 클릭은 마지막 방향 한 번만 반영한다.
    function complete() {
        if (motion) {
            motion.onfinish = null;
            motion.cancel();
        }
        motion = null;
        while (list.firstElementChild !== target) list.append(list.firstElementChild);
        list.style.removeProperty('--offer-offset');
        syncAccessibility();
        const next = pendingStep;
        pendingStep = 0;
        if (next) move(next);
    }

    // 가로 이동이 확정되면 전환 중인 카드의 실제 위치를 이어받고 왼쪽에 한 장을 준비한다.
    function beginSwipe() {
        const offset = target.getBoundingClientRect().left - viewport.getBoundingClientRect().left;
        pendingStep = 0;
        complete();
        list.prepend(list.lastElementChild);
        drag.origin = offset - distance;
        viewport.classList.add('is-dragging');
    }

    function trackSwipe(event) {
        if (drag?.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        if (drag.origin === undefined) {
            const dy = Math.abs(event.clientY - drag.y);
            if (Math.max(Math.abs(dx), dy) < 8) return;
            if (dy >= Math.abs(dx)) return releasePointer();
            // 실제 가로 드래그가 시작된 경우에만 포인터를 잡아 일반 클릭은 링크에 전달한다.
            swiped = true;
            viewport.setPointerCapture(event.pointerId);
            beginSwipe();
        }
        // 최근 움직임만 기록해 오래 누른 뒤 짧게 튕기는 동작도 구분한다.
        const time = event.timeStamp;
        if (time - drag.last.time > 100) {
            drag.samples = [{ x: drag.last.x, time: time - 16 }];
        }
        drag.last = { x: event.clientX, time };
        drag.samples.push(drag.last);
        while (drag.samples[1]?.time <= time - 100) drag.samples.shift();
        drag.offset = Math.min(0, Math.max(-2 * distance, drag.origin + dx));
        list.style.setProperty('--offer-offset', `${drag.offset}px`);
    }

    // 카드 너비의 15%를 넘기거나 빠르게 튕기면 한 칸 이동하고 아니면 원위치로 복귀한다.
    function endSwipe(event) {
        trackSwipe(event);
        if (drag?.id !== event.pointerId) return;
        if (drag.origin === undefined) return releasePointer();
        const dx = event.clientX - drag.x;
        const first = drag.samples[0];
        const recent = (event.clientX - first.x) * Math.sign(dx);
        const flick = recent >= 12 && recent > (event.timeStamp - first.time) * 0.55;
        const change = flick || Math.abs(dx) >= target.offsetWidth * 0.15;
        const { offset } = drag;
        releasePointer();
        settle(offset, change ? 1 - Math.sign(dx) : 1, change ? 500 : 200);
    }

    function releasePointer() {
        const { id } = drag;
        drag = null;
        viewport.classList.remove('is-dragging');
        if (viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id);
    }

    // 터치 취소나 화면 크기 변경 시 임시로 재배치한 카드를 정리한다.
    function resetInput() {
        pendingStep = 0;
        if (drag) releasePointer();
        complete();
    }

    viewport.addEventListener('dragstart', event => event.preventDefault());
    viewport.addEventListener('pointerdown', event => {
        if (drag || !event.isPrimary || event.button !== 0 || !distance) return;
        const start = { x: event.clientX, time: event.timeStamp };
        drag = { id: event.pointerId, x: start.x, y: event.clientY, samples: [start], last: start };
        swiped = false;
    });
    viewport.addEventListener('click', event => {
        if (swiped && event.detail) event.preventDefault();
    });
    viewport.addEventListener('pointerleave', event => {
        if (drag?.id === event.pointerId && drag.origin === undefined) releasePointer();
    });
    viewport.addEventListener('pointermove', trackSwipe);
    viewport.addEventListener('pointerup', endSwipe);
    for (const type of ['pointercancel', 'lostpointercapture']) {
        viewport.addEventListener(type, event => {
            if (event.type === 'lostpointercapture' && event.target !== viewport) return;
            if (drag?.id === event.pointerId) resetInput();
        });
    }
    window.addEventListener('pointerdown', event => {
        if (drag && !event.isPrimary && event.pointerType === 'touch') resetInput();
    }, true);
    window.addEventListener('blur', resetInput);

    // 상품 링크와 이동 버튼에서만 방향키를 처리하고 Tab과 Enter의 기본 동작은 유지한다.
    function navigateOffers(event) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        move(event.key === 'ArrowLeft' ? -1 : 1);
    }

    list.addEventListener('keydown', navigateOffers);
    controls.addEventListener('keydown', navigateOffers);

    measureStep();
    const observer = new ResizeObserver(measureStep);
    observer.observe(list);
    observer.observe(items[0]);
    reducedMotion.addEventListener('change', resetInput);

    for (const button of controls.querySelectorAll('.offers__arrow')) {
        const step = button.classList.contains('offers__arrow--next') ? 1 : -1;
        button.addEventListener('click', () => move(step));
        button.disabled = false;
    }
}

document.querySelectorAll('.offers__list').forEach(initOffers);
