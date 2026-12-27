import { createReservationState } from './state.js';
import { calculateNights, parseDate } from './utils.js';
import { initBookingCalendar } from './booking-calendar.js';
import { initGuestCounters } from './guests.js';

export function initBooking(panel) {
    const trigger = document.querySelector('.booking-trigger');
    const close = panel.querySelector('.booking__header button');
    const properties = panel.querySelectorAll('.booking__tabs button');
    const state = createReservationState();
    const renderGuests = initGuestCounters(panel, updateCondition);
    // 패널에서만 월·일과 요일을 붙여 표기하고 달력 내부 표기는 유지한다.
    const dateLabel = new Intl.DateTimeFormat('ko-KR', {
        month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC',
    });

    // 날짜를 채운 뒤 화면에 삽입하고 이후에는 기존 요소의 값만 갱신한다.
    const dates = [document.createElement('time'), document.createElement('time')];
    const nights = document.createElement('span');
    nights.className = 'booking__nights';

    // 숙소와 예약 요약은 같은 확정값을 사용해 패널을 다시 열어도 일치시킨다.
    function render(values) {
        for (const button of properties) {
            button.setAttribute('aria-pressed', String(button.dataset.property === values.property));
        }
        renderGuests(values);
        [values.checkIn, values.checkOut].forEach((date, index) => {
            dates[index].dateTime = date;
            dates[index].textContent = dateLabel.format(parseDate(date)).replace(/\s*\(/, '(');
        });
        nights.textContent = calculateNights(values.checkIn, values.checkOut) + '박';
    }

    // 숙소와 수량은 별도 적용 버튼 없이 변경한 조건만 즉시 확정한다.
    function updateCondition(key, value) {
        if (state.current[key] === value) return;
        render(state.apply({ [key]: value }));
    }

    render(state.current);
    panel.querySelector('.booking__range').replaceChildren(dates[0], ' ~ ', dates[1], ' / ', nights);
    const closeCalendar = initBookingCalendar(panel, state, render, dismiss);
    for (const button of properties) {
        button.disabled = false;
        button.addEventListener('click', () => updateCondition('property', button.dataset.property));
    }

    trigger.disabled = false;
    trigger.addEventListener('click', () => {
        panel.show();
        panel.scrollTop = 0;
    });

    // 다른 버튼을 누른 경우에는 해당 버튼의 포커스를 유지한다.
    async function dismiss() {
        if (!panel.open || panel.classList.contains('is-closing')) return;
        closeCalendar();
        panel.classList.add('is-closing');
        await hotelUI.waitForAnimations(panel.getAnimations());
        const restore = panel.contains(document.activeElement);
        panel.close();
        panel.classList.remove('is-closing');
        if (restore) trigger.focus({ preventScroll: true });
    }

    // 문서 스크롤과 패널 내부 스크롤을 구분하고, 달력 편집 중에는 닫지 않는다.
    function dismissOnScroll() {
        if (panel.open && !document.querySelector('.booking-calendar[open]')) dismiss();
    }

    window.addEventListener('scroll', dismissOnScroll, { passive: true });

    close.addEventListener('click', dismiss);

    // 모바일에서만 현재 창의 양 끝을 연결한다. 날짜 선택에 따라 적용 버튼이 비활성화될 수 있다.
    function cycleMobileFocus(event) {
        if (!hotelUI.mobile.matches || event.key !== 'Tab' || event.defaultPrevented ||
            event.altKey || event.ctrlKey || event.metaKey) return;

        const controls = [...event.currentTarget.querySelectorAll('button:enabled, a[href]')]
            .filter(control => control.tabIndex >= 0 && control.getClientRects().length);
        const first = controls[0];
        const last = controls.at(-1);
        if (event.target !== (event.shiftKey ? first : last)) return;

        event.preventDefault();
        (event.shiftKey ? last : first).focus();
    }

    panel.addEventListener('keydown', cycleMobileFocus);
    document.getElementById('booking-calendar-sheet').addEventListener('keydown', cycleMobileFocus);

    // 예약 영역 안에서만 Esc를 처리하고 가장 위에 열린 창부터 닫는다.
    for (const dialog of [panel, ...document.querySelectorAll('.booking-calendar')]) {
        dialog.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            event.preventDefault();
            if (!closeCalendar()) dismiss();
        });
    }
}
