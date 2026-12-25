import { initCalendar } from './calendar/calendar.js';
import { initMobileCalendar } from './calendar/mobile-calendar.js';

// 예약 패널과 달력의 버튼 스타일이 섞이지 않도록 기존 달력을 독립된 모달로 배치한다.
export function initBookingCalendar(panel, state, render, dismiss) {
    const template = document.querySelector('#reservation-template').content;
    const calendar = template.querySelector('[data-calendar]').cloneNode(true);
    const detail = template.querySelector('.sheet-calendar').cloneNode(true);
    const sheet = document.createElement('dialog');
    sheet.id = 'booking-calendar-sheet';
    sheet.className = 'reservation-sheet';
    sheet.setAttribute('aria-labelledby', 'sheet-calendar-title');
    detail.hidden = false;
    sheet.append(detail);
    calendar.classList.add('booking-calendar');
    sheet.classList.add('booking-calendar');
    panel.after(calendar, sheet);

    const trigger = panel.querySelector('.booking__dates');
    const mobile = matchMedia('(width < 768px)');

    // PC와 태블릿은 기존 달력에서 임시값을 편집하고 적용할 때만 패널을 갱신한다.
    function open() {
        calendar.showModal();
        trigger.setAttribute('aria-expanded', 'true');
        return state.begin();
    }

    function finish(dialog) {
        dialog.close();
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus({ preventScroll: true });
    }

    initCalendar(panel, state, {
        calendar,
        open,
        apply() {
            render(state.apply());
            finish(calendar);
        },
        cancel() {
            state.cancel();
            finish(calendar);
        },
    });

    // 모바일 달력은 자체 임시값을 사용하므로 확정된 날짜 두 개만 공통 상태에 반영한다.
    const picker = initMobileCalendar(detail, dates => {
        Object.assign(state.begin(), dates);
        render(state.apply());
        closeSheet();
    });

    async function closeSheet(closePanel = false) {
        if (!sheet.open || sheet.classList.contains('is-closing')) return;
        sheet.classList.add('is-closing');
        await Promise.allSettled(sheet.getAnimations().map(animation => animation.finished));
        finish(sheet);
        sheet.classList.remove('is-closing');
        if (closePanel) dismiss();
    }

    trigger.addEventListener('click', () => {
        if (!mobile.matches) return;
        picker.begin(state.current);
        sheet.showModal();
        sheet.scrollTop = 0;
        trigger.setAttribute('aria-expanded', 'true');
    });
    detail.querySelector('.sheet-detail__back').addEventListener('click', () => closeSheet());
    detail.querySelector('.sheet-detail__close').addEventListener('click', () => closeSheet(true));
    sheet.addEventListener('cancel', event => {
        event.preventDefault();
        closeSheet();
    });

    function syncMode() {
        if (!mobile.matches) closeSheet();
        trigger.setAttribute('aria-controls', mobile.matches ? sheet.id : calendar.id);
    }
    mobile.addEventListener('change', syncMode);
    syncMode();
}
