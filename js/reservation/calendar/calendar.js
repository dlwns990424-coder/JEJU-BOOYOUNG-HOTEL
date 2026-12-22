import { renderCalendar, renderSelection, renderPreview } from './render.js';
import { selectDate, getPreviewRange } from './selection.js';
import { addMonths, getMonthStart } from './dates.js';
import { addDays, getToday } from '../utils.js';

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

    // 글자 확대나 줄바꿈으로 높이가 바뀌면 실제 콘텐츠와 패딩을 기준으로 판단한다.
    function needsModal() {
        if (!desktop.matches) return true;
        const headerBottom = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
        const space = root.getBoundingClientRect().top - headerBottom;
        return space < calendar.scrollHeight + 16;
    }

    // 선택값과 별개로 날짜 한 개만 Tab 순서에 둔다.
    function setTabStop(button) {
        const previous = months.querySelector('[tabindex="0"]');
        if (previous) previous.tabIndex = -1;
        if (button) button.tabIndex = 0;
    }

    function findDay(date) {
        return months.querySelector(`[data-date="${date}"]:enabled`);
    }

    function focusDay(button) {
        if (!button) return;
        setTabStop(button);
        button.focus({ preventScroll: true });
        button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }

    // 첫 달이 한국 기준 현재 월보다 앞서지 않도록 한다.
    function refresh(preferredDate = draft.checkIn) {
        const currentMonth = getMonthStart(getToday());
        if (visibleMonth < currentMonth) visibleMonth = currentMonth;
        const count = desktop.matches ? 2 : 1;
        hoverDate = null;
        renderCalendar(calendar, draft, count, visibleMonth);
        setTabStop(findDay(preferredDate) ?? months.querySelector('[data-date]:enabled'));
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
        const modal = !desktop.matches;
        // 닫힘 전환이 끝날 때까지 모달의 중앙 위치를 유지한다.
        calendar.classList.toggle('is-modal', modal);
        draft = open(trigger, calendar, modal);
        refresh();
        updateLayout();
        calendar.scrollTop = 0;
        // 낮은 화면에서는 첫 날짜로 자동 스크롤해 월 제목을 가리지 않도록 한다.
        if (calendar.scrollHeight > calendar.clientHeight) {
            calendar.querySelector('.calendar__close').focus({ preventScroll: true });
        } else {
            focusDay(months.querySelector('[tabindex="0"]'));
        }
    });

    // 현재 보고 있는 월과 예약 바는 유지하고 달력 안의 날짜만 비운다.
    function resetSelection() {
        draft.checkIn = null;
        draft.checkOut = null;
        hoverDate = null;
        renderSelection(calendar, draft);
        // 초기화 버튼이 비활성화되므로 다음 선택을 시작할 날짜로 이동한다.
        focusDay(months.querySelector('[data-date]:enabled'));
    }

    calendar.querySelector('.calendar__reset').addEventListener('click', resetSelection);
    // 공통 적용 함수가 예약 바를 갱신하고 달력을 닫은 뒤 포커스를 돌려준다.
    calendar.querySelector('.calendar__apply').addEventListener('click', apply);

    // 월 이동으로 날짜 버튼이 교체되어도 상위 요소의 이벤트는 유지된다.
    months.addEventListener('click', event => {
        const button = event.target.closest('button[data-date]:enabled');
        if (!button || !calendar.open) return;
        setTabStop(button);
        Object.assign(draft, selectDate(draft, button.dataset.date));
        hoverDate = null;
        renderSelection(calendar, draft);
    });

    // 방향키로 하루 또는 일주일씩 탐색한다. 화면 밖의 날짜로 넘어갈 때만 월을 바꾼다.
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    months.addEventListener('keydown', event => {
        const date = event.target.dataset.date;
        if (!date || !Object.hasOwn(steps, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        preview(null);
        const target = addDays(date, steps[event.key]);
        if (target < getToday()) return;
        if (!findDay(target)) {
            visibleMonth = addMonths(visibleMonth, steps[event.key] < 0 ? -1 : 1);
            refresh(target);
        }
        focusDay(findDay(target));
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

    // 화면 전환 시 사용자가 보던 날짜와 포커스를 가능한 한 유지한다.
    function updateLayout() {
        if (!calendar.open) return;
        if (mobile.matches) {
            cancel(false);
            return;
        }
        const focused = document.activeElement;
        const date = focused.dataset.date;
        if (calendar.querySelectorAll('.calendar__month').length !== (desktop.matches ? 2 : 1)) {
            if (date && !desktop.matches) visibleMonth = getMonthStart(date);
            refresh(date);
        }
        const modal = needsModal();
        if (calendar.matches(':modal') !== modal) {
            calendar.close();
            calendar.classList.toggle('is-modal', modal);
            if (modal) calendar.showModal();
            else calendar.show();
            if (!date && calendar.contains(focused)) focused.focus({ preventScroll: true });
        }
        if (date && focused !== document.activeElement) focusDay(findDay(date));
    }

    window.addEventListener('resize', updateLayout);
    const sizeObserver = new ResizeObserver(updateLayout);
    sizeObserver.observe(calendar);
    sizeObserver.observe(root);
    trigger.disabled = false;
}
