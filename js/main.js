import { initHeader } from './header.js';
import { initBooking } from './booking.js';

const header = document.querySelector('.header');
if (header) initHeader(header);

const panel = document.querySelector('#booking');
if (panel) initBooking(panel);

let topFrame;

// 이동 거리에 관계없이 최대 350ms 동안 감속하고 직접 스크롤하면 중단한다.
function scrollToTop() {
    cancelAnimationFrame(topFrame);
    const start = window.scrollY;
    const duration = Math.min(350, Math.sqrt(start) * 12);
    if (start <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
    }

    const started = performance.now();
    let previous = start;
    function step(now) {
        if (window.scrollY !== previous) return;
        const progress = Math.min(1, Math.max(0, now - started) / duration);
        window.scrollTo({ top: start * (1 - progress) ** 3, behavior: 'instant' });
        previous = window.scrollY;
        if (progress < 1) topFrame = requestAnimationFrame(step);
    }
    topFrame = requestAnimationFrame(step);
}

document.querySelector('.back-to-top')?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    scrollToTop();
    document.querySelector('.header__logo a')?.focus({ preventScroll: true });
});
