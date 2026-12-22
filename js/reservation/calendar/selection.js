import { isPastDate } from './dates.js';
import { getToday } from '../utils.js';

// 날짜는 YYYY-MM-DD로 비교한다. 완성된 일정에서 다시 누르면 새 체크인부터 시작한다.
export function selectDate({ checkIn, checkOut }, date, today = getToday()) {
    if (isPastDate(date, today)) return { checkIn, checkOut };
    if (!checkIn || checkOut || date <= checkIn || checkIn < today) {
        return { checkIn: date, checkOut: null };
    }
    return { checkIn, checkOut: date };
}

export function isRangeComplete({ checkIn, checkOut }) {
    return Boolean(checkIn && checkOut && checkIn < checkOut);
}

// 양 끝 날짜는 원형으로 따로 표시하므로 중간 날짜만 포함한다.
export function isInRange(date, { checkIn, checkOut }) {
    return Boolean(checkIn && checkOut && date > checkIn && date < checkOut);
}

// 미리보기는 임시 예약값을 바꾸지 않고 화면에 표시할 범위만 반환한다.
export function getPreviewRange({ checkIn, checkOut }, date) {
    if (!checkIn || checkOut || !date || date <= checkIn) return null;
    return { checkIn, checkOut: date };
}
