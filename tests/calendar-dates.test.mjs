import test from 'node:test';
import assert from 'node:assert/strict';
import { getToday } from '../js/reservation/utils.js';
import {
    addMonths, getCalendarDays, getDaysInMonth, getMonthStart, isPastDate,
} from '../js/reservation/calendar/dates.js';

test('월말에서 이동해도 대상 월의 첫날을 반환한다', () => {
    assert.equal(getMonthStart('2028-02-29'), '2028-02-01');
    assert.equal(addMonths('2027-01-31', 1), '2027-02-01');
    assert.equal(addMonths('2028-03-31', -1), '2028-02-01');
    assert.equal(addMonths('2026-12-31', 1), '2027-01-01');
    assert.equal(addMonths('2027-01-01', -1), '2026-12-01');
});

test('평년, 윤년, 세기 전환 및 30일과 31일을 구분한다', () => {
    for (const [month, count] of [
        ['2027-02', 28], ['2028-02', 29], ['2000-02', 29],
        ['2100-02', 28], ['2027-04', 30], ['2027-12', 31],
    ]) {
        assert.equal(getDaysInMonth(month + '-01'), count);
    }
});

test('2027년 1월은 금요일부터 여섯째 주 일요일까지 채운다', () => {
    const cells = getCalendarDays('2027-01-19', '2027-01-19');
    assert.equal(cells.length, 42);
    assert.deepEqual(cells.slice(0, 5), Array(5).fill(null));
    assert.equal(cells[5].date, '2027-01-01');
    assert.equal(cells[35].day, 31);
    assert.deepEqual(cells.slice(36), Array(6).fill(null));
    assert.equal(cells.filter(cell => cell?.isPast).length, 18);
    assert.deepEqual(cells[23], { date: '2027-01-19', day: 19, isToday: true, isPast: false });
});

test('일요일에 시작하는 4주짜리 달도 42칸을 유지한다', () => {
    const cells = getCalendarDays('2026-02-01', '2026-01-31');
    assert.equal(cells[0].day, 1);
    assert.equal(cells[27].day, 28);
    assert.deepEqual(cells.slice(28), Array(14).fill(null));
    assert.ok(cells.filter(Boolean).every(day => !day.isPast && !day.isToday));
});

test('한국 자정에 어제와 오늘의 구분이 바뀐다', () => {
    const before = getToday(new Date('2028-02-28T14:59:59Z'));
    const after = getToday(new Date('2028-02-28T15:00:00Z'));
    assert.equal(before, '2028-02-28');
    assert.equal(after, '2028-02-29');
    assert.equal(isPastDate(before, before), false);
    assert.equal(isPastDate(before, after), true);
    assert.equal(getCalendarDays(after, after).find(cell => cell?.isToday).day, 29);
});

test('잘못된 날짜와 월 이동값은 거부한다', () => {
    assert.throws(() => getCalendarDays('2027-02-29'), RangeError);
    assert.throws(() => getMonthStart('2027-13-01'), RangeError);
    assert.throws(() => addMonths('2027-01-01', 1.5), RangeError);
    assert.throws(() => addMonths('9999-12-01', 1), RangeError);
});
