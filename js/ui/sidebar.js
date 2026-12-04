export const navigationGroups = [
    { label: 'Học tập', items: [
        { view: 'dashboard', label: 'Góc học tập', icon: 'fa-solid fa-layer-group', description: 'Chọn cấp độ và bắt đầu luyện tập' },
        { view: 'dictionary', label: 'Từ điển', icon: 'fa-solid fa-book-open', description: 'Khám phá kho từ vựng HSK của bạn' },
        { view: 'notebook', label: 'Collections', icon: 'fa-regular fa-bookmark', description: 'Những từ bạn muốn ghi nhớ' },
    ] },
    { label: 'Trợ lý AI', ai: true, items: [
        { view: 'tutor', label: 'AI Tutor', icon: 'fa-regular fa-comments', description: 'Hỏi đáp, giải thích và luyện hội thoại' },
        { view: 'scan', label: 'Scan & Translate', icon: 'fa-solid fa-expand', description: 'Nhận dạng và dịch văn bản từ ảnh' },
        { view: 'ai-quiz', label: 'AI Quiz', icon: 'fa-solid fa-wand-magic-sparkles', description: 'Bài luyện tập được tạo riêng theo cấp độ' },
    ] },
    { label: 'Công cụ', items: [
        { view: 'reader', label: 'Đọc văn bản', icon: 'fa-solid fa-align-left', description: 'Lắng nghe và luyện đọc tiếng Trung' },
        { view: 'voice', label: 'Giọng đọc', icon: 'fa-solid fa-microphone-lines', description: 'Chọn giọng đọc phù hợp với bạn' },
        { view: 'records', label: 'Kỷ lục', icon: 'fa-solid fa-chart-simple', description: 'Nhìn lại những kết quả tốt nhất' },
    ] },
];

/** Desktop pushes content; the mobile drawer traps focus and locks background scroll. */
export function createSidebarController({ reactive, nextTick, window, document }) {
    const media = window.matchMedia('(max-width: 1023px)');
    const state = reactive({ mobile: media.matches, open: !media.matches });
    let desktopOpen = true;
    let locked = false;
    let previousOverflow = '';

    function syncScroll() {
        const shouldLock = state.mobile && state.open;
        if (shouldLock && !locked) {
            previousOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            locked = true;
        } else if (!shouldLock && locked) {
            document.body.style.overflow = previousOverflow;
            locked = false;
        }
    }
    async function focusToggle() {
        await nextTick();
        document.getElementById('sidebar-toggle')?.focus();
    }
    function close() {
        state.open = false;
        if (!state.mobile) desktopOpen = false;
        syncScroll();
        void focusToggle();
    }
    async function toggle() {
        if (state.open) { close(); return; }
        state.open = true;
        if (!state.mobile) desktopOpen = true;
        syncScroll();
        await nextTick();
        // Wait for the drawer's hidden -> visible style to reach layout before focusing.
        if (state.mobile && state.open) window.requestAnimationFrame(() => {
            if (state.mobile && state.open) document.getElementById('sidebar-close')?.focus();
        });
    }
    function navigated() { if (state.mobile && state.open) close(); }
    function resize(event) {
        const drawerHadFocus = document.getElementById('app-sidebar')?.contains(document.activeElement);
        state.mobile = event.matches;
        state.open = state.mobile ? false : desktopOpen;
        syncScroll();
        if (!state.open && drawerHadFocus) void focusToggle();
    }
    function keydown(event) {
        if (!state.open) return;
        if (event.key === 'Escape') { event.preventDefault(); close(); return; }
        if (!state.mobile || event.key !== 'Tab') return;
        const elements = [...(document.getElementById('app-sidebar')?.querySelectorAll(
            'button:not(:disabled), a[href], [tabindex="0"]') || [])].filter(el => el.getClientRects().length);
        const first = elements[0], last = elements.at(-1);
        if (!first) return;
        if (!elements.includes(document.activeElement)) {
            event.preventDefault(); (event.shiftKey ? last : first).focus();
        } else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    media.addEventListener('change', resize);
    window.addEventListener('keydown', keydown);
    function dispose() {
        state.open = false; syncScroll();
        media.removeEventListener('change', resize);
        window.removeEventListener('keydown', keydown);
    }
    return { state, toggle, close, navigated, dispose };
}
