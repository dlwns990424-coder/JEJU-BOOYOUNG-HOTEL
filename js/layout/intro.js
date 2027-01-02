// 탭 세션의 첫 방문에만 표시하고, 저장소 접근이 제한되면 본문을 바로 보여 준다.
(() => {
    const intro = document.querySelector('.intro');
    const key = 'booyoung-jeju:intro-seen';
    try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, '1');
    } catch {
        return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || location.hash) return;

    intro.hidden = false;
    const skip = () => intro.remove();
    window.addEventListener('keydown', skip, { once: true });

    // 첫 화면의 이미지와 폰트만 기다리며, 느린 연결에서도 본문 진입을 보장한다.
    const ready = Promise.allSettled([
        document.querySelector('.main-visual__media img').decode(),
        document.fonts.load('400 80px "Cormorant Garamond"'),
        document.fonts.load('500 16px "Jeju Sans"'),
        ...intro.getAnimations({ subtree: true }).map(animation => animation.finished),
    ]);
    const limit = new Promise(resolve => setTimeout(resolve, 3000));
    Promise.race([ready, limit]).then(() => {
        window.removeEventListener('keydown', skip);
        intro.classList.add('is-leaving');
        Promise.allSettled(intro.getAnimations().map(animation => animation.finished)).then(skip);
    });
})();
