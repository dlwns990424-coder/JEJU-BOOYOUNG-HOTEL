const fields = [
    { key: 'rooms', label: '객실', min: 1 },
    { key: 'adults', label: '성인', min: 1 },
    { key: 'children', label: '아동', min: 0 },
];

// 카운터는 한 번만 만들고, 조작할 때 바뀐 항목만 예약 상태에 전달한다.
export function initGuestCounters(panel, onChange) {
    const rows = panel.querySelector('.booking__guests');
    const counters = fields.map(({ key, label, min }) => {
        const row = document.createElement('div');
        row.className = 'booking__row';
        row.innerHTML = `
            <span>${label}</span>
            <button type="button" aria-label="${label} 줄이기"><span aria-hidden="true"></span></button>
            <output aria-label="${label} 수"></output>
            <button type="button" aria-label="${label} 늘리기"><span class="booking__plus" aria-hidden="true"></span></button>`;
        rows.append(row);
        const [minus, plus] = row.querySelectorAll(':scope > button');
        if (key === 'children') initChildAgeInfo(panel, row);
        const value = row.querySelector('output');
        let count;

        minus.addEventListener('click', () => {
            if (count > min) onChange(key, count - 1);
        });
        plus.addEventListener('click', () => onChange(key, count + 1));

        // 버튼을 교체하지 않아 수량을 바꾼 뒤에도 키보드 포커스가 유지된다.
        return values => {
            count = values[key];
            value.value = count;
            minus.setAttribute('aria-disabled', String(count === min));
        };
    });

    return values => counters.forEach(render => render(values));
}

// 연령 안내만 먼저 닫고, 바깥 버튼을 클릭했을 때는 포커스를 빼앗지 않는다.
function initChildAgeInfo(panel, row) {
    row.classList.add('booking__children');
    const label = row.firstElementChild;
    label.insertAdjacentHTML('beforeend', `
        <button type="button" class="booking__help" aria-label="어린이 연령 정보"
            aria-expanded="false" aria-controls="child-age"></button>
        <span class="booking__age" id="child-age" hidden>
            <strong>어린이 연령 정보</strong>
            <span>· 어린이 : 4세~12세</span>
            <button type="button" aria-label="어린이 연령 정보 닫기">×</button>
        </span>`);
    const trigger = label.querySelector('.booking__help');
    const info = label.querySelector('.booking__age');
    function toggle(open) {
        info.hidden = !open;
        trigger.setAttribute('aria-expanded', String(open));
    }
    trigger.addEventListener('click', () => toggle(info.hidden));
    info.querySelector('button').addEventListener('click', () => {
        toggle(false);
        trigger.focus({ preventScroll: true });
    });
    label.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || info.hidden) return;
        event.preventDefault();
        toggle(false);
        trigger.focus({ preventScroll: true });
    });
    document.addEventListener('click', event => {
        if (!info.hidden && !label.contains(event.target)) toggle(false);
    });
    panel.addEventListener('close', () => toggle(false));
}
