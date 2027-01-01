import { siteFooterTemplate } from './site-footer.js?v=20261227-2';
import sidebarTemplate from './study/sidebar.js';
import tutorTemplate from './study/tutor.js';
import learningTemplate from './study/learning.js';
import recordsTemplate from './study/records.js';
import dictionaryTemplate from './study/dictionary.js?v=20261231-3';
import readerTemplate from './study/reader.js?v=20261227-2';
import quizTemplate from './study/quiz.js?v=20261231-1';
import challengeTemplate from './study/challenge.js';
import collectionsTemplate from './study/collections.js';

export default `
<div class="app-shell" :class="{ 'sidebar-open': shell.open }">
    ${sidebarTemplate}

    <div class="app-workspace" :inert="shell.mobile && shell.open">
        <header class="workspace-topbar">
            <button id="sidebar-toggle" class="nav-icon-button" type="button" @click="sidebar.toggle()"
                :aria-expanded="shell.open" aria-controls="app-sidebar" :aria-label="shell.open ? 'Thu gọn menu' : 'Mở menu'" :title="shell.open ? 'Thu gọn menu' : 'Mở menu'">
                <i class="fa-solid fa-bars" aria-hidden="true"></i>
            </button>
            <div class="workspace-title"><div class="workspace-breadcrumb"><span>HSK Mastery</span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i><span>{{ pageInfo.group }}</span></div>
                <h1>{{ pageInfo.label }}</h1><p>{{ pageInfo.description }}</p></div>
            <span class="workspace-level"><i class="fa-solid fa-graduation-cap" aria-hidden="true"></i>HSK 1–5</span>
            <details id="palette-picker" class="palette-picker"></details>
            <div class="account" id="account"></div>
        </header>

        <div id="workspace-content" tabindex="-1" class="workspace-content flex-1 max-w-6xl w-full mx-auto px-4">
            <reading-library v-if="currentView === 'readings'"></reading-library>
            <div v-else-if="loadError && !['tutor', 'scan', 'ai-quiz'].includes(currentView)" class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
                <p class="font-semibold mb-2"><i class="fa-solid fa-triangle-exclamation mr-2"></i>Không tải được dữ
                    liệu CSV</p>
                <p class="text-sm text-rose-700/90 mb-4">{{ loadError }}</p>
                <p class="text-sm text-slate-600">Mở trang qua máy chủ cục bộ để trình duyệt cho phép tải file CSV.</p>
            </div>

            <div v-else-if="loading && !['tutor', 'scan', 'ai-quiz'].includes(currentView)" class="flex flex-col items-center justify-center py-24 text-slate-500">
                <div class="h-12 w-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                <p class="font-medium">Đang tải từ vựng từ CSV…</p>
            </div>
            <study-dashboard v-else-if="currentView === 'dashboard'" :key="dashboardKey"
                :words-by-level="wordsByLevel" :initial-level="studyLevel" :voice="selectedVoiceId"
                :owner="studyOwner" :direction="quizMode" :count="sessionWordCount"
                @start="startStudy" @level="studyLevel = $event"></study-dashboard>
            <template v-else-if="currentView === 'tutor'">${tutorTemplate}</template>
            <template v-else-if="currentView === 'scan' || currentView === 'ai-quiz'">${learningTemplate}</template>
            <template v-else-if="currentView === 'records'">${recordsTemplate}</template>
            <template v-else-if="currentView === 'dictionary'">${dictionaryTemplate}</template>
            <template v-else-if="currentView === 'reader'">${readerTemplate}</template>
            <template v-else-if="currentView === 'quiz'">${quizTemplate}</template>
            <template v-else-if="currentView === 'challenge'">${challengeTemplate}</template>
            <template v-else-if="currentView === 'notebook'">${collectionsTemplate}</template>
        </div>

        ${siteFooterTemplate({ studyPage: true })}
    </div>

    <div id="toast"
        class="fixed bottom-6 left-1/2 -translate-x-1/2 translate-y-2 px-6 py-3 rounded-full bg-slate-900 text-white text-sm font-medium shadow-2xl opacity-0 transition-all duration-300 pointer-events-none z-50 max-w-[90vw] text-center">
    </div>
</div>
`;
