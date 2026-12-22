import { renderCalendar } from './render.js';

export function initCalendar(calendar, state) {
    const desktop = window.matchMedia('(width > 1024px)');

    // 화면 경계를 넘을 때만 월 개수를 바꾼다. 예약 확정값은 변경하지 않는다.
    function refresh() {
        renderCalendar(calendar, state.current, desktop.matches ? 2 : 1);
    }

    refresh();
    desktop.addEventListener('change', refresh);
}
