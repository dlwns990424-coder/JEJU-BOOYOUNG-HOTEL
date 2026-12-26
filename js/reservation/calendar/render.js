import { addMonths, getCalendarDays, getMonthStart } from './dates.js';
import { calculateNights, formatDate, getToday } from '../utils.js';
import { isInRange, isRangeComplete } from './selection.js';

function createWeekdays() {
    const row = document.createElement('div');
    row.className = 'calendar__weekdays';
    for (const weekday of '일월화수목금토') {
        const label = document.createElement('span');
        label.textContent = weekday;
        row.append(label);
    }
    return row;
}

// 빈칸에는 버튼을 만들지 않는다. 날짜 셀과 원형 숫자를 분리해 구간 배경을 연결한다.
function createDay(cell) {
    if (!cell) return document.createElement('span');

    const { date, day, isPast, isToday } = cell;
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    button.className = 'calendar__day';
    button.dataset.date = date;
    button.disabled = isPast;
    button.classList.toggle('is-past', isPast);
    const [year, month] = date.split('-');
    button.dataset.label = `${year}년 ${Number(month)}월 ${day}일 ${formatDate(date).at(-2)}요일`;
    if (isToday) {
        button.classList.add('is-today');
        button.setAttribute('aria-current', 'date');
    }
    const number = document.createElement('span');
    number.textContent = day;
    button.append(number);
    return button;
}

// 매월 같은 7열 6행을 사용해 양쪽 달력의 요일과 주차를 맞춘다.
function createMonth(start, today) {
    const month = document.createElement('div');
    month.className = 'calendar__month';
    const title = document.createElement('h3');
    title.textContent = `${start.slice(0, 4)}년 ${Number(start.slice(5, 7))}월`;
    const days = document.createElement('div');
    days.className = 'calendar__days';
    for (const cell of getCalendarDays(start, today)) {
        days.append(createDay(cell));
    }
    month.append(title, createWeekdays(), days);
    return month;
}

// 미리보기에서는 체크인부터 마우스가 가리키는 날짜까지만 색을 연결한다.
export function renderPreview(months, range) {
    for (const button of months.querySelectorAll('[data-date]')) {
        const { date } = button.dataset;
        button.classList.toggle('is-preview-start', date === range?.checkIn);
        button.classList.toggle('is-preview-end', date === range?.checkOut);
        button.classList.toggle('is-preview', Boolean(range && isInRange(date, range)));
    }
}

// 기존 버튼을 유지해 선택할 때마다 포커스와 월 전환 애니메이션이 초기화되지 않게 한다.
export function renderSelection(calendar, values) {
    const { checkIn, checkOut } = values;
    const complete = isRangeComplete(values);
    renderPreview(calendar, null);
    for (const button of calendar.querySelectorAll('[data-date]')) {
        const { date, label } = button.dataset;
        const start = date === checkIn;
        const end = date === checkOut;
        const middle = isInRange(date, values);
        button.classList.toggle('is-check-in', start);
        button.classList.toggle('is-check-out', end);
        button.classList.toggle('is-in-range', middle);
        button.classList.toggle('is-single', start && !complete);
        const status = start ? '체크인' : end ? '체크아웃' : middle ? '숙박 기간' : '';
        button.setAttribute('aria-label', status ? `${label} ${status}` : label);
    }

    // 초기화 직후에는 빈 날짜를 변환하지 않고 다음 선택을 안내한다.
    const startText = checkIn ? formatDate(checkIn) : '날짜 선택';
    const endText = complete ? formatDate(checkOut) : '날짜 선택';
    // PC와 태블릿은 한 줄로, 모바일은 체크인과 체크아웃을 각각 표시한다.
    const range = calendar.querySelector('[data-calendar-range]');
    if (range) {
        range.textContent = `${startText}   —   ${endText}`;
    } else {
        calendar.querySelector('[data-calendar-start]').textContent = startText;
        calendar.querySelector('[data-calendar-end]').textContent = endText;
    }
    const nights = calendar.querySelector('[data-calendar-nights]');
    nights.hidden = !complete;
    nights.textContent = complete ? `${calculateNights(checkIn, checkOut)}박` : '';
    const hint = calendar.querySelector('.calendar__hint');
    hint.hidden = complete;
    hint.textContent = checkIn ? '체크아웃 날짜를 선택해 주세요.' : '체크인 날짜를 선택해 주세요.';
    calendar.querySelector('.calendar__reset').disabled = !checkIn;
    calendar.querySelector('.calendar__apply').disabled = !complete;
}

// 탐색 중인 월과 확정된 숙박 일정을 분리해 월 이동 시 예약 요약을 유지한다.
export function renderCalendar(calendar, values, monthCount, start = getMonthStart(values.checkIn)) {
    const today = getToday();
    const months = document.createDocumentFragment();
    for (let index = 0; index < monthCount; index++) {
        months.append(createMonth(addMonths(start, index), today));
    }
    calendar.querySelector('[data-months]').replaceChildren(months);
    calendar.querySelector('[data-month-status]').textContent =
        Array.from(calendar.querySelectorAll('.calendar__month h3'), title => title.textContent).join(', ');
    renderSelection(calendar, values);
}
