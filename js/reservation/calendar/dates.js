import { getToday, parseDate } from '../utils.js';

// 4~6주인 달을 모두 6행으로 맞춰 두 달을 나란히 표시할 때 높이를 유지한다.
const calendarSize = 7 * 6;

export function getMonthStart(value) {
    parseDate(value);
    return value.slice(0, 8) + '01';
}

// 월 이동은 항상 대상 월의 1일을 반환한다. 1월 31일에서 2월을 건너뛰는 현상을 막는다.
export function addMonths(value, offset) {
    if (!Number.isInteger(offset)) throw new RangeError('이동할 개월 수는 정수여야 합니다.');
    const date = parseDate(value);
    date.setUTCMonth(date.getUTCMonth() + offset, 1);
    if (!(date.getUTCFullYear() >= 0 && date.getUTCFullYear() <= 9999)) {
        throw new RangeError('이동한 연도가 YYYY-MM-DD 범위를 벗어났습니다.');
    }
    return date.toISOString().slice(0, 10);
}

// 다음 달의 0일은 이번 달의 마지막 날이다. 윤년도 같은 방식으로 처리한다.
export function getDaysInMonth(value) {
    const date = parseDate(value);
    date.setUTCMonth(date.getUTCMonth() + 1, 0);
    return date.getUTCDate();
}

// 검증된 YYYY-MM-DD 문자열은 시간대 변환 없이 날짜 순서대로 비교할 수 있다.
export function isPastDate(value, today = getToday()) {
    parseDate(value);
    parseDate(today);
    return value < today;
}

// 한 달을 생성하는 동안 같은 한국 날짜를 기준으로 사용한다.
// 일요일은 0번 칸이다. 앞뒤의 다른 달 날짜는 화면에서 빈칸으로 남긴다.
export function getCalendarDays(value, today = getToday()) {
    const start = getMonthStart(value);
    const firstWeekday = parseDate(start).getUTCDay();
    const count = getDaysInMonth(start);
    const cells = Array(calendarSize).fill(null);

    for (let day = 1; day <= count; day++) {
        const date = start.slice(0, 8) + String(day).padStart(2, '0');
        cells[firstWeekday + day - 1] = {
            date,
            day,
            isToday: date === today,
            isPast: isPastDate(date, today),
        };
    }
    return cells;
}
