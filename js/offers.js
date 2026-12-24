'use strict';

function initOffers(list) {
    const items = [...list.querySelectorAll('.offers__item')];
    if (!items.length) return;

    // 상품 번호는 1부터 시작하고 전체 개수는 실제 마크업에서 읽는다.
    list.dataset.current = '1';
    list.dataset.total = String(items.length);
    if (items.length < 2) return;

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let distance = 0;
    let motion = null;
    let pendingStep = 0;

    // 카드 시작점 사이의 거리로 반응형 너비와 간격을 소수점까지 함께 측정한다.
    function measureStep() {
        const [first, second] = list.children;
        const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
        if (step === distance) return;
        distance = step;
        list.style.setProperty('--offer-step', `${step}px`);
        // 화면 너비가 달라지면 이전 거리로 진행하던 전환을 즉시 마무리한다.
        motion?.finish();
    }

    // 이전 이동은 마지막 카드를 먼저 앞에 놓고, 다음 이동은 전환 후 첫 카드를 뒤로 보낸다.
    function move(step) {
        if (motion) {
            pendingStep = step;
            return;
        }
        if (step < 0) list.prepend(list.lastElementChild);
        if (reducedMotion.matches || !distance) {
            complete(step);
            return;
        }

        const positions = ['0px', 'calc(-1 * var(--offer-step))'];
        motion = list.animate({ translate: step > 0 ? positions : positions.reverse() }, {
            duration: 500,
            easing: 'cubic-bezier(.25,.75,.25,1)',
            fill: 'both',
        });
        motion.finished.then(() => complete(step));
    }

    // 복제 없이 원래 상품 번호를 유지하고 연속 클릭은 마지막 방향 한 번만 반영한다.
    function complete(step) {
        if (step > 0) list.append(list.firstElementChild);
        motion?.cancel();
        motion = null;
        list.dataset.current = String(items.indexOf(list.firstElementChild) + 1);
        const next = pendingStep;
        pendingStep = 0;
        if (next) move(next);
    }

    measureStep();
    const observer = new ResizeObserver(measureStep);
    observer.observe(list);
    observer.observe(items[0]);
    reducedMotion.addEventListener('change', () => motion?.finish());

    for (const button of list.closest('.offers').querySelectorAll('.offers__arrow')) {
        const step = button.classList.contains('offers__arrow--next') ? 1 : -1;
        button.addEventListener('click', () => move(step));
        button.disabled = false;
    }
}

document.querySelectorAll('.offers__list').forEach(initOffers);
