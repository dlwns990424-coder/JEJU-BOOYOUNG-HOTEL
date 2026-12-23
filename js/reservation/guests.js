const fields = [
    { key: 'rooms', label: '객실', min: 1 },
    { key: 'adults', label: '성인', min: 1 },
    { key: 'children', label: '아동', min: 0 },
];

export function initGuests(root, defaults, { open, apply, cancel }) {
    const trigger = root.querySelector('.reservation__guests');
    const panel = root.querySelector('#guest-panel');
    const rows = panel.querySelector('.guest-panel__rows');
    const mobile = matchMedia('(width < 768px)');
    let draft;

    // 버튼은 한 번만 만들고 수량과 최소값 상태만 바꿔 키보드 포커스를 유지한다.
    const counters = fields.map(({ key, label, min }) => {
        const row = document.createElement('div');
        row.className = 'guest-panel__row';
        row.innerHTML = `
            <span>${label}</span>
            <button type="button" aria-label="${label} 줄이기"><span>−</span></button>
            <output aria-label="${label} 수"></output>
            <button type="button" aria-label="${label} 늘리기"><span>+</span></button>`;
        rows.append(row);
        const [minus, plus] = row.querySelectorAll('button');
        const value = row.querySelector('output');

        function update(count) {
            draft[key] = Math.max(min, count);
            value.value = draft[key];
            minus.setAttribute('aria-disabled', String(draft[key] === min));
        }

        minus.addEventListener('click', () => {
            if (draft[key] > min) update(draft[key] - 1);
        });
        plus.addEventListener('click', () => update(draft[key] + 1));
        return (values) => update(values[key]);
    });

    // 예약 바 위에 공간이 부족하면 화면 중앙의 스크롤 가능한 대화상자로 연다.
    function needsModal() {
        const top = root.getBoundingClientRect().top;
        const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
        return top < Math.max(0, headerBottom) + 360 + 12 + 16;
    }

    trigger.addEventListener('click', () => {
        if (panel.open) return cancel();
        draft = open(trigger, panel, needsModal());
        counters.forEach(render => render(draft));
    });

    panel.querySelector('.guest-panel__reset').addEventListener('click', () => {
        counters.forEach(render => render(defaults));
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
