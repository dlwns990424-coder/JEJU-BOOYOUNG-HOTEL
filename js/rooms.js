export function initRooms(root) {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
    let current = tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true');

    // 선택 상태와 노출 영역을 즉시 맞춰 연속 입력 시에도 마지막 선택만 표시한다.
    function selectTab(index) {
        if (index === current) return;
        tabs.forEach((tab, i) => {
            const selected = i === index;
            tab.tabIndex = selected ? 0 : -1;
            tab.setAttribute('aria-selected', String(selected));
            panels[i].hidden = !selected;
            panels[i].classList.toggle('is-selected', selected);
        });
        current = index;
    }

    // 좌우 방향키는 양 끝에서 순환한다. Enter와 Space는 버튼 기본 클릭을 사용한다.
    function navigate(event, index) {
        const targets = {
            ArrowLeft: (index + tabs.length - 1) % tabs.length,
            ArrowRight: (index + 1) % tabs.length,
            Home: 0,
            End: tabs.length - 1,
        };
        const next = targets[event.key];
        if (!Number.isInteger(next)) return;
        event.preventDefault();
        selectTab(next);
        tabs[next].focus({ preventScroll: true });
    }

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => selectTab(index));
        tab.addEventListener('keydown', event => navigate(event, index));
        tab.disabled = false;
    });
}
