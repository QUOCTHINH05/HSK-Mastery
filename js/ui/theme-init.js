(() => {
    let dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    try {
        const saved = localStorage.getItem('hsk_mastery_theme_v1');
        if (saved) dark = saved === 'dark';
    } catch {
        // Fall back to the system theme when storage is unavailable.
    }
    document.documentElement.classList.toggle('dark', dark);
})();
