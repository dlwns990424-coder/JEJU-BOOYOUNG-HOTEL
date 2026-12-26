'use strict';

// 로컬 파일에서도 객실 슬라이드를 사용할 수 있도록 모듈 로딩과 분리한다.
const roomsRoot = document.querySelector('.rooms');
if (roomsRoot) initRooms(roomsRoot);

function initGallery(panel, announce) {
    let pendingStep = 0;
    const items = [...panel.querySelectorAll('.rooms__item')];
    const images = items.map(item => item.querySelector('img'));
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const count = items.length;
    const page = panel.querySelector('.rooms__current');
    const track = panel.querySelector('.rooms__track');
    panel.querySelector('.rooms__total').textContent = String(count).padStart(2, '0');
    track.style.setProperty('--total', count);
    let current = 0;
    let motion = null;
    let drag = null;

    // 포인터가 사진 밖으로 나가도 놓는 순간까지 추적한다.
    function startDrag(event) {
        const touch = event.pointerType === 'touch';
        if (!touch && event.pointerType !== 'mouse') return;
        if (drag || !event.isPrimary || event.button !== 0) return;
        // 전환 중 사진 높이가 바뀌어 포인터 아래에 잠시 여백이 생겨도 다시 잡을 수 있다.
        const inPhotoRow = motion && event.target === panel
            && event.clientY - panel.getBoundingClientRect().top < parseFloat(panel.style.getPropertyValue('--photo-height'));
        if (!images.includes(event.target) && !inPhotoRow) return;
        pendingStep = 0;
        if (!touch) event.preventDefault();
        panel.setPointerCapture(event.pointerId);
        drag = {
            id: event.pointerId, x: event.clientX, y: event.clientY,
            samples: [{ x: event.clientX, time: event.timeStamp }],
            horizontal: false,
            clickStep: event.target === images[current] ? 0
                : event.target === images[(current + 1) % count] ? 1 : -1,
            width: images[current].offsetWidth,
        };
        panel.classList.add('is-dragging');
    }

    function clearDrag() {
        if (!drag) return;
        const { id } = drag;
        resetPreview();
        drag = null;
        panel.classList.remove('is-dragging');
        if (panel.hasPointerCapture(id)) panel.releasePointerCapture(id);
    }

    // 방향을 바꾸거나 드래그를 취소하면 원래 세 장의 배치로 되돌린다.
    function resetPreview() {
        if (!drag?.preview) return;
        drag.preview.forEach(({ animation }) => animation.cancel());
        drag.preview = null;
        panel.classList.remove('is-moving');
        panel.style.removeProperty('--photo-height');
        render(current);
    }

    // 누르고 기다린 시간은 제외하고 마지막 100ms의 이동만 속도 판정에 사용한다.
    function recordPoint(event) {
        const samples = drag.samples;
        const time = event.timeStamp;
        const last = samples[samples.length - 1];
        // 정지 후 첫 이동은 직전 한 프레임부터 계산해 긴 대기 시간이 섞이지 않게 한다.
        if (event.type === 'pointermove' && time - last.time > 100) {
            samples.length = 0;
            samples.push({ x: last.x, time: time - 16 });
        }
        while (samples.length > 1 && samples[1].time <= time - 100) samples.shift();
        samples.push({ x: event.clientX, time });
    }

    // 기존 전환을 실제로 가로채는 순간에만 사진의 현재 위치와 겹침 순서를 저장한다.
    function interruptMotion() {
        drag.snapshot = images.map((image, i) => {
            if (items[i].hidden) return null;
            const style = getComputedStyle(image);
            return { ...frame(image), opacity: style.opacity, zIndex: Number(style.zIndex) || 0 };
        });
        stopMotion();
        drag.width = images[current].getBoundingClientRect().width;
    }

    // 8px 미만의 흔들림은 클릭으로 보고 세로 이동은 브라우저 스크롤에 맡긴다.
    function trackDrag(event) {
        if (drag?.id !== event.pointerId) return;
        recordPoint(event);
        if (!drag.horizontal) {
            const dx = Math.abs(event.clientX - drag.x);
            const dy = Math.abs(event.clientY - drag.y);
            if (Math.max(dx, dy) < 8) return;
            if (dy >= dx) return clearDrag();
            drag.horizontal = true;
            if (motion) interruptMotion();
        }
        previewDrag(event);
    }

    // 양 끝에 화면 밖 위치를 더해 네 장이 빈틈없이 한 칸씩 이동하도록 한다.
    function previewDrag(event) {
        if (drag?.id !== event.pointerId || reducedMotion.matches) return;
        const dx = event.clientX - drag.x;
        const step = -Math.sign(dx);
        if (step !== drag.step) {
            resetPreview();
            drag.step = step;
            if (!step) return;
            const index = offset => (current + offset * step + count) % count;
            const [back, center, front] = [-1, 0, 1].map(i => frame(images[index(i)]));
            const outside = (slot, side) => ({
                ...slot, transform: `${slot.transform} translateX(${side * 100}%)`,
            });
            const slots = [outside(back, -step), back, center, front, outside(front, step)];
            panel.style.setProperty('--photo-height', center.height);
            panel.classList.add('is-moving');
            const offsets = [-1, 0, 1, 2];
            // 같은 방향으로 연속해서 넘길 때 아직 퇴장 중인 사진도 끝까지 이어서 보낸다.
            if (drag.snapshot?.[index(-2)]) offsets.push(-2);
            drag.preview = offsets.map(offset => {
                const i = offset + 1;
                const id = index(offset);
                items[id].hidden = false;
                // 두 사진의 크기가 역전될 때 중앙으로 들어오는 사진을 앞으로 올린다.
                // 놓은 뒤에는 이동 또는 복귀할 위치의 겹침 순서를 그대로 사용한다.
                const home = { ...slots[i + 1], zIndex: offset === 0 ? 2 : offset === 1 ? 1 : 0 };
                const end = { ...slots[Math.max(0, i)], zIndex: offset === 1 ? 2 : offset === 0 ? 1 : 0 };
                const frames = [drag.snapshot?.[id] || home, end];
                const animation = images[id].animate(frames, { duration: 1000, fill: 'both' });
                animation.pause();
                return { animation, home, end };
            });
        }
        // 시간 대신 포인터 이동 거리로 애니메이션 진행률을 제어한다.
        const travel = (panel.clientWidth + drag.width) / 4;
        const progress = Math.min(1, Math.abs(dx) / travel);
        drag.preview?.forEach(({ animation }) => { animation.currentTime = progress * 1000; });
    }

    // 중앙 사진의 15% 이상 끌거나 짧고 빠르게 넘기면 한 칸만 이동한다.
    function endDrag(event) {
        trackDrag(event);
        if (drag?.id !== event.pointerId) return;
        // 좌우 사진을 클릭하거나 탭하면 화살표와 같은 방식으로 한 칸 이동한다.
        if (!drag.horizontal) {
            const { clickStep } = drag;
            clearDrag();
            if (clickStep) requestMove(clickStep);
            return;
        }
        const dx = event.clientX - drag.x;
        const distance = Math.abs(dx);
        const first = drag.samples[0];
        const elapsed = Math.min(100, event.timeStamp - first.time);
        const recent = (event.clientX - first.x) * Math.sign(dx);
        const flick = distance >= 20 && recent >= 12 && recent > elapsed * 0.55;
        const step = distance >= drag.width * 0.15 || flick ? -Math.sign(dx) : 0;
        if (!drag.preview) {
            clearDrag();
            if (step) move(step);
            return;
        }
        // 놓은 순간의 사진 크기와 위치에서 목표 지점까지 기존 가속도로 이어간다.
        const preview = drag.preview;
        drag.preview = null;
        clearDrag();
        const animations = preview.map(({ animation, home, end }) => {
            const image = animation.effect.target;
            const target = step ? end : home;
            const start = { ...frame(image), zIndex: target.zIndex, opacity: getComputedStyle(image).opacity };
            animation.effect.setKeyframes([start, target]);
            animation.effect.updateTiming(timing(step));
            animation.currentTime = 0;
            animation.play();
            return animation;
        });
        render(current + step);
        animations.forEach(animation => { animation.effect.target.closest('figure').hidden = false; });
        playMotion(animations, step);
    }

    panel.addEventListener('pointerdown', startDrag);
    panel.addEventListener('pointermove', trackDrag);
    // 두 번째 손가락이 사진 밖에 닿아도 스와이프를 취소하고 확대를 허용한다.
    window.addEventListener('pointerdown', event => {
        if (event.pointerType === 'touch' && !event.isPrimary) clearDrag();
    }, true);
    panel.addEventListener('pointerup', endDrag);
    for (const type of ['pointercancel', 'lostpointercapture']) {
        panel.addEventListener(type, event => {
            if (drag?.id === event.pointerId) clearDrag();
        });
    }
    window.addEventListener('blur', clearDrag);

    // 드래그 미리보기 중에는 번호를 유지하고 확정된 객실만 진행 바에 반영한다.
    function updatePagination() {
        const number = current + 1;
        page.textContent = String(number).padStart(2, '0');
        track.style.setProperty('--current', number);
    }

    // 양 끝에서도 같은 세 위치를 순환한다. 화면 밖의 객실은 노출하지 않는다.
    function render(index) {
        const previous = current;
        current = (index + count) % count;
        updatePagination();
        items.forEach((item, i) => {
            const offset = (i - current + count) % count;
            item.hidden = offset > 1 && offset < count - 1;
            // 좌우 사진은 시각적 미리보기로만 남기고 중앙 객실의 대체 텍스트만 제공한다.
            images[i].setAttribute('aria-hidden', String(offset !== 0));
            item.classList.toggle('rooms__item--previous', offset === count - 1);
            item.classList.toggle('rooms__item--current', offset === 0);
            item.classList.toggle('rooms__item--next', offset === 1);
        });
        if (current !== previous && !panel.hidden) announce(panel);
    }

    // 기기별 CSS에서 정한 실제 사진 위치와 크기를 이동 기준으로 사용한다.
    function frame(image) {
        const box = image.getBoundingClientRect();
        const origin = panel.getBoundingClientRect();
        return {
            transform: `translate(${box.left - origin.left}px, ${box.top - origin.top}px)`,
            width: `${box.width}px`,
            height: `${box.height}px`,
        };
    }

    function finishMotion() {
        pendingStep = 0;
        clearDrag();
        stopMotion();
    }

    function stopMotion() {
        if (!motion) return;
        motion.forEach(animation => animation.cancel());
        motion = null;
        panel.classList.remove('is-moving');
        panel.style.removeProperty('--photo-height');
        render(current);
    }

    // 이동 중에는 사진 영역 높이를 고정하고, object-fit으로 원본 비율을 유지한다.
    function move(step) {
        if (motion || drag || panel.hidden) return;
        if (reducedMotion.matches) {
            return render(current + step);
        }

        const before = images.map((image, i) => items[i].hidden ? null : frame(image));
        render(current + step);
        const after = images.map((image, i) => items[i].hidden ? null : frame(image));
        panel.style.setProperty('--photo-height', after[current].height);
        panel.classList.add('is-moving');
        const animations = [];
        images.forEach((image, i) => {
            const start = before[i];
            const end = after[i];
            if (!start && !end) return;
            // 가장자리에서 사라지는 사진은 이동이 끝날 때까지 잠시 유지한다.
            items[i].hidden = false;
            const frames = [
                start || { ...end, opacity: 0, translate: `${step * 20}%` },
                end || { ...start, opacity: 0, translate: `${-step * 20}%` },
            ];
            // 중앙으로 들어오는 사진과 빠져나가는 사진을 양쪽 배경보다 앞에 놓는다.
            if (step && start && end) {
                for (const frame of frames) frame.zIndex = i === current ? 2 : 1;
            }
            animations.push(image.animate(frames, timing(step)));
        });
        playMotion(animations, step);
    }

    function timing(step) {
        return { duration: step ? 500 : 200, easing: 'cubic-bezier(.25,.75,.25,1)', fill: 'both' };
    }

    async function playMotion(animations, step) {
        if (step) animations.push(items[current].querySelector('figcaption').animate(
            [{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' }
        ));
        motion = animations;
        await Promise.allSettled(animations.map(animation => animation.finished));
        if (motion !== animations) return;
        stopMotion();
        const nextStep = pendingStep;
        pendingStep = 0;
        if (nextStep && !drag) move(nextStep);
    }

    // 전환 중에는 마지막으로 누른 방향만 한 번 더 이동한다.
    function requestMove(step) {
        if (drag || panel.hidden) return;
        if (motion) pendingStep = step;
        else move(step);
    }

    // 객실 탭 전환과 구분해 갤러리와 이동 버튼에서만 방향키로 슬라이드를 바꾼다.
    panel.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        requestMove(event.key === 'ArrowLeft' ? -1 : 1);
    });

    render(0);
    for (const button of panel.querySelectorAll('.rooms__arrow')) {
        const step = button.classList.contains('rooms__arrow--next') ? 1 : -1;
        button.addEventListener('click', () => requestMove(step));
        button.disabled = false;
    }
    window.addEventListener('resize', finishMotion);
    reducedMotion.addEventListener('change', finishMotion);
    return () => {
        finishMotion();
        render(0);
    };
}

function initRooms(root) {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
    const status = root.querySelector('.rooms__status');
    // 포커스를 옮기지 않고 활성 객실의 이름과 순서를 한 번에 안내한다.
    function announce(panel) {
        const name = panel.querySelector('.rooms__item--current h3').textContent.trim();
        const number = Number(panel.querySelector('.rooms__current').textContent);
        const total = Number(panel.querySelector('.rooms__total').textContent);
        status.textContent = `${name}, 전체 ${total}개 객실 중 ${number}번째`;
    }
    const reset = panels.map(panel => initGallery(panel, announce));
    let current = tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true');

    // 선택 상태와 노출 영역을 즉시 맞춰 연속 입력 시에도 마지막 선택만 표시한다.
    function selectTab(index) {
        if (index === current) return;
        panels[current].hidden = true;
        reset[current]();
        tabs.forEach((tab, i) => {
            const selected = i === index;
            tab.tabIndex = selected ? 0 : -1;
            tab.setAttribute('aria-selected', String(selected));
            panels[i].hidden = !selected;
            panels[i].classList.toggle('is-selected', selected);
        });
        current = index;
        announce(panels[current]);
    }

    // 좌우 방향키는 양 끝에서 순환한다. Enter와 Space는 버튼 기본 클릭을 사용한다.
    function navigate(event, index) {
        const targets = {
            ArrowLeft: (index + tabs.length - 1) % tabs.length,
            ArrowRight: (index + 1) % tabs.length,
            Home: 0,
            End: tabs.length - 1,
        };
        const next = targets[event.key];
        if (!Number.isInteger(next)) return;
        event.preventDefault();
        selectTab(next);
        tabs[next].focus({ preventScroll: true });
    }

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => selectTab(index));
        tab.addEventListener('keydown', event => navigate(event, index));
        tab.disabled = false;
    });
}
