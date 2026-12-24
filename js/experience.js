'use strict';

function initExperience() {
    const pending = new Set(document.querySelectorAll('.experience__media'));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (!pending.size || reduced.matches || !('IntersectionObserver' in window)) return;

    let observer;

    // 한 번 공개한 사진은 다시 가리지 않고, 모든 사진이 보이면 감시를 종료한다.
    function reveal(media) {
        media.classList.add('is-revealed');
        observer.unobserve(media);
        pending.delete(media);
        if (!pending.size) {
            observer.disconnect();
            window.removeEventListener('resize', observe);
            reduced.removeEventListener('change', showAll);
        }
    }

    function showAll() {
        pending.forEach(reveal);
    }

    // rootMargin의 백분율은 너비 기준이므로 화면 높이의 10%를 px로 계산한다.
    function observe() {
        observer?.disconnect();
        observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) reveal(entry.target);
            }
        }, { rootMargin: `0px 0px -${Math.round(innerHeight * 0.1)}px 0px` });
        pending.forEach(media => observer.observe(media));
    }

    observe();
    pending.forEach(media => media.classList.add('is-covered'));
    window.addEventListener('resize', observe);
    reduced.addEventListener('change', showAll);
}

initExperience();
