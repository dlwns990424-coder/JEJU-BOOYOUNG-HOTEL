'use strict';

function initLocation(section) {
    const button = section.querySelector('.location__copy');
    const address = section.querySelector('.location__address span');
    const toast = section.querySelector('.location__toast');
    let timer;

    // 연속으로 복사하면 마지막 결과를 기준으로 2초 동안 안내한다.
    function showToast(message) {
        clearTimeout(timer);
        toast.textContent = message;
        toast.classList.add('is-visible');
        timer = setTimeout(() => toast.classList.remove('is-visible'), 2000);
    }

    // 표시된 주소만 복사하고 브라우저가 복사를 차단하면 직접 선택할 수 있도록 안내한다.
    async function copyAddress() {
        try {
            await navigator.clipboard.writeText(address.textContent.trim());
            showToast('주소가 클립보드에 복사되었습니다.');
        } catch {
            showToast('주소를 직접 선택해 복사해 주세요.');
        }
    }

    button.addEventListener('click', copyAddress);
}

document.querySelectorAll('.location').forEach(initLocation);
