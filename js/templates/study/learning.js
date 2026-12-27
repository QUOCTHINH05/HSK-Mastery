import scanTemplate from './scan.js';
import aiQuizTemplate from './ai-quiz.js';

export default `
<main class="learning-shell fade-in" aria-labelledby="learning-title">
    <header class="learning-header">
        <div><h2 id="learning-title">{{ currentView === 'scan' ? 'Scan & Translate' : 'AI Quiz' }}</h2>
            <p>{{ currentView === 'scan' ? 'Từ trang sách đến bài học: chụp, kiểm tra rồi dịch.' : 'Luyện từ vựng và câu ví dụ theo cấp độ của bạn.' }}</p></div>
        <button type="button" class="learning-button" @click="learning.checkHealth()" :disabled="learn.checking">Kiểm tra kết nối</button>
    </header>
    <p class="learning-help" role="status">{{ learn.healthLabel }} · <button class="learning-link" type="button" @click="showView('tutor')">Cài đặt kết nối trong AI Tutor</button></p>
    <div v-if="learn.error" class="learning-error" role="alert">{{ learn.error }}<small v-if="learn.requestId">Mã hỗ trợ: {{ learn.requestId }}</small></div>
    <div v-if="learn.pending" class="learning-status" role="status" aria-live="polite">
        {{ learn.pending === 'ocr' ? 'Đang chờ OCR bằng Vision model…' : learn.pending === 'translate' ? 'Đang dịch văn bản…' : 'Đang tạo và kiểm tra đề…' }}
        <button type="button" class="learning-button" @click="learning.stop()">Hủy</button>
    </div>
    <p v-if="learn.notice" class="learning-status" role="status">{{ learn.notice }}</p>
    <template v-if="currentView === 'scan'">
        ${scanTemplate}
    </template>
    <template v-else>
        ${aiQuizTemplate}
    </template>
</main>
`;
