'use strict';

function initExperience() {
    const textSelector = '.experience__title, .experience__description, .button--underline';
    const pending = new Set(document.querySelectorAll('.experience__media, .experience__item'));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (!pending.size || reduced.matches || !('IntersectionObserver' in window)) return;

    let observer;

    // 사진은 개별 감지하고, 텍스트는 제목을 건너뛰어도 설명이나 버튼에서 감지한다.
    function targets(group) {
        return group.matches('.experience__media') ? [group] : group.querySelectorAll(textSelector);
    }

    // 같은 항목의 여러 요소가 동시에 진입해도 한 번만 재생하고 감지를 함께 종료한다.
    function reveal(target) {
        const group = target.closest('.experience__media, .experience__item');
        if (!pending.delete(group)) return;
        if (group.matches('.experience__item')) {
            group.classList.replace('is-waiting', 'is-entering');
        } else {
            group.classList.add('is-revealed');
        }
        targets(group).forEach(element => observer.unobserve(element));
        if (!pending.size) {
            observer.disconnect();
            window.removeEventListener('resize', observe);
            reduced.removeEventListener('change', showAll);
        }
    }

    function showAll() {
        pending.forEach(reveal);
    }

    // 화면 크기가 바뀌어도 사진과 텍스트의 등장 기준을 화면 높이의 90%로 유지한다.
    function observe() {
        observer?.disconnect();
        observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) reveal(entry.target);
            }
        }, { rootMargin: `0px 0px -${Math.round(innerHeight * 0.1)}px 0px` });
        pending.forEach(group => targets(group).forEach(element => observer.observe(element)));
    }

    observe();
    pending.forEach(group => {
        group.classList.add(group.matches('.experience__item') ? 'is-waiting' : 'is-covered');
    });
    window.addEventListener('resize', observe);
    reduced.addEventListener('change', showAll);
}

initExperience();
