// 기존 헤더의 네 가지 언어를 전체 메뉴에도 표시하고 현재 페이지에서만 선택값을 공유한다.
export function initLanguage(header, closeGnb, menuToggle) {
    const group = header.querySelector('.header__language');
    const mobile = document.querySelector('.mobile-menu__language');
    const source = group.querySelector('ul');
    mobile.querySelector('ul').append(...Array.from(source.children, item => item.cloneNode(true)));
    const groups = [group, mobile];

    function selectLanguage(selected) {
        for (const container of groups) {
            for (const option of container.querySelectorAll('li button')) {
                option.setAttribute('aria-pressed', String(option.lang === selected.lang));
            }
            container.querySelector('button').setAttribute('aria-label', `언어 선택, 현재 ${selected.textContent}`);
        }
        const label = mobile.querySelector('span');
        label.lang = selected.lang;
        label.textContent = selected.textContent;
    }

    const closeHeader = bindLanguage(group, selectLanguage, () => {
        closeGnb();
        header.classList.add('is-language-open');
    }, () => header.classList.remove('is-language-open'));

    const closeMobile = bindLanguage(mobile, selectLanguage, () => {
        // 긴 하위 메뉴 아래에서도 위로 펼칠 공간을 확보한다.
        const body = mobile.closest('.mobile-menu__body');
        body.scrollTop = body.scrollHeight;
    });
    const menu = mobile.closest('dialog');
    menu.addEventListener('close', () => closeMobile());

    // 회전 중 여러 번 크기가 바뀌어도 선택값은 유지하고 포커스만 화면 안으로 돌린다.
    window.addEventListener('resize', () => {
        if (!menu.open || matchMedia('(width > 1024px)').matches) return;
        closeMobile(true);
        const focused = document.activeElement;
        if (menu.contains(focused)) focused.scrollIntoView({ block: 'nearest' });
    });
    matchMedia('(width < 768px)').addEventListener('change', event => {
        if (!event.matches) return;
        // 모바일에서는 지구본이 숨겨지므로 언어 선택이 있는 전체 메뉴로 연결한다.
        if (group.contains(document.activeElement)) menuToggle.focus({ preventScroll: true });
        closeHeader();
    });
    return closeHeader;
}

// 두 위치의 목록 열기와 닫기, 키보드 처리를 한 곳에서 관리한다.
function bindLanguage(group, selectLanguage, onOpen, onClose) {
    const trigger = group.querySelector('button');
    const list = group.querySelector('ul');

    // 외부를 누르거나 Tab으로 이동할 때는 새로 선택한 요소의 포커스를 유지한다.
    function closeLanguage(restoreFocus = false) {
        if (list.hidden) return;
        list.inert = true;
        list.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        onClose?.();
        if (restoreFocus) trigger.focus({ preventScroll: true });
    }

    trigger.addEventListener('click', () => {
        if (!list.hidden) return closeLanguage();
        onOpen();
        trigger.setAttribute('aria-expanded', 'true');
        list.hidden = false;
        list.inert = false;
        list.scrollTop = 0;
    });

    // 번역이나 저장 없이 현재 페이지의 체크 표시와 버튼의 접근 가능한 이름만 갱신한다.
    list.addEventListener('click', event => {
        const selected = event.target.closest('button');
        if (!selected) return;
        selectLanguage(selected);
        closeLanguage(true);
    });

    function dismissOutside(event) {
        if (!group.contains(event.target)) closeLanguage();
    }

    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', event => {
        if (list.hidden || event.key !== 'Escape') return;
        event.preventDefault();
        closeLanguage(true);
    });
    trigger.disabled = false;
    return closeLanguage;
}
