const names = ['Lavender & cam', 'Ngọc trai & xanh lá', 'Navy & neon', 'Trắng ngà & royal'];
const swatch = '<span class="palette-swatch" aria-hidden="true"><i></i><i></i><i></i></span>';

export function mountPalettePicker() {
    const root = document.documentElement;
    const picker = document.getElementById('palette-picker');
    picker.innerHTML = `
        <summary title="Chọn bảng màu sáng">
            ${swatch}<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
        </summary>
        <div class="palette-panel" role="group" aria-label="Bảng màu sáng">
            <strong>Bảng màu sáng</strong>
            ${names.map((name, i) => `
                <button type="button" data-palette="${i + 1}">
                    ${swatch}<span>${i + 1}. ${name}</span>
                    <i class="fa-solid fa-check" aria-hidden="true"></i>
                </button>`).join('')}
        </div>`;
    const trigger = picker.querySelector('summary');
    const choices = picker.querySelectorAll('button');

    function sync() {
        const current = root.dataset.palette;
        trigger.setAttribute('aria-label', `Chọn bảng màu sáng, đang dùng ${current}. ${names[current - 1]}`);
        choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.palette === current)));
    }
    function close() {
        picker.open = false;
        trigger.focus({ preventScroll: true });
    }
    picker.addEventListener('click', event => {
        const choice = event.target.closest('button');
        if (!choice) return;
        root.dataset.palette = choice.dataset.palette;
        try { localStorage.setItem('hsk_mastery_palette_v1', root.dataset.palette); } catch { /* This visit only. */ }
        sync();
        close();
    });
    picker.addEventListener('keydown', event => {
        if (event.key === 'Escape' && picker.open) close();
    });
    const dismiss = event => {
        if (!picker.contains(event.target)) picker.open = false;
    };
    document.addEventListener('click', dismiss);
    document.addEventListener('focusin', dismiss);
    sync();
}
