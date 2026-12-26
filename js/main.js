import { initHeader } from './header.js';
import { initBooking } from './booking.js';

const header = document.querySelector('.header');
if (header) initHeader(header);

const panel = document.querySelector('#booking');
if (panel) initBooking(panel);

// 푸터 위 12px을 확보하되 낮은 화면에서는 헤더 아래 12px에서 멈춘다.
function initFloatingActions(actions, footer) {
    let frame = null;

    function updatePosition() {
        frame = null;
        const visibleHeight = window.innerHeight - footer.getBoundingClientRect().top;
        const limit = window.innerHeight - (header?.offsetHeight ?? 0) - actions.offsetHeight - 12;
        const clearance = Math.max(0, Math.min(visibleHeight + 12, limit));
        actions.style.setProperty('--footer-clearance', clearance + 'px');
    }

    // 스크롤과 콘텐츠 높이 변경이 겹쳐도 프레임마다 한 번만 계산한다.
    function scheduleUpdate() {
        if (frame === null) frame = requestAnimationFrame(updatePosition);
    }

    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(document.querySelector('main'));
    observer.observe(footer);
    observer.observe(actions);
    if (header) observer.observe(header);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('pageshow', scheduleUpdate);
    updatePosition();
}

const actions = document.querySelector('.floating-actions');
const footer = document.querySelector('.footer');
if (actions && footer) initFloatingActions(actions, footer);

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
