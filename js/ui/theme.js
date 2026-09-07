const THEME_KEY = 'hsk_mastery_theme_v1';

export function createThemeController(isDarkMode) {
    const apply = (isDark) => {
        document.documentElement.classList.toggle('dark', isDark);
        localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    };

    const toggle = () => {
        isDarkMode.value = !isDarkMode.value;
    };

    return { apply, toggle };
}
