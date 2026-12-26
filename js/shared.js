'use strict';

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
