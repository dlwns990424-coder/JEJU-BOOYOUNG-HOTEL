'use strict';

function initOffers(list) {
    const items = list.querySelectorAll('.offers__item');
    if (!items.length) return;

    // 상품 번호는 1부터 시작하고 전체 개수는 실제 마크업에서 읽는다.
    list.dataset.current = '1';
    list.dataset.total = String(items.length);

    // 카드 시작점 사이의 거리로 반응형 너비와 간격을 소수점까지 함께 측정한다.
    function measureStep() {
        const step = items.length > 1
            ? items[1].getBoundingClientRect().left - items[0].getBoundingClientRect().left
            : 0;
        list.style.setProperty('--offer-step', `${step}px`);
    }

    measureStep();
    const observer = new ResizeObserver(measureStep);
    observer.observe(list);
    observer.observe(items[0]);
}

document.querySelectorAll('.offers__list').forEach(initOffers);
