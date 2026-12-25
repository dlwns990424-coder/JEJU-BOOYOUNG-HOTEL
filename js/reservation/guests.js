const fields = [
    { key: 'rooms', label: '객실', min: 1 },
    { key: 'adults', label: '성인', min: 1 },
    { key: 'children', label: '아동', min: 0 },
];

// 기존 선택창은 임시값을 편집하고, 예약 패널은 버튼 조작 시 변경한 항목만 전달한다.
export function initGuestCounters(panel, defaults, onChange) {
    const rows = panel.querySelector('.guest-panel__rows, .booking__guests');
    let draft;

    // 버튼은 한 번만 만들고 수량과 최소값 상태만 바꿔 키보드 포커스를 유지한다.
    const counters = fields.map(({ key, label, min }) => {
        const row = document.createElement('div');
        row.className = onChange ? 'booking__row' : 'guest-panel__row';
        row.innerHTML = `
            <span>${label}</span>
            <button type="button" aria-label="${label} 줄이기"><span aria-hidden="true"></span></button>
            <output aria-label="${label} 수"></output>
            <button type="button" aria-label="${label} 늘리기"><span class="guest-panel__plus" aria-hidden="true"></span></button>`;
        rows.append(row);
        const [minus, plus] = row.querySelectorAll('button');
        const value = row.querySelector('output');

        function update(count) {
            draft[key] = Math.max(min, count);
            value.value = draft[key];
            minus.setAttribute('aria-disabled', String(draft[key] === min));
        }

        // 초기 렌더링과 사용자 입력을 구분해 상태 갱신이 반복되지 않도록 한다.
        function change(delta) {
            const count = draft[key] + delta;
            if (count < min) return;
            if (onChange) onChange(key, count);
            else update(count);
        }

        minus.addEventListener('click', () => change(-1));
        plus.addEventListener('click', () => change(1));
        return (values) => update(values[key]);
    });

    panel.querySelector('.guest-panel__reset')?.addEventListener('click', () => {
        counters.forEach(render => render(defaults));
    });

    return function begin(values) {
        draft = onChange ? { ...values } : values;
        counters.forEach(render => render(draft));
    };
}

export function initGuests(root, defaults, { open, apply, cancel }) {
    const trigger = root.querySelector('.reservation__guests');
    const panel = root.querySelector('#guest-panel');
    const mobile = matchMedia('(width < 768px)');
    const begin = initGuestCounters(panel, defaults);

    // 예약 바 위에 공간이 부족하면 화면 중앙의 스크롤 가능한 대화상자로 연다.
    function needsModal() {
        const top = root.getBoundingClientRect().top;
        const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
        return top < Math.max(0, headerBottom) + 360 + 12 + 16;
    }

    trigger.addEventListener('click', () => {
        if (panel.open) return cancel();
        begin(open(trigger, panel, needsModal()));
    });

    panel.querySelector('.guest-panel__apply').addEventListener('click', apply);
    panel.querySelector('.guest-panel__close').addEventListener('click', () => cancel());
    panel.addEventListener('cancel', event => {
        event.preventDefault();
        cancel();
    });
    panel.addEventListener('click', event => {
        if (event.target !== panel) return;
        const { left, right, top, bottom } = panel.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right ||
            event.clientY < top || event.clientY > bottom) cancel();
    });
    window.addEventListener('resize', () => {
        if (!panel.open) return;
        if (mobile.matches) cancel(false);
        else if (panel.matches(':modal') !== needsModal()) cancel();
    });
    trigger.disabled = false;
}
