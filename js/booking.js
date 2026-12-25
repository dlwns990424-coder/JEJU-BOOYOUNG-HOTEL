(() => {
    const trigger = document.querySelector('.booking-trigger');
    const panel = document.querySelector('#booking');
    const close = panel.querySelector('.booking__header button');

    trigger.disabled = false;
    trigger.addEventListener('click', () => {
        panel.showModal();
        panel.scrollTop = 0;
    });

    // 닫힘 효과가 끝날 때까지 모달 포커스를 유지하고 모션 감소 시 즉시 닫는다.
    async function dismiss() {
        if (!panel.open || panel.classList.contains('is-closing')) return;
        panel.classList.add('is-closing');
        await Promise.allSettled(panel.getAnimations().map(animation => animation.finished));
        panel.close();
        panel.classList.remove('is-closing');
    }

    close.addEventListener('click', dismiss);
    panel.addEventListener('cancel', event => {
        event.preventDefault();
        dismiss();
    });
    panel.addEventListener('click', event => {
        const bounds = panel.getBoundingClientRect();
        if (event.target === panel && (event.clientX < bounds.left || event.clientY < bounds.top)) dismiss();
    });
})();
