import { initMobileCalendar } from './calendar/mobile-calendar.js';
import { initGuestCounters } from './guests.js';
import { calculateNights, formatDate } from './utils.js';

export function initMobileReservation(root, state, { apply, cancel, confirmation }) {
    const mobile = matchMedia('(width < 768px)');
    const trigger = root.querySelector('.reservation__mobile');
    let opener = trigger;
    const sheet = root.querySelector('#reservation-sheet');
    const closeButton = sheet.querySelector('.reservation-sheet__close');
    const propertyList = sheet.querySelector('#sheet-property-list');
    const calendar = sheet.querySelector('.sheet-calendar');
    const guests = sheet.querySelector('.sheet-guests');
    const beginGuests = initGuestCounters(guests, state.current);
    const main = sheet.querySelector('.reservation-sheet__main');
    const dates = main.querySelector('.reservation-sheet__dates');
    const guestTrigger = main.querySelector('.reservation-sheet__guests');
    const search = main.querySelector('.reservation-sheet__search');
    const mobileCalendar = initMobileCalendar(calendar, values => applyChanges(values, dates));
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let transition = null;
    let guestDraft;
    let current = main;
    let returnButton;

    // 적용할 때 현재 화면에서 편집한 항목만 예약 요약에 반영한다.
    function applyChanges(changes, trigger) {
        if (transition || sheet.classList.contains('is-closing')) return;
        Object.assign(state.begin(), changes);
        apply();
        renderStaySummary();
        switchView(main, trigger);
    }

    // 기본 예약 화면에는 달력에서 편집 중인 날짜 대신 확정된 일정만 표시한다.
    function renderStaySummary() {
        const { checkIn, checkOut } = state.current;
        dates.querySelector('[data-start]').textContent = formatDate(checkIn);
        dates.querySelector('[data-end]').textContent = formatDate(checkOut);
        dates.querySelector('.reservation-sheet__nights').textContent =
            `${calculateNights(checkIn, checkOut)}박`;
    }

    // 같은 대화상자에서 현재 화면과 접근성 제목을 함께 교체한다.
    function showView(view) {
        if (view === calendar) mobileCalendar.begin(state.current);
        if (view === guests) {
            // 뒤로가거나 닫은 뒤 다시 열면 마지막으로 적용한 수량부터 시작한다.
            const { rooms, adults, children } = state.current;
            guestDraft = { rooms, adults, children };
            beginGuests(guestDraft);
        }
        current.hidden = true;
        current = view;
        current.hidden = false;
        sheet.setAttribute('aria-labelledby', view.querySelector('h3').id);
        sheet.scrollTop = 0;
    }

    // 전체 닫기나 태블릿 전환 뒤에 이전 애니메이션이 포커스를 옮기지 않도록 한다.
    function stopTransition() {
        transition?.forEach(animation => animation.cancel());
        transition = null;
        sheet.classList.remove('is-switching');
    }

    // 시트의 실제 높이를 전환 전후에 측정한다. 애니메이션이 끝나면 CSS가 높이를 결정한다.
    async function switchView(next, focusTarget) {
        if (!sheet.open || transition || !next.hidden || sheet.classList.contains('is-closing')) return;
        if (!propertyList.hidden) cancel(false);
        if (next !== main) returnButton = next === confirmation.view ? search :
            next === guests ? guestTrigger : dates;
        const from = sheet.offsetHeight;
        const animations = [];
        transition = animations;
        const animate = !reducedMotion.matches;
        if (animate) {
            sheet.classList.add('is-switching');
            const fade = current.animate({ opacity: [1, 0] }, { duration: 150, easing: 'ease' });
            animations.push(fade);
            await Promise.allSettled([fade.finished]);
            if (transition !== animations) return;
        }

        showView(next);
        if (animate) {
            const to = sheet.offsetHeight;
            animations.push(
                sheet.animate({ height: [from + 'px', to + 'px'] }, { duration: 300, easing: 'ease' }),
                next.animate({ opacity: [0, 1] }, { duration: 200, easing: 'ease' })
            );
            await Promise.allSettled(animations.map(animation => animation.finished));
            if (transition !== animations) return;
        }
        stopTransition();
        focusTarget.focus({ preventScroll: true });
        if (next === main) focusTarget.scrollIntoView({ block: 'nearest' });
    }

    // 다시 열 때는 이전에 스크롤한 위치와 관계없이 제목부터 보여 준다.
    // 헤더와 메인 버튼 중 시트를 연 버튼으로 포커스를 되돌린다.
    function openSheet(event) {
        if (!mobile.matches || sheet.open) return;
        opener = event.currentTarget;
        renderStaySummary();
        sheet.showModal();
        sheet.scrollTop = 0;
    }

    // 브라우저가 직접 닫는 경우에도 다음 진입은 기본 화면에서 시작한다.
    function resetSheet() {
        stopTransition();
        if (!propertyList.hidden) cancel(false);
        showView(main);
        sheet.classList.remove('is-closing');
        if (mobile.matches) opener.focus({ preventScroll: true });
    }

    function finishClose() {
        sheet.close();
        resetSheet();
    }

    // 퇴장 중에도 모달과 스크롤 잠금을 유지한다. 모션 감소 설정에서는 즉시 닫힌다.
    async function closeSheet() {
        if (!sheet.open || sheet.classList.contains('is-closing')) return;
        stopTransition();
        sheet.classList.add('is-closing');
        const transitions = sheet.getAnimations().map(animation => animation.finished);
        await Promise.allSettled(transitions);
        if (sheet.classList.contains('is-closing')) finishClose();
    }

    trigger.addEventListener('click', openSheet);
    // 새 모달을 겹쳐 띄우지 않고 기존 시트에서 확인 화면으로 전환한다.
    search.disabled = false;
    search.addEventListener('click', () => {
        if (transition || current !== main) return;
        confirmation.view.hidden = true;
        confirmation.prepare(sheet);
        switchView(confirmation.view, confirmation.close);
    });
    confirmation.view.addEventListener('click', event => {
        if (current === confirmation.view && event.target.closest('button')) closeSheet();
    });
    // 달력과 인원 화면은 같은 전환 효과와 뒤로가기 동작을 사용한다.
    for (const [button, view] of [[dates, calendar], [guestTrigger, guests]]) {
        const back = view.querySelector('.sheet-detail__back');
        button.disabled = false;
        button.addEventListener('click', () => switchView(view, back));
        back.addEventListener('click', () => switchView(main, button));
        view.querySelector('.sheet-detail__close').addEventListener('click', closeSheet);
    }
    guests.querySelector('.guest-panel__apply').addEventListener('click', () => {
        applyChanges(guestDraft, guestTrigger);
    });
    closeButton.addEventListener('click', closeSheet);
    // 한 번에 한 단계만 취소한다. 전환 도중에는 두 애니메이션을 중단하고 기본 화면으로 복귀한다.
    function dismissStep() {
        if (sheet.classList.contains('is-closing')) return;
        if (!propertyList.hidden) return cancel();
        if (current === confirmation.view) return closeSheet();
        if (transition) {
            stopTransition();
            showView(main);
            returnButton.focus();
            return;
        }
        if (current !== main) return switchView(main, returnButton);
        closeSheet();
    }

    // 화면 교체 중 포커스가 잠시 시트를 벗어나도 ESC는 한 단계만 처리한다.
    document.addEventListener('keydown', event => {
        if (!sheet.open || event.key !== 'Escape' || event.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) dismissStep();
    }, { capture: true });
    sheet.addEventListener('cancel', event => {
        if (!event.cancelable) return;
        event.preventDefault();
        dismissStep();
    });
    sheet.addEventListener('close', () => {
        if (!sheet.open && (transition || current !== main || !propertyList.hidden ||
            sheet.classList.contains('is-closing'))) resetSheet();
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
        if (mobile.matches || !sheet.open) return;
        // 시트를 초기화하기 전에 보고 있던 화면에 대응하는 예약 바 버튼을 찾는다.
        const targets = new Map([
            [main, '.reservation__property'],
            [calendar, '.reservation__dates'],
            [guests, '.reservation__guests'],
            [confirmation.view, '.reservation__search'],
        ]);
        // 헤더에서 열었다면 화면 밖의 비주얼 예약 바로 이동하지 않는다.
        const target = opener === trigger ? root.querySelector(targets.get(current)) : opener;
        finishClose();
        target.focus({ preventScroll: true });
    });
    trigger.disabled = false;
    return openSheet;
}
