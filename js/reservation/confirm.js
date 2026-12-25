import { propertyNames } from './state.js';
import { calculateNights, formatDate } from './utils.js';

// 확인 창에서는 날짜와 요일에 연도까지 표시한다.
function formatStayDate(date) {
    return `${date.slice(0, 4)}.${formatDate(date)}`;
}

export function initConfirmation(root, state) {
    const trigger = root.querySelector('.booking__search');
    const dialog = document.getElementById('confirm-dialog');
    const view = dialog.querySelector('.stay-confirm');
    const close = view.querySelector('.stay-confirm__close');
    const mobile = matchMedia('(width < 768px)');

    // 예약 패널에서 확정한 조건만 읽어 표시한다.
    function prepare() {
        const { property, checkIn, checkOut, rooms, adults, children } = state.current;
        const labels = {
            property: propertyNames[property],
            checkIn: formatStayDate(checkIn),
            checkOut: formatStayDate(checkOut),
            nights: `${calculateNights(checkIn, checkOut)}박`,
            rooms: `${rooms}개`,
            adults: `${adults}명`,
            children: `${children}명`,
        };
        for (const item of view.querySelectorAll('[data-summary]')) {
            item.textContent = labels[item.dataset.summary];
        }
    }

    // 패널에서 연 요약은 화면 크기가 바뀌어도 같은 내용과 포커스를 유지한다.
    function syncLayout() {
        dialog.classList.toggle('reservation-sheet', mobile.matches);
        dialog.classList.toggle('confirm-dialog', !mobile.matches);
    }

    trigger.addEventListener('click', () => {
        if (dialog.open) return;
        syncLayout();
        prepare();
        dialog.showModal();
        dialog.scrollTop = 0;
        close.focus({ preventScroll: true });
    });

    // 모바일에서는 시트가 내려간 뒤 닫아 기존 전환 효과를 끝까지 보여 준다.
    async function dismiss() {
        if (!dialog.open || dialog.classList.contains('is-closing')) return;
        if (mobile.matches) {
            dialog.classList.add('is-closing');
            await Promise.allSettled(dialog.getAnimations().map(animation => animation.finished));
            dialog.classList.remove('is-closing');
        }
        dialog.close();
    }

    dialog.addEventListener('cancel', event => {
        event.preventDefault();
        dismiss();
    });

    // 모달의 빈 여백을 눌렀을 때는 닫지 않는다.
    function outside(event) {
        const { left, right, top, bottom } = dialog.getBoundingClientRect();
        return event.target === dialog && (event.clientX < left || event.clientX > right ||
            event.clientY < top || event.clientY > bottom);
    }

    let startedOutside = false;
    dialog.addEventListener('pointerdown', event => {
        startedOutside = outside(event);
    });
    dialog.addEventListener('click', event => {
        if (event.target.closest('button') || (startedOutside && outside(event))) dismiss();
        startedOutside = false;
    });
    dialog.addEventListener('close', () => {
        if (!dialog.open) trigger.focus({ preventScroll: true });
    });
    mobile.addEventListener('change', syncLayout);
    trigger.disabled = false;
}
