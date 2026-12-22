import { addMonths, getCalendarDays, getMonthStart } from './dates.js';
import { calculateNights, formatDate, getToday } from '../utils.js';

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
function createDay(cell, { checkIn, checkOut }) {
    if (!cell) return document.createElement('span');

    const { date, day, isPast, isToday } = cell;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar__day';
    button.dataset.date = date;
    // 날짜 선택 기능을 연결하기 전까지 탐색용 날짜는 모두 비활성화한다.
    button.disabled = true;
    button.classList.toggle('is-past', isPast);
    const label = [date, formatDate(date).slice(-3)];
    if (isToday) {
        button.classList.add('is-today');
        button.setAttribute('aria-current', 'date');
    }
    if (date === checkIn) {
        button.classList.add('is-check-in');
        label.push('체크인');
    } else if (date === checkOut) {
        button.classList.add('is-check-out');
        label.push('체크아웃');
    } else if (date > checkIn && date < checkOut) {
        button.classList.add('is-in-range');
        label.push('숙박 기간');
    }
    button.setAttribute('aria-label', label.join(' '));
    const number = document.createElement('span');
    number.textContent = day;
    button.append(number);
    return button;
}

// 매월 같은 7열 6행을 사용해 양쪽 달력의 요일과 주차를 맞춘다.
function createMonth(start, values, today) {
    const month = document.createElement('div');
    month.className = 'calendar__month';
    const title = document.createElement('h4');
    title.textContent = `${start.slice(0, 4)}년 ${Number(start.slice(5, 7))}월`;
    const days = document.createElement('div');
    days.className = 'calendar__days';
    for (const cell of getCalendarDays(start, today)) {
        days.append(createDay(cell, values));
    }
    month.append(title, createWeekdays(), days);
    return month;
}

function renderSummary(calendar, { checkIn, checkOut }) {
    calendar.querySelector('[data-calendar-range]').textContent =
        `${formatDate(checkIn)}   —   ${formatDate(checkOut)}`;
    calendar.querySelector('[data-calendar-nights]').textContent =
        `${calculateNights(checkIn, checkOut)}박`;
}

// 탐색 중인 월과 확정된 숙박 일정을 분리해 월 이동 시 예약 요약을 유지한다.
export function renderCalendar(calendar, values, monthCount, start = getMonthStart(values.checkIn)) {
    const today = getToday();
    const months = document.createDocumentFragment();
    for (let index = 0; index < monthCount; index++) {
        months.append(createMonth(addMonths(start, index), values, today));
    }
    calendar.querySelector('[data-months]').replaceChildren(months);
    calendar.querySelector('[data-month-status]').textContent =
        Array.from(calendar.querySelectorAll('h4'), title => title.textContent).join(', ');
    renderSummary(calendar, values);
}
