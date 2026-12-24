function initGallery(panel) {
    const items = [...panel.querySelectorAll('.rooms__item')];
    const images = items.map(item => item.querySelector('img'));
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const count = items.length;
    let current = 0;
    let motion = null;
    const desktop = matchMedia('(width > 1024px)');
    let drag = null;

    // 포인터가 사진 밖으로 나가도 놓는 순간까지 추적한다.
    function startDrag(event) {
        const touch = event.pointerType === 'touch';
        if (!touch && (event.pointerType !== 'mouse' || !desktop.matches)) return;
        if (motion || drag || !event.isPrimary || event.button !== 0 || !images.includes(event.target)) return;
        if (!touch) event.preventDefault();
        panel.setPointerCapture(event.pointerId);
        drag = {
            id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp,
            horizontal: !touch,
            width: images[current].getBoundingClientRect().width,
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
        drag.preview.forEach(animation => animation.cancel());
        drag.preview = null;
        panel.classList.remove('is-moving');
        panel.style.removeProperty('--photo-height');
        render(current);
    }

    // 손가락의 작은 흔들림은 무시하고 세로 이동은 브라우저 스크롤에 맡긴다.
    function trackDrag(event) {
        if (drag?.id !== event.pointerId) return;
        if (!drag.horizontal) {
            const dx = Math.abs(event.clientX - drag.x);
            const dy = Math.abs(event.clientY - drag.y);
            if (Math.max(dx, dy) < 8) return;
            if (dy >= dx) return clearDrag();
            drag.horizontal = true;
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
            drag.preview = [-1, 0, 1, 2].map((offset, i) => {
                const id = index(offset);
                items[id].hidden = false;
                const zIndex = offset === 0 ? 2 : offset === 1 ? 1 : 0;
                const frames = [slots[i + 1], slots[i]].map(slot => ({ ...slot, zIndex }));
                const animation = images[id].animate(frames, { duration: 1000, fill: 'both' });
                animation.pause();
                return animation;
            });
        }
        // 시간 대신 포인터 이동 거리로 애니메이션 진행률을 제어한다.
        const travel = (panel.clientWidth + drag.width) / 4;
        const progress = Math.min(1, Math.abs(dx) / travel);
        drag.preview?.forEach(animation => { animation.currentTime = progress * 1000; });
    }

    // 중앙 사진의 15% 이상 끌거나 짧고 빠르게 넘기면 한 칸만 이동한다.
    function endDrag(event) {
        if (drag?.id !== event.pointerId) return;
        if (!drag.horizontal) return clearDrag();
        const dx = event.clientX - drag.x;
        const distance = Math.abs(dx);
        const flick = distance >= 20 && distance > (event.timeStamp - drag.time) * 0.55;
        previewDrag(event);
        const step = distance >= drag.width * 0.15 || flick ? -Math.sign(dx) : 0;
        if (!drag.preview) {
            clearDrag();
            if (step) move(step);
            return;
        }
        // 놓은 순간의 사진 크기와 위치에서 목표 지점까지 기존 가속도로 이어간다.
        const animations = drag.preview;
        drag.preview = null;
        clearDrag();
        animations.forEach(animation => {
            const image = animation.effect.target;
            const target = animation.effect.getKeyframes()[step ? 1 : 0];
            const { transform, width, height, zIndex } = target;
            animation.effect.setKeyframes([{ ...frame(image), zIndex }, { transform, width, height, zIndex }]);
            animation.effect.updateTiming(timing(step));
            animation.currentTime = 0;
            animation.play();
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

    // 양 끝에서도 같은 세 위치를 순환한다. 화면 밖의 객실은 노출하지 않는다.
    function render(index) {
        current = (index + count) % count;
        items.forEach((item, i) => {
            const offset = (i - current + count) % count;
            item.hidden = offset > 1 && offset < count - 1;
            item.classList.toggle('rooms__item--previous', offset === count - 1);
            item.classList.toggle('rooms__item--current', offset === 0);
            item.classList.toggle('rooms__item--next', offset === 1);
        });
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
        clearDrag();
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
        if (motion === animations) finishMotion();
    }

    for (const button of panel.querySelectorAll('.rooms__arrow')) {
        const step = button.classList.contains('rooms__arrow--next') ? 1 : -1;
        button.addEventListener('click', () => move(step));
        button.disabled = false;
    }
    window.addEventListener('resize', finishMotion);
    reducedMotion.addEventListener('change', finishMotion);
    return () => {
        finishMotion();
        render(0);
    };
}

export function initRooms(root) {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
    const reset = panels.map(initGallery);
    let current = tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true');

    // 선택 상태와 노출 영역을 즉시 맞춰 연속 입력 시에도 마지막 선택만 표시한다.
    function selectTab(index) {
        if (index === current) return;
        reset[current]();
        tabs.forEach((tab, i) => {
            const selected = i === index;
            tab.tabIndex = selected ? 0 : -1;
            tab.setAttribute('aria-selected', String(selected));
            panels[i].hidden = !selected;
            panels[i].classList.toggle('is-selected', selected);
        });
        current = index;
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
