import test from 'node:test';
import assert from 'node:assert/strict';
import { selectDate, getPreviewRange, isRangeComplete, isInRange } from '../js/reservation/calendar/selection.js';
import { calculateNights } from '../js/reservation/utils.js';

const today = '2026-12-23';
const initial = Object.freeze({ checkIn: today, checkOut: '2026-12-24' });
const pending = Object.freeze({ checkIn: '2027-01-19', checkOut: null });

test('과거는 무시하고 오늘부터 새 일정을 시작한다', () => {
    assert.deepEqual(selectDate(initial, '2026-12-22', today), initial);
    assert.deepEqual(selectDate(initial, today, today), { checkIn: today, checkOut: null });
    assert.deepEqual(selectDate(initial, pending.checkIn, today), pending);
});

test('같은 날은 대기 상태를 유지하고 앞선 날짜는 체크인을 변경한다', () => {
    assert.deepEqual(selectDate(pending, pending.checkIn, today), pending);
    assert.deepEqual(selectDate(pending, '2027-01-18', today), { checkIn: '2027-01-18', checkOut: null });
    assert.equal(isRangeComplete(pending), false);
});

test('미리보기는 날짜를 확정하지 않고 두 끝점을 제외한 기간을 구한다', () => {
    const preview = getPreviewRange(pending, '2027-01-22');
    assert.equal(isInRange('2027-01-19', preview), false);
    assert.equal(isInRange('2027-01-20', preview), true);
    assert.equal(isInRange('2027-01-22', preview), false);
    assert.equal(getPreviewRange(pending, '2027-01-18'), null);
    assert.equal(getPreviewRange(initial, '2027-01-22'), null);
    assert.equal(pending.checkOut, null);
});

for (const [start, end, nights] of [
    ['2027-01-19', '2027-01-20', 1],
    ['2027-01-19', '2027-01-22', 3],
    ['2027-01-29', '2027-02-03', 5],
    ['2026-12-30', '2027-01-02', 3],
    ['2028-02-28', '2028-03-01', 2],
]) {
    test(`${start} ~ ${end} 선택 시 ${nights}박`, () => {
        const first = selectDate(initial, start, today);
        const range = selectDate(first, end, today);
        assert.ok(isRangeComplete(range));
        assert.equal(calculateNights(range.checkIn, range.checkOut), nights);
        assert.deepEqual(selectDate(range, start, today), first);
    });
}
