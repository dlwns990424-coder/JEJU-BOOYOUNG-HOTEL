import { renderCalendar, renderSelection, renderPreview } from './render.js';
import { selectDate, getPreviewRange } from './selection.js';
import { addMonths, getMonthStart } from './dates.js';
import { getToday } from '../utils.js';
import { initDayFocus } from './focus.js';

// 각 달력은 독립적인 임시 날짜를 사용하고 적용할 때만 예약 패널에 전달한다.
export function initCalendar(calendar, { onApply, isSheet = false }) {
    const prev = calendar.querySelector('.calendar__prev');
    const next = calendar.querySelector('.calendar__next');
    const months = calendar.querySelector('[data-months]');
    const monthCount = () => !isSheet && hotelUI.desktop.matches ? 2 : 1;
    let draft;
    let hoverDate = null;
    let visibleMonth;

    const clearPreview = isSheet ? undefined : () => preview(null);
    const { setTabStop, findDay, focusDay } = initDayFocus(months, changeMonth, clearPreview);

    // 월을 다시 그린 뒤 선택 가능한 날짜 한 칸만 Tab 순서에 둔다.
    function refresh(preferredDate = draft.checkIn) {
        const currentMonth = getMonthStart(getToday());
        if (visibleMonth < currentMonth) visibleMonth = currentMonth;
        hoverDate = null;
        renderCalendar(calendar, draft, monthCount(), visibleMonth);
        setTabStop(findDay(preferredDate) ?? months.querySelector('[data-date]:enabled'));
        const focused = document.activeElement;
        prev.disabled = visibleMonth === currentMonth;
        if (isSheet) next.disabled = visibleMonth === '9999-12-01';
        if (focused === prev && prev.disabled) next.focus();
        if (focused === next && next.disabled) prev.focus();
    }

    function changeMonth(offset) {
        visibleMonth = addMonths(visibleMonth, offset);
        refresh();
    }

    // 매번 확정된 날짜로 시작해 이전에 취소한 선택이 남지 않도록 한다.
    function begin({ checkIn, checkOut }) {
        draft = { checkIn, checkOut };
        visibleMonth = getMonthStart(checkIn);
        refresh();
        if (isSheet) return;
        calendar.scrollTop = 0;
        const body = calendar.querySelector('.calendar__body');
        body.scrollTop = 0;
        // 낮은 화면에서는 첫 날짜로 자동 스크롤해 월 제목을 가리지 않도록 한다.
        if (body.scrollHeight > body.clientHeight || calendar.scrollHeight > calendar.clientHeight) {
            calendar.querySelector('.calendar__close').focus({ preventScroll: true });
        } else {
            focusDay(months.querySelector('[tabindex="0"]'));
        }
    }

    // 월 이동이나 초기화는 확정된 예약 조건에 영향을 주지 않는다.
    function updateSelection(dates) {
        draft = dates;
        hoverDate = null;
        renderSelection(calendar, draft);
    }

    prev.addEventListener('click', () => changeMonth(-1));
    next.addEventListener('click', () => changeMonth(1));
    calendar.querySelector('.calendar__reset').addEventListener('click', () => {
        updateSelection({ checkIn: null, checkOut: null });
        focusDay(months.querySelector('[data-date]:enabled'));
    });
    calendar.querySelector('.calendar__apply').addEventListener('click', () => onApply(draft));

    // 월 이동으로 날짜 버튼이 교체되어도 상위 요소의 이벤트는 유지된다.
    months.addEventListener('click', event => {
        const day = event.target.closest('button[data-date]:enabled');
        if (!day || (!isSheet && !calendar.open)) return;
        setTabStop(day);
        updateSelection(selectDate(draft, day.dataset.date));
    });

    if (isSheet) return { begin };

    // 포인터가 빈칸이나 달력 밖으로 이동하면 예상 범위만 지운다.
    function preview(date) {
        const range = getPreviewRange(draft, date);
        const end = range?.checkOut ?? null;
        if (hoverDate === end) return;
        hoverDate = end;
        renderPreview(months, range);
    }

    months.addEventListener('pointerover', event => {
        if (!calendar.open || event.pointerType !== 'mouse' || !hotelUI.canHover.matches) return;
        preview(event.target.closest('button[data-date]:enabled')?.dataset.date);
    });
    months.addEventListener('pointerleave', () => preview(null));

    // PC와 태블릿 전환 시 현재 보고 있는 날짜와 키보드 초점을 유지한다.
    function updateLayout() {
        if (!calendar.open || hotelUI.mobile.matches) return;
        const focused = document.activeElement;
        const date = focused.dataset.date;
        if (calendar.querySelectorAll('.calendar__month').length !== monthCount()) {
            if (date && monthCount() === 1) visibleMonth = getMonthStart(date);
            refresh(date);
        }
        if (date && focused !== document.activeElement) focusDay(findDay(date));
    }

    window.addEventListener('resize', updateLayout);
    return { begin };
}
