import { initMobileMenu } from './mobile-menu.js';
import { initLanguage } from './language.js';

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

function initBooking(header, { root, openSheet, cancel, showVisualPreview }, closeMenus) {
    const button = header.querySelector('.header__reservation button');
    const property = root.querySelector('.reservation__property');
    const mobile = matchMedia('(width < 768px)');

    // 예약 바를 원래 위치로 돌려보낼 때 열린 선택창도 함께 정리한다.
    function closeBooking(restoreFocus = false) {
        if (!root.classList.contains('is-docked')) return;
        cancel(false);
        root.classList.remove('is-docked');
        showVisualPreview(false);
        header.classList.remove('is-booking-open');
        button.setAttribute('aria-expanded', 'false');
        if (restoreFocus) button.focus({ preventScroll: true });
    }

    function syncMode() {
        closeBooking(root.contains(document.activeElement));
        button.setAttribute('aria-controls', mobile.matches ? 'reservation-sheet' : root.id);
        if (mobile.matches) {
            button.removeAttribute('aria-expanded');
            button.setAttribute('aria-haspopup', 'dialog');
        } else {
            button.removeAttribute('aria-haspopup');
            button.setAttribute('aria-expanded', 'false');
        }
    }

    // 헤더에서 조건을 변경하는 동안에도 비주얼 하단의 예약 정보를 유지한다.
    button.addEventListener('click', event => {
        closeMenus();
        if (mobile.matches) return openSheet(event);
        if (root.classList.contains('is-docked')) return closeBooking(true);
        showVisualPreview(true);
        root.classList.add('is-docked');
        header.classList.add('is-booking-open');
        button.setAttribute('aria-expanded', 'true');
        root.scrollTop = 0;
        // 키보드로 열었을 때만 첫 번째 항목으로 포커스를 이어 준다.
        if (button.matches(':focus-visible')) property.focus({ preventScroll: true });
    });

    function dismissOutside(event) {
        if (!button.contains(event.target) && !root.contains(event.target)) closeBooking();
    }
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', event => {
        // 선택창이 먼저 Escape를 처리한 경우 예약 바는 유지한다.
        if (event.key === 'Escape' && !event.defaultPrevented && !root.querySelector('dialog[open]')) {
            closeBooking(true);
        }
    });
    mobile.addEventListener('change', syncMode);
    syncMode();
    button.disabled = false;
    return closeBooking;
}

export function initHeader(header, booking) {
    initScrollHeader(header);
    const nav = header.querySelector('.gnb');
    const panel = nav.querySelector('.gnb__panel');
    const triggers = [...nav.querySelectorAll('.gnb__trigger')];
    const desktop = matchMedia('(width > 1024px)');
    const menuToggle = header.querySelector('.header__menu-toggle');
    let closeTimer;
    let active;
    const closeLanguage = initLanguage(header, closeGnb, menuToggle);
    const closeBooking = booking && initBooking(header, booking, () => {
        closeGnb();
        closeLanguage();
    });
    initMobileMenu(header, desktop, () => {
        closeLanguage();
        closeBooking?.();
    });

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
        closeBooking?.(booking.root.contains(document.activeElement));
        closeLanguage();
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

    // 키보드로 열린 메뉴를 탐색할 때는 포인터가 지나가도 현재 분류를 유지한다.
    function canHover(event) {
        return event.pointerType === 'mouse'
            && (panel.hidden || !nav.querySelector(':focus-visible'))
            && !header.querySelector('.header__language:has([aria-expanded="true"]) :focus-visible');
    }

    // 고정 헤더 안에서만 스크롤해 긴 목록을 탐색해도 본문 위치를 유지한다.
    function focusItem(item) {
        item.focus({ preventScroll: true });
        const bounds = panel.getBoundingClientRect();
        const rect = item.getBoundingClientRect();
        if (rect.top < bounds.top) panel.scrollTop += rect.top - bounds.top;
        else if (rect.bottom > bounds.bottom) panel.scrollTop += rect.bottom - bounds.bottom;
    }

    for (const trigger of triggers) {
        const list = document.getElementById(trigger.getAttribute('aria-controls'));
        const items = [...list.children];
        trigger.disabled = false;
        trigger.addEventListener('pointerenter', event => {
            if (canHover(event)) openGnb(trigger);
        });
        trigger.addEventListener('click', () => {
            if (!panel.hidden && active === trigger) closeGnb();
            else openGnb(trigger);
        });
        trigger.addEventListener('focus', () => {
            // 클릭 직전의 포커스로 새 분류가 이미 열린 것으로 처리되지 않게 한다.
            if (!panel.hidden && trigger.matches(':focus-visible')) setActiveItem(trigger);
        });
        trigger.addEventListener('keydown', event => {
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            openGnb(trigger);
            focusItem(event.key === 'ArrowDown' ? items[0] : items.at(-1));
        });
        // 목록 양 끝에서는 같은 분류의 반대편 항목으로 순환한다.
        list.addEventListener('keydown', event => {
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            const index = items.indexOf(event.target);
            focusItem(items[(index + step + items.length) % items.length]);
        });
        list.addEventListener('pointerenter', event => {
            if (!panel.hidden && canHover(event)) setActiveItem(trigger);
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
        // 강조 상태와 별개로 실제 하위 목록에 연결된 대분류로 복귀한다.
        const focused = document.activeElement;
        if (nav.contains(focused)) {
            const list = focused.closest('.gnb__submenu');
            const owner = list ? document.getElementById(list.getAttribute('aria-labelledby')) : focused;
            owner.focus({ preventScroll: true });
        }
        closeGnb();
    });
    desktop.addEventListener('change', () => {
        if (desktop.matches) return;
        // 사라지는 GNB를 탐색하던 경우에만 전체 메뉴 버튼으로 이어 준다.
        if (nav.contains(document.activeElement)) menuToggle.focus({ preventScroll: true });
        closeGnb();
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
