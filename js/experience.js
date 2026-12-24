'use strict';

function initExperience() {
    const pending = new Set(document.querySelectorAll('.experience__media, .experience__title'));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (!pending.size || reduced.matches || !('IntersectionObserver' in window)) return;

    let observer;

    // 제목은 원래 위치에서 감지하고 설명과 버튼까지 한 번에 시작한다.
    function reveal(target) {
        if (!pending.delete(target)) return;
        if (target.matches('.experience__title')) {
            target.closest('.experience__item').classList.replace('is-waiting', 'is-entering');
        } else {
            target.classList.add('is-revealed');
        }
        observer.unobserve(target);
        if (!pending.size) {
            observer.disconnect();
            window.removeEventListener('resize', observe);
            reduced.removeEventListener('change', showAll);
        }
    }

    function showAll() {
        pending.forEach(reveal);
    }

    // 사진과 제목을 각각 화면 높이의 90% 지점에서 한 번씩 공개한다.
    function observe() {
        observer?.disconnect();
        observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) reveal(entry.target);
            }
        }, { rootMargin: `0px 0px -${Math.round(innerHeight * 0.1)}px 0px` });
        pending.forEach(target => observer.observe(target));
    }

    observe();
    pending.forEach(target => {
        if (target.matches('.experience__title')) {
            target.closest('.experience__item').classList.add('is-waiting');
        } else {
            target.classList.add('is-covered');
        }
    });
    window.addEventListener('resize', observe);
    reduced.addEventListener('change', showAll);
}

initExperience();
