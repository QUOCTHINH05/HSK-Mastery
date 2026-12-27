export default `
<a href="#workspace-content" class="skip-navigation">Đến nội dung chính</a>
<transition name="sidebar-backdrop">
    <button v-if="shell.mobile && shell.open" type="button" class="sidebar-backdrop" tabindex="-1" aria-label="Đóng menu điều hướng" @click="sidebar.close()"></button>
</transition>
<aside id="app-sidebar" class="app-sidebar" :inert="!shell.open" :aria-hidden="!shell.open ? 'true' : undefined"
    :role="shell.mobile && shell.open ? 'dialog' : undefined" :aria-modal="shell.mobile && shell.open ? 'true' : undefined" aria-label="Menu HSK Mastery">
    <div class="sidebar-brand">
        <span class="sidebar-brand-icon" aria-hidden="true"><i class="fa-solid fa-dragon"></i></span>
        <div><strong>HSK Mastery<span style="color:var(--nav-accent)">.</span></strong><small>Tiếng Trung mỗi ngày</small></div>
        <button id="sidebar-close" class="nav-icon-button sidebar-close" type="button" @click="sidebar.close()" aria-label="Đóng sidebar"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
    </div>
    <nav class="sidebar-nav" aria-label="Tính năng">
        <section v-for="group in sidebarGroups" :key="group.label" class="sidebar-group" :aria-label="group.label">
            <h2 class="sidebar-group-title">{{ group.label }}</h2>
            <button v-for="item in group.items" :key="item.view" type="button" class="sidebar-item"
                :class="{ 'is-active': activeNavView === item.view }" :aria-current="activeNavView === item.view ? 'page' : undefined"
                @click="selectSidebarView(item.view)">
                <i :class="item.icon" aria-hidden="true"></i><span>{{ item.label }}</span>
                <span v-if="item.view === 'notebook' && notebookTotal" class="sidebar-count" :aria-label="notebookTotal + ' từ đã lưu'">{{ notebookTotal }}</span>
                <span v-else-if="activeNavView === item.view" class="sidebar-active-dot" aria-hidden="true"></span>
            </button>
        </section>
    </nav>
    <div class="sidebar-bottom">
        <button type="button" class="sidebar-theme" @click="toggleTheme" :aria-pressed="isDarkMode" aria-label="Bật/Tắt Dark Mode">
            <i :class="isDarkMode ? 'fa-regular fa-moon' : 'fa-regular fa-sun'" aria-hidden="true"></i>
            <span>{{ isDarkMode ? 'Giao diện tối' : 'Giao diện sáng' }}</span><span class="sidebar-theme-switch" aria-hidden="true"></span>
        </button>
        <a href="index.html" class="sidebar-item sidebar-home"><i class="fa-solid fa-house" aria-hidden="true"></i><span>Trang giới thiệu</span><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>
    </div>
</aside>
`;
