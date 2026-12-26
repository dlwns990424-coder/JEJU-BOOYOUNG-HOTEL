import { createReservationState } from './reservation/state.js';
import { calculateNights, parseDate } from './reservation/utils.js';
import { initBookingCalendar } from './reservation/booking-calendar.js';
import { initGuestCounters } from './reservation/guests.js';
import { initConfirmation } from './reservation/confirm.js';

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
        const draft = state.begin();
        draft[key] = value;
        render(state.apply());
    }

    render(state.current);
    panel.querySelector('.booking__range').replaceChildren(dates[0], ' ~ ', dates[1], ' / ', nights);
    initBookingCalendar(panel, state, render, dismiss);
    initConfirmation(panel, state);
    for (const button of properties) {
        button.disabled = false;
        button.addEventListener('click', () => updateCondition('property', button.dataset.property));
    }

    trigger.disabled = false;
    trigger.addEventListener('click', () => {
        panel.showModal();
        panel.scrollTop = 0;
    });

    // 닫힘 효과가 끝날 때까지 모달 포커스를 유지하고 모션 감소 시 즉시 닫는다.
    async function dismiss() {
        if (!panel.open || panel.classList.contains('is-closing')) return;
        panel.classList.add('is-closing');
        await Promise.allSettled(panel.getAnimations().map(animation => animation.finished));
        panel.close();
        panel.classList.remove('is-closing');
        trigger.focus({ preventScroll: true });
    }

    // 문서 스크롤과 패널 내부 스크롤을 구분하고, 달력 편집 중에는 닫지 않는다.
    function dismissOnScroll() {
        if (panel.open && !document.querySelector('.booking-calendar[open], .booking-confirm[open]')) dismiss();
    }

    window.addEventListener('scroll', dismissOnScroll, { passive: true });

    // 페이지의 맨 위·아래에서도 바깥쪽 휠과 세로 스와이프에 반응한다.
    function isOutside({ clientX, clientY }) {
        const rect = panel.getBoundingClientRect();
        return clientX < rect.left || clientY < rect.top;
    }

    panel.addEventListener('wheel', event => {
        if (!event.ctrlKey && event.deltaY && isOutside(event)) dismissOnScroll();
    }, { passive: true });

    let touchStart;
    panel.addEventListener('touchstart', ({ touches }) => {
        touchStart = touches.length === 1 && isOutside(touches[0]) ? touches[0] : null;
    }, { passive: true });
    panel.addEventListener('touchmove', ({ touches }) => {
        if (!touchStart || touches.length !== 1) return;
        const dx = Math.abs(touches[0].clientX - touchStart.clientX);
        const dy = Math.abs(touches[0].clientY - touchStart.clientY);
        if (dy > 10 && dy > dx) dismissOnScroll();
    }, { passive: true });

    close.addEventListener('click', dismiss);
    // 단순 클릭과 Esc는 예약 패널을 닫지 않는다.
    panel.addEventListener('keydown', event => {
        if (event.key === 'Escape') event.preventDefault();
    });
    panel.addEventListener('cancel', event => event.preventDefault());
}
