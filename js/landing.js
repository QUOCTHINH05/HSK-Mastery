const themeButton = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const menuButton = document.getElementById('landing-menu-toggle');
const menu = document.getElementById('landing-navigation');

function syncTheme() {
    const dark = document.documentElement.classList.contains('dark');
    themeButton?.setAttribute('aria-pressed', String(dark));
    if (themeIcon) themeIcon.className = dark ? 'fa-regular fa-sun' : 'fa-regular fa-moon';
}
themeButton?.addEventListener('click', () => {
    const dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('hsk_mastery_theme_v1', dark ? 'dark' : 'light'); } catch { /* Theme still works for this visit. */ }
    syncTheme();
});
syncTheme();

function closeMenu(restoreFocus = false) {
    menu?.classList.remove('is-open');
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', 'Mở menu');
    if (restoreFocus) menuButton?.focus();
}
menuButton?.addEventListener('click', () => {
    const open = menu?.classList.toggle('is-open');
    menuButton.setAttribute('aria-expanded', String(Boolean(open)));
    menuButton.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
});
menu?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('click', event => {
    if (!event.target.closest('.lp-header')) closeMenu();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.classList.contains('is-open')) closeMenu(true);
});
window.matchMedia('(min-width: 761px)').addEventListener('change', event => { if (event.matches) closeMenu(); });
document.querySelectorAll('[data-social-placeholder]').forEach(link => {
    link.addEventListener('click', event => event.preventDefault());
});
