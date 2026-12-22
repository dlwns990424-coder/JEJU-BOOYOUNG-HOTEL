export function initProperty(group, { open, apply, cancel }) {
    const trigger = group.querySelector('[aria-haspopup="listbox"]');
    const list = group.querySelector('[role="listbox"]');
    const options = [...list.querySelectorAll('[role="option"]')];
    let draft;

    // 체크 표시는 확정된 숙소를 나타낸다. 방향키로 이동해도 바뀌지 않는다.
    function markSelected(value) {
        for (const option of options) {
            option.setAttribute('aria-selected', String(option.dataset.value === value));
        }
    }

    function show() {
        draft = open(trigger, list);
        markSelected(draft.property);
        list.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
        // 스크롤로 예약 바가 화면 상단에 가까워진 경우 목록 전체를 노출한다.
        list.scrollIntoView({ block: 'nearest' });
    }

    // 숙소만 변경해 즉시 확정하고 기존 일정과 인원은 유지한다.
    function select(option) {
        if (list.hidden) return;
        const value = option.dataset.value;
        if (draft.property === value) {
            cancel();
            return;
        }
        draft.property = value;
        apply();
        markSelected(value);
    }

    trigger.addEventListener('click', () => {
        if (list.hidden) show();
        else cancel();
    });

    trigger.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            show();
        }
    });

    for (const option of options) {
        option.addEventListener('click', () => select(option));
    }

    // 탐색과 확정을 분리해 Esc로 닫으면 원래 선택이 유지된다.
    list.addEventListener('keydown', (event) => {
        const index = options.indexOf(event.target);
        if (index < 0) return;
        const last = options.length - 1;
        const destinations = {
            ArrowDown: Math.min(index + 1, last),
            ArrowUp: Math.max(index - 1, 0),
            Home: 0,
            End: last,
        };
        if (Object.hasOwn(destinations, event.key)) {
            event.preventDefault();
            options[destinations[event.key]].focus();
        } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            select(event.target);
        }
    });

    // 모바일에서 숨겨지는 버튼으로 포커스를 되돌리지 않는다.
    const mobile = window.matchMedia('(width < 768px)');
    mobile.addEventListener('change', (event) => {
        if (event.matches && !list.hidden) cancel(false);
    });
    trigger.disabled = false;
}
