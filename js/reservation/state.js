import { addDays, calculateNights, getToday } from './utils.js';

export const propertyNames = Object.freeze({ hotel: '부영호텔', resort: '부영리조트' });

function validate(values) {
    if (!Object.hasOwn(propertyNames, values.property)) {
        throw new RangeError('숙소를 확인해 주세요.');
    }
    if (calculateNights(values.checkIn, values.checkOut) < 1 || values.checkIn < getToday()) {
        throw new RangeError('오늘 이후의 체크인과 그 다음 날 이후의 체크아웃을 선택해 주세요.');
    }
    const { rooms, adults, children } = values;
    if (![rooms, adults, children].every(Number.isSafeInteger) || rooms < 1 || adults < 1 || children < 0) {
        throw new RangeError('객실 수와 인원을 확인해 주세요.');
    }
}

// 예약 패널과 달력, 확인 창이 공유할 확정값은 페이지를 열 때 한 번 만든다.
export function createReservationState() {
    const today = getToday();
    let confirmed = Object.freeze({
        property: 'hotel',
        checkIn: today,
        checkOut: addDays(today, 1),
        rooms: 1,
        adults: 2,
        children: 0,
    });

    return {
        get current() {
            return confirmed;
        },

        // 변경된 조건만 합치고 검증이 끝난 뒤에만 기존 확정값을 교체한다.
        apply(changes) {
            const next = { ...confirmed, ...changes };
            validate(next);
            confirmed = Object.freeze(next);
            return confirmed;
        },
    };
}
