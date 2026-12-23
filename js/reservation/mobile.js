import { renderCalendar } from './calendar/render.js';

export function initMobileReservation(root, cancel, state) {
    const mobile = matchMedia('(width < 768px)');
    const trigger = root.querySelector('.reservation__mobile');
    const sheet = root.querySelector('#reservation-sheet');
    const closeButton = sheet.querySelector('.reservation-sheet__close');
    const propertyList = sheet.querySelector('#sheet-property-list');
    const calendar = sheet.querySelector('.sheet-calendar');

    // 모바일 예약 시트를 열 때 확정된 체크인 날짜가 속한 한 달만 그린다.
    function renderMobileCalendar() {
        renderCalendar(calendar, state.current, 1);
    }

    // 다시 열 때는 이전에 스크롤한 위치와 관계없이 제목부터 보여 준다.
    function openSheet() {
        if (!mobile.matches || sheet.open) return;
        renderMobileCalendar();
        sheet.showModal();
        sheet.scrollTop = 0;
    }

    // 태블릿으로 전환하면 숨겨진 모바일 버튼으로 포커스를 보내지 않는다.
    function finishClose() {
        if (!propertyList.hidden) cancel(false);
        sheet.close();
        sheet.classList.remove('is-closing');
        if (mobile.matches) trigger.focus({ preventScroll: true });
    }

    // 퇴장 중에도 모달과 스크롤 잠금을 유지한다. 모션 감소 설정에서는 즉시 닫힌다.
    async function closeSheet() {
        if (!sheet.open || sheet.classList.contains('is-closing')) return;
        sheet.classList.add('is-closing');
        const transitions = sheet.getAnimations().map(animation => animation.finished);
        await Promise.allSettled(transitions);
        if (sheet.classList.contains('is-closing')) finishClose();
    }

    trigger.addEventListener('click', openSheet);
    closeButton.addEventListener('click', closeSheet);
    sheet.addEventListener('cancel', event => {
        event.preventDefault();
        // 기기의 뒤로 가기 등으로 취소하면 펼친 목록부터 닫는다.
        if (!propertyList.hidden) return cancel();
        closeSheet();
    });

    // 배경 클릭도 dialog로 전달되므로 시트 내부의 빈 공간과 구분한다.
    function isBackdrop(event) {
        return event.target === sheet && event.clientY < sheet.getBoundingClientRect().top;
    }

    let startedOutside = false;
    sheet.addEventListener('pointerdown', event => {
        startedOutside = isBackdrop(event);
    });
    sheet.addEventListener('click', event => {
        if (startedOutside && isBackdrop(event)) closeSheet();
        startedOutside = false;
    });
    mobile.addEventListener('change', () => {
        if (!mobile.matches && sheet.open) finishClose();
    });
    trigger.disabled = false;
}
