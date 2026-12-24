export function initMobileMenu(header, desktop, closeHeaderPanels) {
    const trigger = header.querySelector('.header__menu-toggle');
    const menu = document.getElementById(trigger.getAttribute('aria-controls'));
    const closeButton = menu.querySelector('.mobile-menu__close');
    const body = menu.querySelector('.mobile-menu__body');
    let startedOutside = false;

    // 다른 헤더 패널을 먼저 정리해 딤이 겹치지 않도록 한다.
    function openMenu() {
        if (desktop.matches || menu.open) return;
        closeHeaderPanels();
        trigger.setAttribute('aria-expanded', 'true');
        menu.showModal();
        body.scrollTop = 0;
        closeButton.focus({ preventScroll: true });
    }

    // PC로 바뀌면 숨겨진 햄버거 버튼 대신 헤더 로고로 포커스를 돌린다.
    function finishClose() {
        startedOutside = false;
        trigger.setAttribute('aria-expanded', 'false');
        menu.close();
        menu.classList.remove('is-closing');
        const target = desktop.matches ? header.querySelector('.header__logo a') : trigger;
        target.focus({ preventScroll: true });
    }

    // 퇴장 중에도 모달과 스크롤 잠금을 유지한다. 동작 줄이기 설정에서는 즉시 닫힌다.
    async function closeMenu() {
        if (!menu.open || menu.classList.contains('is-closing')) return;
        menu.classList.add('is-closing');
        const transitions = menu.getAnimations().map(animation => animation.finished);
        await Promise.allSettled(transitions);
        if (menu.classList.contains('is-closing')) finishClose();
    }

    // 패널 안쪽에서 시작한 드래그는 배경 클릭으로 처리하지 않는다.
    function isBackdrop(event) {
        const rect = menu.getBoundingClientRect();
        return event.target === menu && (event.clientX < rect.left || event.clientX > rect.right);
    }

    trigger.addEventListener('click', openMenu);
    closeButton.addEventListener('click', closeMenu);
    menu.addEventListener('cancel', event => {
        event.preventDefault();
        closeMenu();
    });
    menu.addEventListener('pointerdown', event => {
        startedOutside = isBackdrop(event);
    });
    menu.addEventListener('click', event => {
        if (startedOutside && isBackdrop(event)) closeMenu();
        startedOutside = false;
    });
    desktop.addEventListener('change', () => {
        if (desktop.matches && menu.open) finishClose();
    });
    trigger.disabled = false;
    closeButton.disabled = false;
}
