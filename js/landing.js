import foundationTemplate from './templates/landing/foundation.js';
import featuresTemplate from './templates/landing/features.js?v=20261227-3';
import { mountPalettePicker } from './ui/palette.js';
import levelsTemplate from './templates/landing/levels.js';
import { stepsTemplate, studyCallToActionTemplate } from './templates/landing/getting-started.js';
import { siteFooterTemplate } from './templates/site-footer.js?v=20261227-2';

const features = document.getElementById('features');
const steps = document.getElementById('how');
features.insertAdjacentHTML('beforebegin', foundationTemplate);
features.innerHTML = featuresTemplate;
document.getElementById('levels').innerHTML = levelsTemplate;
steps.innerHTML = stepsTemplate;
steps.insertAdjacentHTML('afterend', studyCallToActionTemplate);
document.getElementById('main-content').insertAdjacentHTML('afterend', siteFooterTemplate());
mountPalettePicker();

const themeButton = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const menuButton = document.getElementById('landing-menu-toggle');
const menu = document.getElementById('landing-navigation');

function syncTheme() {
    const dark = document.documentElement.classList.contains('dark');
    document.querySelector('meta[name="theme-color"]').content = dark ? '#5146d9' : getComputedStyle(document.body).backgroundColor;
    themeButton?.setAttribute('aria-pressed', String(dark));
    if (themeIcon) themeIcon.className = dark ? 'fa-regular fa-sun' : 'fa-regular fa-moon';
}
themeButton?.addEventListener('click', () => {
    const dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('hsk_mastery_theme_v1', dark ? 'dark' : 'light'); } catch { /* Theme still works for this visit. */ }
    syncTheme();
});
syncTheme();
document.getElementById('palette-picker').addEventListener('click', syncTheme);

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
    if (!event.target.closest('.lp-header') || event.target.closest('.palette-picker')) closeMenu();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.classList.contains('is-open')) closeMenu(true);
});
window.matchMedia('(min-width: 901px)').addEventListener('change', event => { if (event.matches) closeMenu(); });
document.querySelectorAll('[data-social-placeholder]').forEach(link => {
    link.addEventListener('click', event => event.preventDefault());
});
