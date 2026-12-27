(() => {
    let dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    let palette = '2';
    try {
        const saved = localStorage.getItem('hsk_mastery_theme_v1');
        if (saved) dark = saved === 'dark';
        const choice = localStorage.getItem('hsk_mastery_palette_v1');
        if (['1', '2', '3', '4'].includes(choice)) palette = choice;
    } catch {
        // Fall back to the system theme when storage is unavailable.
    }
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.palette = palette;
})();
