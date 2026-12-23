import { getToday } from '../utils.js';
import { addMonths, getMonthStart } from './dates.js';
import { renderCalendar, renderSelection } from './render.js';
import { selectDate } from './selection.js';

export function initMobileCalendar(calendar, onApply) {
    const prev = calendar.querySelector('.calendar__prev');
    const next = calendar.querySelector('.calendar__next');
    const months = calendar.querySelector('[data-months]');
    let visibleMonth;
    let draft;

    // 표시할 월만 바꿔 다른 달로 넘어가도 선택 중인 날짜를 유지한다.
    function showMonth(month) {
        const currentMonth = getMonthStart(getToday());
        visibleMonth = month < currentMonth ? currentMonth : month;
        renderCalendar(calendar, draft, 1, visibleMonth);
        prev.disabled = visibleMonth === currentMonth;
        next.disabled = visibleMonth === '9999-12-01';
    }

    // 달력에 들어올 때마다 확정된 일정에서 새로 시작한다.
    function begin({ checkIn, checkOut }) {
        draft = { checkIn, checkOut };
        showMonth(getMonthStart(checkIn));
    }

    prev.addEventListener('click', () => showMonth(addMonths(visibleMonth, -1)));
    next.addEventListener('click', () => showMonth(addMonths(visibleMonth, 1)));

    // 현재 보고 있는 달은 유지하고 달력에서 선택한 날짜만 지운다.
    calendar.querySelector('.calendar__reset').addEventListener('click', () => {
        draft = { checkIn: null, checkOut: null };
        renderSelection(calendar, draft);
        months.querySelector('[data-date]:enabled')?.focus({ preventScroll: true });
    });
    calendar.querySelector('.calendar__apply').addEventListener('click', () => onApply(draft));

    // 월 이동으로 날짜 버튼이 교체되므로 상위 요소에서 날짜 선택을 처리한다.
    months.addEventListener('click', event => {
        const day = event.target.closest('[data-date]');
        if (!day || day.disabled) return;
        draft = selectDate(draft, day.dataset.date);
        renderSelection(calendar, draft);
    });

    return { begin };
}
