import { propertyNames } from './state.js';
import { calculateNights, formatDate } from './utils.js';

// 기존 예약 바와 같은 요일 표기에 연도를 더한다.
function formatStayDate(date) {
    return `${date.slice(0, 4)}.${formatDate(date)}`;
}

export function initConfirmation(root, state) {
    const trigger = root.querySelector('.reservation__search');
    const dialog = root.querySelector('#confirm-dialog');
    const view = dialog.querySelector('.stay-confirm');
    const close = view.querySelector('.stay-confirm__close');
    const mobile = matchMedia('(width < 768px)');

    // 같은 요약 화면을 현재 기기의 대화상자에 넣고 적용된 조건만 읽어 표시한다.
    function prepare(container) {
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
        container.append(view);
    }

    trigger.addEventListener('click', () => {
        if (mobile.matches || dialog.open) return;
        prepare(dialog);
        view.hidden = false;
        dialog.showModal();
        dialog.scrollTop = 0;
        close.focus({ preventScroll: true });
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
        if (event.target.closest('button') || (startedOutside && outside(event))) dialog.close();
        startedOutside = false;
    });
    dialog.addEventListener('close', () => {
        if (!mobile.matches && !dialog.open) trigger.focus({ preventScroll: true });
    });
    mobile.addEventListener('change', () => {
        if (!mobile.matches || !dialog.open) return;
        dialog.close();
        // 헤더에서 연 확인 창은 헤더 예약 버튼으로 복귀한다.
        if (!root.classList.contains('is-docked')) {
            root.querySelector('.reservation__mobile').focus({ preventScroll: true });
        }
    });
    trigger.disabled = false;
    return { view, prepare, close };
}
