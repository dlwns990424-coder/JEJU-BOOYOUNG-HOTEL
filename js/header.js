// 20px에서 흰색으로 바꾸고 최상단에 도착할 때만 투명 상태로 되돌린다.
function initScrollHeader(header) {
    let frame = null;

    function syncScrollState() {
        frame = null;
        const top = window.scrollY;
        if (top > 0 && top < 20) return;
        const scrolled = top >= 20;
        if (header.classList.contains('is-scrolled') !== scrolled) {
            header.classList.toggle('is-scrolled', scrolled);
        }
    }

    // 한 프레임에 여러 번 발생하는 스크롤과 뒤로 가기 시 위치 복원을 함께 처리한다.
    function scheduleSync() {
        if (frame === null) frame = requestAnimationFrame(syncScrollState);
    }

    syncScrollState();
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('pageshow', scheduleSync);
}

export function initHeader(header) {
    initScrollHeader(header);
    const nav = header.querySelector('.gnb');
    const panel = nav.querySelector('.gnb__panel');
    const triggers = [...nav.querySelectorAll('.gnb__trigger')];
    const desktop = matchMedia('(width > 1024px)');
    let closeTimer;
    let active;

    // 다른 열로 이동할 때 패널을 다시 열지 않고 강조할 버튼만 바꾼다.
    function setActiveItem(trigger) {
        active?.classList.remove('is-active');
        active = trigger;
        active?.classList.add('is-active');
    }

    // 낮은 화면과 글자 확대에 맞춰 실제로 보이는 패널 높이까지만 배경을 펼친다.
    function syncPanelHeight() {
        if (!panel.hidden) header.style.setProperty('--gnb-height', panel.offsetHeight + 'px');
    }

    // 여섯 목록이 함께 보이므로 모든 버튼의 펼침 상태도 함께 갱신한다.
    function openGnb(trigger) {
        clearTimeout(closeTimer);
        if (!desktop.matches) return;
        setActiveItem(trigger);
        if (!panel.hidden) return;
        panel.hidden = false;
        panel.inert = false;
        syncPanelHeight();
        header.classList.add('is-gnb-open');
        panel.scrollTop = 0;
        triggers.forEach(button => button.setAttribute('aria-expanded', 'true'));
    }

    // 닫힘 애니메이션 중에는 하위 목록이 포커스를 받지 않도록 한다.
    function closeGnb() {
        clearTimeout(closeTimer);
        if (panel.hidden) return;
        header.classList.remove('is-gnb-open');
        panel.inert = true;
        panel.hidden = true;
        triggers.forEach(button => button.setAttribute('aria-expanded', 'false'));
        setActiveItem(null);
    }

    // 마우스가 잠시 벗어나도 키보드로 탐색 중인 메뉴는 유지한다.
    function scheduleClose() {
        clearTimeout(closeTimer);
        closeTimer = setTimeout(() => {
            if (!nav.querySelector(':focus-visible')) closeGnb();
        }, 150);
    }

    for (const trigger of triggers) {
        const list = document.getElementById(trigger.getAttribute('aria-controls'));
        trigger.disabled = false;
        trigger.addEventListener('pointerenter', event => {
            if (event.pointerType === 'mouse') openGnb(trigger);
        });
        trigger.addEventListener('click', () => {
            if (!panel.hidden && active === trigger) closeGnb();
            else openGnb(trigger);
        });
        trigger.addEventListener('focus', () => {
            if (!panel.hidden) setActiveItem(trigger);
        });
        trigger.addEventListener('keydown', event => {
            if (event.key !== 'ArrowDown') return;
            event.preventDefault();
            openGnb(trigger);
            list.querySelector('li')?.focus();
        });
        list.addEventListener('pointerenter', event => {
            if (event.pointerType === 'mouse' && !panel.hidden) setActiveItem(trigger);
        });
        list.addEventListener('focusin', () => setActiveItem(trigger));
    }

    nav.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    nav.addEventListener('pointerleave', scheduleClose);
    nav.addEventListener('focusout', event => {
        if (!nav.contains(event.relatedTarget)) closeGnb();
    });
    document.addEventListener('pointerdown', event => {
        if (!nav.contains(event.target)) closeGnb();
    });
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || panel.hidden) return;
        event.preventDefault();
        if (nav.contains(document.activeElement)) active.focus();
        closeGnb();
    });
    desktop.addEventListener('change', () => {
        if (!desktop.matches) closeGnb();
    });

    // 내부 스크롤바가 생겨도 하위 목록은 상위 메뉴와 같은 너비로 중앙 정렬한다.
    const observer = new ResizeObserver(() => {
        // 확대와 화면 회전에도 문서의 이동 여백과 메뉴 높이가 같은 값을 사용한다.
        document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
        panel.style.setProperty('--gnb-panel-width', nav.getBoundingClientRect().width + 'px');
    });
    observer.observe(header);
    observer.observe(nav);
    const panelObserver = new ResizeObserver(syncPanelHeight);
    panelObserver.observe(panel);
}
