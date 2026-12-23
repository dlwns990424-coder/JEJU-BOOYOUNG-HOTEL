import { addDays, getToday } from '../utils.js';

const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

// 달력별로 날짜 한 칸만 Tab 순서에 두고, 방향키로 이동해도 선택값은 유지한다.
export function initDayFocus(months, changeMonth, clearPreview) {
    function setTabStop(button) {
        const previous = months.querySelector('[tabindex="0"]');
        if (previous) previous.tabIndex = -1;
        if (button) button.tabIndex = 0;
    }

    function findDay(date) {
        return months.querySelector(`[data-date="${date}"]:enabled`);
    }

    // 작은 화면에서는 포커스가 가려질 때만 가장 가까운 위치로 스크롤한다.
    function focusDay(button) {
        if (!button) return;
        setTabStop(button);
        button.focus({ preventScroll: true });
        button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }

    months.addEventListener('keydown', event => {
        const date = event.target.dataset.date;
        if (!date || !Object.hasOwn(steps, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        clearPreview?.();
        const offset = steps[event.key];
        const target = addDays(date, offset);
        if (target < getToday() || target.length !== 10) return;
        // PC는 두 달을 함께 표시하므로 화면에 없는 날짜로 갈 때만 월을 바꾼다.
        if (!findDay(target)) changeMonth(Math.sign(offset));
        focusDay(findDay(target));
    });

    return { setTabStop, findDay, focusDay };
}
