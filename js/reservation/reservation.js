import { createReservationState, propertyNames } from './state.js';
import { initProperty } from './property.js';
import { initGuests } from './guests.js';
import { initMobileReservation } from './mobile.js';
import { initConfirmation } from './confirm.js';
import { initCalendar } from './calendar/calendar.js';
import { calculateNights, formatDate } from './utils.js';

// 값만 교체해 영문 라벨, 스크린 리더용 설명, 아이콘을 유지한다.
function render(root, values) {
    const { property, checkIn, checkOut, rooms, adults, children } = values;
    for (const label of root.querySelectorAll('[data-property]')) {
        label.textContent = propertyNames[property];
    }
    root.querySelector('[data-check-in]').textContent = formatDate(checkIn);
    root.querySelector('[data-check-out]').textContent = formatDate(checkOut);
    root.querySelector('[data-nights]').textContent = `${calculateNights(checkIn, checkOut)}박`;
    const counts = [`객실 ${rooms}`, `성인 ${adults}`, `아동 ${children}`];
    root.querySelector('[data-guests]').textContent = counts.join(' · ');
    // 모바일에서는 확대할 때 항목 이름과 숫자를 한 묶음으로 배치한다.
    root.querySelectorAll('[data-guest-count]').forEach((item, index) => {
        item.textContent = counts[index];
    });
}

// 회전 시 브라우저가 resize 이벤트 전에 스크롤을 조정할 수 있어 모달 진입 위치를 기억한다.
// 일반 닫기와 페이지 탐색에는 개입하지 않고 모바일 경계를 넘어서 닫힌 경우에만 복원한다.
function preserveModalScroll(root, mobile) {
    const positions = new WeakMap();
    root.addEventListener('focusin', event => {
        const dialog = event.target.closest('dialog:modal');
        if (!dialog || positions.has(dialog)) return;
        positions.set(dialog, { mobile: mobile.matches, top: window.scrollY });
    });
    root.addEventListener('close', event => {
        const dialog = event.target;
        const position = positions.get(dialog);
        if (!position || dialog.open) return;
        positions.delete(dialog);
        if (position.mobile !== mobile.matches && window.scrollY !== position.top) {
            window.scrollTo({ top: position.top, behavior: 'instant' });
        }
    }, true);
}

export function initReservation(root) {
    const state = createReservationState();
    const mobile = matchMedia('(width < 768px)');
    preserveModalScroll(root, mobile);
    const mobileTrigger = root.querySelector('.reservation__mobile');
    let active = null;
    render(root, state.current);

    // 다른 선택창으로 이동할 때는 이전 버튼으로 포커스를 돌리지 않는다.
    function close(restoreFocus = true) {
        if (!active) return;
        const { trigger, panel } = active;
        active = null;
        if (panel instanceof HTMLDialogElement) panel.close();
        else panel.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        if (mobile.matches && trigger.matches('.reservation__field')) {
            mobileTrigger.focus({ preventScroll: true });
        } else if (restoreFocus) trigger.focus();
    }

    // 실제 선택창이 연결될 때만 호출한다. 한 번에 한 조건만 편집한다.
    function open(trigger, panel, modal = false) {
        if (active) {
            state.cancel();
            close(false);
        }
        active = { trigger, panel };
        trigger.setAttribute('aria-controls', panel.id);
        trigger.setAttribute('aria-expanded', 'true');
        if (panel instanceof HTMLDialogElement) {
            if (modal) panel.showModal();
            else panel.show();
        } else {
            panel.hidden = false;
        }
        return state.begin();
    }

    function apply(event) {
        // 달력과 인원 창이 닫힌 뒤 중복 전달된 버튼 클릭은 반영하지 않는다.
        if (event && !active?.panel.contains(event.currentTarget)) return;
        const values = state.apply();
        render(root, values);
        close();
    }

    function cancel(restoreFocus = true) {
        state.cancel();
        close(restoreFocus);
    }

    // 바깥을 누르거나 Tab으로 이동하면 새로 선택한 요소의 포커스를 유지한다.
    function dismissOutside(event) {
        if (!active) return;
        const { trigger, panel } = active;
        if (!trigger.contains(event.target) && !panel.contains(event.target)) {
            cancel(false);
        }
    }

    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', (event) => {
        if (active && event.key === 'Escape') {
            event.preventDefault();
            cancel();
        }
    });

    for (const group of root.querySelectorAll('[data-property-group]')) {
        initProperty(group, { open, apply, cancel });
    }
    initCalendar(root, state, { open, apply, cancel });
    initGuests(root, state.current, { open, apply, cancel });
    const confirmation = initConfirmation(root, state);
    const openSheet = initMobileReservation(root, state, { apply, cancel, confirmation });
    return { root, openSheet, cancel };
}
