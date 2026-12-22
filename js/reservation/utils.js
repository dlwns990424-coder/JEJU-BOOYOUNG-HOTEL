const dayInMs = 24 * 60 * 60 * 1000;
const seoulDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

// 접속 기기의 시간대와 상관없이 호텔이 있는 한국의 날짜를 기준으로 한다.
export function getToday(now = new Date()) {
    const parts = Object.fromEntries(seoulDate.formatToParts(now).map(({ type, value }) => [type, value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
}

// 날짜끼리 계산할 때는 UTC 자정을 사용해 일광 절약 시간의 영향을 피한다.
export function parseDate(value) {
    const date = new Date(`${value}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new RangeError('유효한 YYYY-MM-DD 날짜가 필요합니다.');
    }
    return date;
}

export function addDays(value, days) {
    const date = parseDate(value);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

export function formatDate(value) {
    const weekday = '일월화수목금토'[parseDate(value).getUTCDay()];
    return `${value.slice(5).replace('-', '.')} (${weekday})`;
}

// 숙박 일수는 별도 상태로 저장하지 않고 확정된 두 날짜에서 구한다.
export function calculateNights(checkIn, checkOut) {
    return (parseDate(checkOut) - parseDate(checkIn)) / dayInMs;
}
