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
    let draft = null;

    return {
        get current() {
            return confirmed;
        },

        // 선택창을 열 때마다 복사본을 전달한다. 취소한 값은 다음 창으로 넘어가지 않는다.
        begin() {
            draft = { ...confirmed };
            return draft;
        },

        // 검사를 통과해야만 확정한다. 실패하면 임시값을 남겨 수정할 수 있게 한다.
        apply() {
            if (!draft) throw new Error('먼저 예약 조건 편집을 시작해 주세요.');
            validate(draft);
            confirmed = Object.freeze({ ...draft });
            draft = null;
            return confirmed;
        },

        cancel() {
            draft = null;
        },
    };
}
