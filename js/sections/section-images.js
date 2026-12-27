'use strict';

// Experience는 사진별로, 순환 슬라이드는 첫 이동에 대비해 목록 단위로 준비한다.
function initSectionImages() {
    const groups = document.querySelectorAll('.experience__media, .offers__viewport');

    function loadImages(group) {
        for (const image of group.querySelectorAll('img[data-src]')) {
            // 반응형 후보를 먼저 지정해 기본 이미지의 중복 요청을 피한다.
            if (image.dataset.srcset) image.srcset = image.dataset.srcset;
            image.src = image.dataset.src;
            image.removeAttribute('data-srcset');
            image.removeAttribute('data-src');
        }
    }

    if (!('IntersectionObserver' in window)) {
        groups.forEach(loadImages);
        return;
    }

    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            loadImages(entry.target);
            observer.unobserve(entry.target);
        }
    }, { rootMargin: '600px 0px' });

    groups.forEach(group => observer.observe(group));
}

initSectionImages();
