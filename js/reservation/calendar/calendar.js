import { renderCalendar, renderSelection, renderPreview } from './render.js';
import { selectDate, getPreviewRange } from './selection.js';
import { addMonths, getMonthStart } from './dates.js';
import { getToday } from '../utils.js';

export function initCalendar(root, state, { open, apply, cancel }) {
    const calendar = root.querySelector('[data-calendar]');
    const trigger = root.querySelector('[aria-controls="stay-calendar"]');
    const prev = calendar.querySelector('.calendar__prev');
    const next = calendar.querySelector('.calendar__next');
    const header = document.querySelector('.header');
    const desktop = window.matchMedia('(width > 1024px)');
    const mobile = window.matchMedia('(width < 768px)');
    const months = calendar.querySelector('[data-months]');
    const canHover = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
    let draft;
    let hoverDate = null;
    let visibleMonth;

    // 태블릿이거나 헤더와 예약 바 사이에 달력과 여백이 들어가지 않으면 모달로 연다.
    function needsModal() {
        const headerBottom = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
        const space = root.getBoundingClientRect().top - headerBottom;
        return !desktop.matches || space < 524 + 16;
    }

    // 첫 달이 한국 기준 현재 월보다 앞서지 않도록 한다.
    function refresh() {
        const currentMonth = getMonthStart(getToday());
        if (visibleMonth < currentMonth) visibleMonth = currentMonth;
        const count = desktop.matches ? 2 : 1;
        hoverDate = null;
        renderCalendar(calendar, draft, count, visibleMonth);
        const moveFocus = document.activeElement === prev && visibleMonth === currentMonth;
        prev.disabled = visibleMonth === currentMonth;
        if (moveFocus) next.focus();
    }

    // 한 번에 한 달씩 이동한다. 예약 날짜와 숙박 일수는 바꾸지 않는다.
    function changeMonth(offset) {
        visibleMonth = addMonths(visibleMonth, offset);
        refresh();
    }

    trigger.addEventListener('click', () => {
        if (calendar.open) {
            cancel();
            return;
        }
        visibleMonth = getMonthStart(state.current.checkIn);
        const modal = needsModal();
        // 닫힘 전환이 끝날 때까지 모달의 중앙 위치를 유지한다.
        calendar.classList.toggle('is-modal', modal);
        draft = open(trigger, calendar, modal);
        refresh();
    });

    // 현재 보고 있는 월과 예약 바는 유지하고 달력 안의 날짜만 비운다.
    function resetSelection() {
        draft.checkIn = null;
        draft.checkOut = null;
        hoverDate = null;
        renderSelection(calendar, draft);
        // 초기화 버튼이 비활성화되므로 다음 선택을 시작할 날짜로 이동한다.
        months.querySelector('[data-date]:enabled')?.focus();
    }

    calendar.querySelector('.calendar__reset').addEventListener('click', resetSelection);
    // 공통 적용 함수가 예약 바를 갱신하고 달력을 닫은 뒤 포커스를 돌려준다.
    calendar.querySelector('.calendar__apply').addEventListener('click', apply);

    // 월 이동으로 날짜 버튼이 교체되어도 상위 요소의 이벤트는 유지된다.
    months.addEventListener('click', event => {
        const button = event.target.closest('button[data-date]:enabled');
        if (!button || !calendar.open) return;
        Object.assign(draft, selectDate(draft, button.dataset.date));
        hoverDate = null;
        renderSelection(calendar, draft);
    });

    // 포인터가 빈칸이나 달력 밖으로 이동하면 예상 범위만 지운다.
    function preview(date) {
        const range = getPreviewRange(draft, date);
        const end = range?.checkOut ?? null;
        if (hoverDate === end) return;
        hoverDate = end;
        renderPreview(months, range);
    }

    months.addEventListener('pointerover', event => {
        if (!calendar.open || event.pointerType !== 'mouse' || !canHover.matches) return;
        preview(event.target.closest('button[data-date]:enabled')?.dataset.date);
    });
    months.addEventListener('pointerleave', () => preview(null));
    prev.addEventListener('click', () => changeMonth(-1));
    next.addEventListener('click', () => changeMonth(1));
    calendar.querySelector('.calendar__close').addEventListener('click', () => cancel());
    calendar.addEventListener('cancel', event => {
        event.preventDefault();
        cancel();
    });

    // 모달 배경 클릭은 dialog 자체로 전달되므로 내부 여백과 좌표로 구분한다.
    calendar.addEventListener('click', event => {
        if (event.target !== calendar || !calendar.matches(':modal')) return;
        const { left, right, top, bottom } = calendar.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
            cancel();
        }
    });

    // 화면 크기가 달라져도 탐색 월은 유지하고 표시 방식만 전환한다.
    window.addEventListener('resize', () => {
        if (!calendar.open) return;
        if (mobile.matches) {
            cancel(false);
            return;
        }
        const modal = needsModal();
        if (calendar.querySelectorAll('.calendar__month').length !== (desktop.matches ? 2 : 1)) {
            refresh();
        }
        if (calendar.matches(':modal') !== modal) {
            calendar.close();
            calendar.classList.toggle('is-modal', modal);
            if (modal) calendar.showModal();
            else calendar.show();
        }
    });
    trigger.disabled = false;
}
