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
        const [minus, plus] = row.querySelectorAll('button');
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
