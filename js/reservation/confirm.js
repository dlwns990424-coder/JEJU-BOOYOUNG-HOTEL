import { propertyNames } from './state.js';
import { calculateNights, formatDate } from './utils.js';

// 기존 예약 바와 같은 요일 표기에 연도를 더한다.
function formatStayDate(date) {
    return `${date.slice(0, 4)}.${formatDate(date)}`;
}

export function initConfirmation(root, state) {
    const panelSearch = root.querySelector('.booking__search');
    const trigger = panelSearch || root.querySelector('.reservation__search');
    const dialog = panelSearch
        ? document.querySelector('#reservation-template').content.querySelector('#confirm-dialog').cloneNode(true)
        : root.querySelector('#confirm-dialog');
    if (panelSearch) {
        dialog.classList.add('booking-confirm');
        root.after(dialog);
    }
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

    // 패널에서 연 요약은 화면 크기가 바뀌어도 같은 내용과 포커스를 유지한다.
    function syncLayout() {
        dialog.classList.toggle('reservation-sheet', mobile.matches);
        dialog.classList.toggle('confirm-dialog', !mobile.matches);
    }

    trigger.addEventListener('click', () => {
        if ((!panelSearch && mobile.matches) || dialog.open) return;
        if (panelSearch) syncLayout();
        prepare(dialog);
        view.hidden = false;
        dialog.showModal();
        dialog.scrollTop = 0;
        close.focus({ preventScroll: true });
    });

    // 모바일에서는 시트가 내려간 뒤 닫아 기존 전환 효과를 끝까지 보여 준다.
    async function dismiss() {
        if (!dialog.open || dialog.classList.contains('is-closing')) return;
        if (panelSearch && mobile.matches) {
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
        if ((panelSearch || !mobile.matches) && !dialog.open) trigger.focus({ preventScroll: true });
    });
    mobile.addEventListener('change', () => {
        if (panelSearch) return syncLayout();
        if (!mobile.matches || !dialog.open) return;
        dialog.close();
        root.querySelector('.reservation__mobile').focus({ preventScroll: true });
    });
    trigger.disabled = false;
    return { view, prepare, close };
}
