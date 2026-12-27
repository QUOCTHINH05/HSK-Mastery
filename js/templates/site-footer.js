const footerLinks = [
    { view: 'dashboard', label: 'Góc học tập' },
    { view: 'dictionary', label: 'Từ điển HSK' },
    { view: 'notebook', label: 'Collections' },
    { view: 'reader', label: 'Đọc văn bản' },
    { view: 'tutor', label: 'AI Tutor', ai: true },
    { view: 'scan', label: 'Scan &amp; Translate', ai: true },
    { view: 'ai-quiz', label: 'AI Quiz', ai: true },
    { view: 'readings', label: 'Bài đọc' },
];

export function siteFooterTemplate({ studyPage = false } = {}) {
    const links = footerLinks.map(({ view, label, ai }) => {
        if (!studyPage) return `<a href="app.html#${view}" data-app-view="${view}">${label}</a>`;

        const visibility = ai ? ' v-if="AI_CONFIG.enabled"' : '';
        return `<button type="button"${visibility} @click="openFooterView('${view}')">${label}</button>`;
    }).join('\n                    ');
    const socialLinkAttribute = studyPage ? '@click.prevent' : 'data-social-placeholder';

    return `
<footer class="site-footer" aria-label="Thông tin HSK Mastery">
    <div class="site-footer-inner">
        <div class="site-footer-grid">
            <div class="site-footer-about">
                <a href="index.html" class="site-footer-brand"><span class="site-footer-brand-icon" aria-hidden="true"><i class="fa-solid fa-dragon"></i></span>HSK Mastery.</a>
                <p class="site-footer-description">Góc học tiếng Trung dành cho người Việt.<br>Học từng chút, vững vàng mỗi ngày.</p>
            </div>
            <div>
                <h2>Khám phá &amp; học tập</h2>
                <nav class="site-footer-links" aria-label="Liên kết tính năng">
                    ${links}
                </nav>
            </div>
            <div class="site-footer-contact">
                <h2>Kết nối với chúng tôi</h2>
                <a class="site-footer-email" href="mailto:hskmasterysupport@gmail.com"><i class="fa-regular fa-envelope" aria-hidden="true"></i><span>hskmasterysupport@gmail.com</span></a>
                <div class="site-footer-socials">
                    <a href="#" ${socialLinkAttribute} aria-label="Facebook HSK Mastery — liên kết minh họa" title="Facebook — sắp cập nhật"><i class="fa-brands fa-facebook-f" aria-hidden="true"></i>Facebook</a>
                    <a href="#" ${socialLinkAttribute} aria-label="TikTok HSK Mastery — liên kết minh họa" title="TikTok — sắp cập nhật"><i class="fa-brands fa-tiktok" aria-hidden="true"></i>TikTok</a>
                </div>
            </div>
        </div>
        <div class="site-footer-bottom"><p>© 2026 HSK Mastery. Cùng bạn trên hành trình học tiếng Trung.</p><p>Thông tin liên hệ minh họa.</p></div>
    </div>
</footer>`;
}
