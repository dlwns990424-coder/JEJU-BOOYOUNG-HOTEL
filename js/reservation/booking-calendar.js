import { initCalendar } from './calendar/calendar.js';

// 예약 패널과 달력의 버튼 스타일이 섞이지 않도록 기존 달력을 독립된 창로 배치한다.
export function initBookingCalendar(panel, state, render, dismiss) {
    const calendar = document.getElementById('stay-calendar');
    const sheet = document.getElementById('booking-calendar-sheet');
    const detail = sheet.querySelector('.sheet-calendar');

    const trigger = panel.querySelector('.booking__dates');
    const mobile = hotelUI.mobile;

    // 글자 크기나 화면 높이가 바뀌어도 달력을 예약 패널의 실제 높이에 맞춘다.
    function syncCalendarHeight() {
        if (!panel.open || mobile.matches) return;
        calendar.style.setProperty('--panel-height', panel.getBoundingClientRect().height + 'px');
    }

    const panelObserver = new ResizeObserver(syncCalendarHeight);
    panelObserver.observe(panel, { box: 'border-box' });

    function finish(dialog) {
        const restore = dialog.contains(document.activeElement);
        dialog.close();
        trigger.setAttribute('aria-expanded', 'false');
        if (restore) trigger.focus({ preventScroll: true });
    }

    // 달력에서 선택한 날짜만 반영해 숙소와 인원은 그대로 유지한다.
    function applyDates(dates) {
        render(state.apply(dates));
        if (sheet.open) closeSheet();
        else finish(calendar);
    }

    const picker = initCalendar(calendar, { onApply: applyDates });
    const sheetPicker = initCalendar(detail, { onApply: applyDates, isSheet: true });

    // 모바일은 닫힘 애니메이션이 끝난 뒤 예약 패널로 포커스를 돌린다.
    async function closeSheet(closePanel = false) {
        if (!sheet.open || sheet.classList.contains('is-closing')) return;
        sheet.classList.add('is-closing');
        await hotelUI.waitForAnimations(sheet.getAnimations());
        finish(sheet);
        sheet.classList.remove('is-closing');
        if (closePanel) dismiss();
    }

    // 모바일 시트는 열기 전에, PC·태블릿은 창을 연 뒤 날짜를 배치한다.
    trigger.addEventListener('click', () => {
        if (calendar.open) return finish(calendar);
        if (mobile.matches) {
            sheetPicker.begin(state.current);
            sheet.show();
            sheet.scrollTop = 0;
        } else {
            syncCalendarHeight();
            calendar.show();
            picker.begin(state.current);
        }
        trigger.setAttribute('aria-expanded', 'true');
    });
    trigger.disabled = false;

    calendar.querySelector('.calendar__close').addEventListener('click', () => finish(calendar));

    // 바깥 클릭은 원래 버튼에 전달하고 달력만 닫는다.
    document.addEventListener('click', ({ target }) => {
        if (calendar.open && !calendar.contains(target) && !trigger.contains(target)) finish(calendar);
    });

    detail.querySelector('.sheet-detail__back').addEventListener('click', () => closeSheet());
    detail.querySelector('.sheet-detail__close').addEventListener('click', () => closeSheet(true));
    function syncMode() {
        if (mobile.matches && calendar.open) finish(calendar);
        if (!mobile.matches) closeSheet();
        trigger.setAttribute('aria-controls', mobile.matches ? sheet.id : calendar.id);
    }
    mobile.addEventListener('change', syncMode);
    syncMode();
    return function closeCalendar() {
        if (calendar.open) finish(calendar);
        else if (sheet.open) closeSheet();
        else return false;
        return true;
    };
}
