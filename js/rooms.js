function initGallery(panel) {
    const items = [...panel.querySelectorAll('.rooms__item')];
    const images = items.map(item => item.querySelector('img'));
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const count = items.length;
    let current = 0;
    let motion = null;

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
        if (!motion) return;
        motion.forEach(animation => animation.cancel());
        motion = null;
        panel.classList.remove('is-moving');
        panel.style.removeProperty('--photo-height');
        render(current);
    }

    // 이동 중에는 사진 영역 높이를 고정하고, object-fit으로 원본 비율을 유지한다.
    async function move(step) {
        if (motion || panel.hidden) return;
        if (reducedMotion.matches) return render(current + step);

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
            if (start && end) {
                for (const frame of frames) frame.zIndex = i === current ? 2 : 1;
            }
            animations.push(image.animate(frames, {
                duration: 500, easing: 'cubic-bezier(.25,.75,.25,1)', fill: 'both',
            }));
        });
        animations.push(items[current].querySelector('figcaption').animate(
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
