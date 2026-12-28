'use strict';

// 터치 후 자동으로 이동한 초점은 유지하고, 키보드를 쓰면 즉시 테두리를 복원한다.
document.addEventListener('pointerdown', event => {
    document.documentElement.classList.toggle('is-touch-input', event.pointerType === 'touch');
}, true);
document.addEventListener('keydown', () => {
    document.documentElement.classList.remove('is-touch-input');
}, true);

// 일반 스크립트와 ES 모듈이 같은 화면 기준을 사용하도록 먼저 불러온다.
const hotelUI = Object.freeze({
    mobile: matchMedia('(width < 768px)'),
    desktop: matchMedia('(width > 1024px)'),
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)'),
    canHover: matchMedia('(any-hover: hover) and (any-pointer: fine)'),

    // 취소된 애니메이션도 대기에서 제외하지 않고, 모두 종료된 뒤 각 기능의 후속 처리를 이어간다.
    waitForAnimations(animations) {
        return Promise.allSettled(animations.map(animation => animation.finished));
    },
});

// 슬라이드별 포인터 캡처와 화면 전환은 각 섹션에서 처리한다.
const sliderInput = Object.freeze({
    start(event) {
        const { pointerId: id, clientX: x, clientY: y, timeStamp: time } = event;
        return { id, x, y, samples: [{ x, time }] };
    },

    // 8px 미만의 흔들림은 무시하고 세로 움직임은 페이지 스크롤에 맡긴다.
    axis(drag, event) {
        const dx = Math.abs(event.clientX - drag.x);
        const dy = Math.abs(event.clientY - drag.y);
        if (Math.max(dx, dy) < 8) return null;
        return dy >= dx ? 'vertical' : 'horizontal';
    },

    // 최근 100ms를 기록한다. 멈췄다가 다시 움직이면 직전 한 프레임부터 계산한다.
    record({ samples }, event, { resetOnRelease = false } = {}) {
        const time = event.timeStamp;
        const last = samples[samples.length - 1];
        if ((event.type === 'pointermove' || resetOnRelease) && time - last.time > 100) {
            samples.length = 0;
            samples.push({ x: last.x, time: time - 16 });
        }
        while (samples[1]?.time <= time - 100) samples.shift();
        samples.push({ x: event.clientX, time });
    },

    // 너비의 15% 이상 이동하거나 빠르게 튕긴 경우에만 한 칸 이동한다.
    step(drag, event, width, { minFlick = 0, maxElapsed = Infinity } = {}) {
        const dx = event.clientX - drag.x;
        const first = drag.samples[0];
        const elapsed = Math.min(maxElapsed, event.timeStamp - first.time);
        const recent = (event.clientX - first.x) * Math.sign(dx);
        const flick = Math.abs(dx) >= minFlick && recent >= 12 && recent > elapsed * 0.55;
        return Math.abs(dx) >= width * 0.15 || flick ? -Math.sign(dx) : 0;
    },

    // 좌우 방향키만 처리해 Tab, Enter 및 브라우저 단축키를 유지한다.
    bindArrows(element, move) {
        element.addEventListener('keydown', event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            move(event.key === 'ArrowLeft' ? -1 : 1);
        });
    },
});
