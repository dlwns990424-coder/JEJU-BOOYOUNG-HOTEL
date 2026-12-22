import { createReservationState, propertyNames } from './state.js';
import { calculateNights, formatDate } from './utils.js';

// 값만 교체해 영문 라벨, 스크린 리더용 설명, 아이콘을 유지한다.
function render(root, values) {
    const { property, checkIn, checkOut, rooms, adults, children } = values;
    root.querySelector('[data-property]').textContent = propertyNames[property];
    root.querySelector('[data-check-in]').textContent = formatDate(checkIn);
    root.querySelector('[data-check-out]').textContent = formatDate(checkOut);
    root.querySelector('[data-nights]').textContent = `${calculateNights(checkIn, checkOut)}박`;
    root.querySelector('[data-guests]').textContent = `객실 ${rooms} · 성인 ${adults} · 아동 ${children}`;
}

export function initReservation(root) {
    const state = createReservationState();
    let active = null;
    render(root, state.current);

    // 다른 선택창으로 이동할 때는 이전 버튼으로 포커스를 돌리지 않는다.
    function close(restoreFocus = true) {
        if (!active) return;
        const { trigger, panel } = active;
        active = null;
        panel.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        if (restoreFocus) trigger.focus();
    }

    // 실제 선택창이 연결될 때만 호출한다. 한 번에 한 조건만 편집한다.
    function open(trigger, panel) {
        if (active) {
            state.cancel();
            close(false);
        }
        active = { trigger, panel };
        trigger.setAttribute('aria-controls', panel.id);
        trigger.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
        return state.begin();
    }

    function apply() {
        render(root, state.apply());
        close();
    }

    function cancel() {
        state.cancel();
        close();
    }

    return { open, apply, cancel };
}
