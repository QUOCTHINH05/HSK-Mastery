export default `
<main class="tutor-shell fade-in" aria-labelledby="tutor-title">
    <div class="tutor-heading">
        <div><p class="tutor-eyebrow">GÓC LUYỆN TIẾNG TRUNG</p><h2 id="tutor-title">AI Chinese Tutor</h2>
            <p>Hỏi một chút, hiểu thêm một điều. Cùng luyện tiếng Trung mỗi ngày.</p></div>
        <div class="tutor-connection"><span class="tutor-status" :class="chat.pending ? 'busy' : chat.health" role="status">{{ chatStatus }}</span>
            <button type="button" class="tutor-icon-button" @click="tutor.checkHealth()" :disabled="chat.healthChecking" aria-label="Kiểm tra kết nối Tutor" title="Kiểm tra kết nối"><i class="fa-solid fa-rotate" aria-hidden="true"></i></button></div>
    </div>
    <div class="tutor-layout">
        <aside class="tutor-sidebar" aria-label="Lịch sử hội thoại">
            <button class="tutor-button primary" type="button" @click="tutor.newSession()" :disabled="chat.pending"><i class="fa-solid fa-plus" aria-hidden="true"></i> Hội thoại mới</button>
            <p class="tutor-small-label">HỘI THOẠI CỦA BẠN</p>
            <ul class="tutor-session-list">
                <li v-for="item in chat.sessions" :key="item.id" :class="{ selected: item.id === chat.selectedId }">
                    <button type="button" class="tutor-session" @click="tutor.selectSession(item.id)" :disabled="chat.pending" :aria-current="item.id === chat.selectedId ? 'true' : undefined">
                        <span>{{ item.title }}</span><small>HSK {{ item.level }} · {{ Math.floor(item.messages.length / 2) }} lượt</small></button>
                    <button class="tutor-delete" type="button" @click="tutor.deleteSession(item.id)" :disabled="chat.pending" :aria-label="'Xóa hội thoại: ' + item.title" title="Xóa hội thoại"><i class="fa-regular fa-trash-can" aria-hidden="true"></i></button>
                </li>
            </ul>
            <div class="tutor-storage">
                <label><input type="checkbox" :checked="chat.remember" @change="tutor.setRemember($event.target.checked)"> Lưu trên thiết bị này</label>
                <p>{{ chat.remember ? 'Tắt tùy chọn để xóa bản lịch sử đã lưu trên thiết bị.' : 'Hội thoại chỉ giữ trong phiên hiện tại. Tải lại trang sẽ mất.' }}</p>
                <p>Tối đa 10 hội thoại, 20 lượt mỗi hội thoại. Các lượt cũ nhất sẽ được bỏ khi vượt giới hạn.</p>
                <p v-if="chat.storageWarning" class="tutor-warning" role="status">{{ chat.storageWarning }}</p>
            </div>
        </aside>
        <section class="tutor-chat" aria-label="Trò chuyện với Tutor">
            <div class="tutor-toolbar">
                <label>Trình độ <select v-model.number="chatSession.level" @change="tutor.save()" :disabled="chat.pending"><option v-for="level in HSK_LEVELS" :key="level" :value="level">HSK {{ level }}</option></select></label>
                <label>Cách học <select v-model="chatSession.mode" @change="tutor.save()" :disabled="chat.pending"><option value="tutor">Hỏi & giải thích</option><option value="conversation">Luyện hội thoại</option><option value="hint">Gợi ý từng bước</option></select></label>
                <span class="tutor-toolbar-note">Giải thích bằng tiếng Việt</span>
            </div>
            <div id="tutor-messages" class="tutor-messages" @scroll="trackChatScroll" tabindex="0" aria-label="Nội dung hội thoại" :aria-busy="chat.pending">
                <div v-if="!chatMessages.length" class="tutor-welcome">
                    <span class="tutor-welcome-icon" aria-hidden="true">学</span><h3>Hôm nay bạn muốn luyện gì?</h3>
                    <p>Một câu hỏi nhỏ cũng là khởi đầu tốt. Chọn gợi ý hoặc viết câu hỏi của bạn.</p>
                    <div class="tutor-starters">
                        <button type="button" @click="tutor.useStarter('Giải thích sự khác nhau giữa 不 và 没, kèm ví dụ ngắn.')"><strong>Hiểu cách dùng từ</strong><span>不 và 没 khác nhau thế nào?</span></button>
                        <button type="button" @click="tutor.useStarter('Hãy cùng mình luyện hội thoại gọi đồ uống, bắt đầu bằng một câu hỏi ngắn.', 'conversation')"><strong>Luyện hội thoại</strong><span>Gọi một món đồ uống bằng tiếng Trung</span></button>
                        <button type="button" @click="tutor.useStarter('Gợi ý cách sắp xếp các từ: 我 / 中文 / 学习 / 每天. Chưa cho đáp án ngay nhé.', 'hint')"><strong>Cùng giải bài tập</strong><span>Nhận gợi ý rồi tự tìm câu trả lời</span></button>
                    </div>
                </div>
                <article v-for="message in chatMessages" :key="message.id" class="tutor-message" :class="message.role">
                    <div class="tutor-message-avatar" aria-hidden="true"><i :class="message.role === 'user' ? 'fa-regular fa-user' : 'fa-solid fa-graduation-cap'"></i></div>
                    <div class="tutor-message-body"><div class="tutor-message-author">{{ message.role === 'user' ? 'Bạn' : 'HSK Tutor' }}<span v-if="message.status === 'streaming'" class="tutor-live-label">Đang trả lời</span></div>
                        <p v-if="message.text" class="tutor-message-text">{{ message.text }}</p>
                        <p v-else-if="message.status === 'streaming'" class="tutor-placeholder">{{ chat.phase === 'queued' ? 'Đang chờ đến lượt…' : 'Tutor đang soạn câu trả lời…' }}</p>
                        <p v-if="message.status === 'interrupted'" class="tutor-warning">{{ message.text ? 'Câu trả lời chưa hoàn tất.' : 'Đã dừng câu trả lời.' }}</p>
                        <p v-if="message.truncated" class="tutor-warning">Câu trả lời đã chạm giới hạn độ dài. Bạn có thể hỏi tiếp một phần cụ thể.</p>
                        <button v-if="message.role === 'assistant' && message.text && message.status !== 'streaming'" type="button" class="tutor-copy" @click="copyChatMessage(message)">{{ chat.copiedId === message.id ? 'Đã sao chép' : 'Sao chép' }}</button>
                    </div>
                </article>
            </div>
            <button v-if="!chat.follow && chatMessages.length" type="button" class="tutor-scroll-down" @click="scrollChatDown">Xuống tin nhắn mới ↓</button>
            <div class="tutor-composer">
                <div v-if="chat.error" class="tutor-error" role="alert"><p>{{ chat.error }}</p><small v-if="chat.requestId">Mã hỗ trợ: {{ chat.requestId }}</small></div>
                <div v-if="!chat.pending && chatMessages.at(-1)?.status === 'interrupted'" class="tutor-retry"><button type="button" @click="tutor.retry()" class="tutor-button">Thử lại câu hỏi cuối</button></div>
                <p v-if="chat.contextNotice" class="tutor-context-note">{{ chat.contextNotice }}</p>
                <form @submit.prevent="tutor.send()">
                    <label class="sr-only" for="tutor-input">Câu hỏi của bạn</label>
                    <textarea id="tutor-input" v-model="chat.draft" rows="3" :disabled="chat.pending" :aria-invalid="countCharacters(chat.draft.trim()) > chat.maxChars" aria-describedby="tutor-input-help" @keydown.enter="tutor.handleEnter($event)" placeholder="Hỏi về một từ, một câu hoặc cùng luyện hội thoại…"></textarea>
                    <div class="tutor-compose-actions"><small id="tutor-input-help">Enter để gửi · Shift + Enter xuống dòng <span>{{ countCharacters(chat.draft) }}/{{ chat.maxChars }}</span></small>
                        <button v-if="chat.pending" type="button" class="tutor-button" @click="tutor.stop()"><i class="fa-solid fa-stop" aria-hidden="true"></i> Dừng</button>
                        <button v-else type="submit" class="tutor-button primary" :disabled="!chat.draft.trim() || countCharacters(chat.draft.trim()) > chat.maxChars">Gửi câu hỏi <i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button></div>
                </form>
                <p class="tutor-disclaimer">Tutor có thể nhầm. Hãy đối chiếu những điểm quan trọng với bài học của bạn.</p>
            </div>
        </section>
    </div>
    <details class="tutor-settings"><summary>Kết nối Tutor</summary><p>Dùng backend đang chạy của bạn. API key chỉ giữ trong phiên này.</p>
        <form @submit.prevent="tutor.applyConnection()"><fieldset :disabled="chat.pending"><label>Địa chỉ backend<input type="url" v-model="chat.connectionUrl" required placeholder="http://127.0.0.1:8000"></label>
            <label>API key (nếu có)<input type="password" v-model="chat.connectionKey" autocomplete="off" placeholder="Để trống nếu backend không yêu cầu"></label>
            <button class="tutor-button" type="submit" :disabled="chat.healthChecking">Kết nối & kiểm tra</button></fieldset></form>
    </details>
</main>
`;
