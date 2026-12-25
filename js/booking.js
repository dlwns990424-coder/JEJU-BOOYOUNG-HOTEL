import { createReservationState } from './reservation/state.js';
import { calculateNights } from './reservation/utils.js';

export function initBooking(panel) {
    const trigger = document.querySelector('.booking-trigger');
    const close = panel.querySelector('.booking__header button');
    const properties = panel.querySelectorAll('.booking__tabs button');
    const state = createReservationState();

    // 숙소와 예약 요약은 같은 확정값을 사용해 패널을 다시 열어도 일치시킨다.
    function render(values) {
        for (const button of properties) {
            button.setAttribute('aria-pressed', String(button.dataset.property === values.property));
        }
        for (const field of panel.querySelectorAll('input[name], output[name]')) {
            field.value = values[field.name];
        }
        panel.querySelector('.booking__nights').textContent =
            calculateNights(values.checkIn, values.checkOut) + '박';
    }

    // 숙소만 즉시 확정하고 기존 일정과 객실·인원 값은 유지한다.
    function selectProperty(event) {
        const { property } = event.currentTarget.dataset;
        if (property === state.current.property) return;
        const draft = state.begin();
        draft.property = property;
        render(state.apply());
    }

    render(state.current);
    for (const button of properties) {
        button.disabled = false;
        button.addEventListener('click', selectProperty);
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
    }

    close.addEventListener('click', dismiss);
    panel.addEventListener('cancel', event => {
        event.preventDefault();
        dismiss();
    });
    panel.addEventListener('click', event => {
        const bounds = panel.getBoundingClientRect();
        if (event.target === panel && (event.clientX < bounds.left || event.clientY < bounds.top)) dismiss();
    });
}
