function initAccordion(body) {
    const buttons = body.querySelectorAll('.mobile-menu__trigger');
    let active = null;

    // 버튼의 펼침 상태와 하위 목록의 접근 가능 여부를 함께 갱신한다.
    function setExpanded(button, expanded) {
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        button.setAttribute('aria-expanded', String(expanded));
        panel.inert = !expanded;
    }

    function resetAccordion() {
        if (active) setExpanded(active, false);
        active = null;
    }

    // 이전 목록이 접히면서 제목이 밀리면 메뉴 내부에서만 위치를 보정한다.
    async function toggleSubmenu(event) {
        const button = event.currentTarget;
        const wasOpen = active === button;
        resetAccordion();
        if (wasOpen) return;
        active = button;
        setExpanded(button, true);

        const transitions = body.getAnimations({ subtree: true });
        await Promise.allSettled(transitions.map(animation => animation.finished));
        if (active !== button) return;
        const bounds = body.getBoundingClientRect();
        const title = button.getBoundingClientRect();
        const first = button.nextElementSibling.querySelector('li').getBoundingClientRect();
        const offset = title.top - bounds.top;
        // 첫 항목 아래 16px를 확보하되 화면이 낮으면 제목을 먼저 보장한다.
        const overflow = first.bottom + 16 - bounds.bottom;
        body.scrollTop += Math.min(offset, Math.max(0, overflow));
    }

    // 접힌 목록은 부모의 inert로 제외하고 펼친 항목만 Tab으로 탐색한다.
    for (const item of body.querySelectorAll('.mobile-menu__submenu li')) {
        item.tabIndex = 0;
    }
    for (const button of buttons) {
        button.addEventListener('click', toggleSubmenu);
        button.disabled = false;
    }
    return resetAccordion;
}

export function initMobileMenu(header, desktop, closeHeaderPanels) {
    const trigger = header.querySelector('.header__menu-toggle');
    const menu = document.getElementById(trigger.getAttribute('aria-controls'));
    const closeButton = menu.querySelector('.mobile-menu__close');
    const body = menu.querySelector('.mobile-menu__body');
    const resetAccordion = initAccordion(body);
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
        // 패널이 사라진 후 접어 퇴장 중 목록 높이가 바뀌지 않게 한다.
        resetAccordion();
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

    // 열린 언어 목록까지 포함해 양 끝에서만 Tab 이동을 직접 연결한다.
    function cycleFocus(event) {
        if (event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey) return;
        const buttons = [...menu.querySelectorAll('button:enabled, [tabindex="0"]')].filter(button =>
            !button.closest('[hidden], [inert]') && button.getClientRects().length
        );
        const first = buttons[0];
        const last = buttons.at(-1);
        if (event.target !== (event.shiftKey ? first : last)) return;
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
    }

    menu.addEventListener('keydown', cycleFocus);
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
        if (!desktop.matches) return;
        if (menu.open) return finishClose();
        // 메뉴를 열기 전에 버튼만 탐색하던 경우에도 PC 전환 시 포커스를 이어 준다.
        if (document.activeElement === trigger) {
            header.querySelector('.header__logo a').focus({ preventScroll: true });
        }
    });
    trigger.disabled = false;
    closeButton.disabled = false;
}
