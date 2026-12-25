'use strict';

function initFamilySites(root) {
    const button = root.querySelector('.footer__select');
    const list = root.querySelector('.footer__sites');
    const links = [...list.querySelectorAll('a')];

    // 버튼 위의 실제 여유 공간에 맞춰 목록만 스크롤되도록 한다.
    function fitList() {
        const space = button.getBoundingClientRect().top - 24;
        list.style.setProperty('--sites-space', `${Math.max(58, space)}px`);
    }

    // 닫히는 도중에도 숨겨진 링크로 초점이 이동하지 않도록 상태를 함께 바꾼다.
    function setOpen(open) {
        if (open === !list.inert) return;
        button.setAttribute('aria-expanded', String(open));
        list.inert = !open;
        if (open) {
            fitList();
            list.scrollTop = 0;
            window.addEventListener('resize', fitList);
            window.addEventListener('scroll', fitList, { passive: true });
        } else {
            window.removeEventListener('resize', fitList);
            window.removeEventListener('scroll', fitList);
        }
    }

    // 기본 Tab 이동은 유지하고 방향키로 양 끝을 순환한다.
    function navigate(event) {
        if (event.key === 'Escape' && !list.inert) {
            event.preventDefault();
            button.focus({ preventScroll: true });
            setOpen(false);
            return;
        }
        if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        setOpen(true);
        const index = links.indexOf(event.target);
        const last = links.length - 1;
        let next = index + (event.key === 'ArrowUp' ? -1 : 1);
        if (event.key === 'Home' || next > last) next = 0;
        if (event.key === 'End' || next < 0) next = last;
        links[next].focus();
    }

    button.disabled = false;
    button.addEventListener('click', () => setOpen(list.inert));
    root.addEventListener('keydown', navigate);
    root.addEventListener('focusout', event => {
        if (!root.contains(event.relatedTarget)) setOpen(false);
    });
    document.addEventListener('click', event => {
        if (!root.contains(event.target)) setOpen(false);
    });
    list.addEventListener('click', event => {
        if (!event.target.closest('a')) return;
        button.focus({ preventScroll: true });
        setOpen(false);
    });
}

document.querySelectorAll('.footer__controls').forEach(initFamilySites);
