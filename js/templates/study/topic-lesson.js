export default `
<section class="study-panel lesson-panel">
    <div class="topic-meta">
        <span>HSK {{ level }} · Chủ đề {{ lesson.topic.number }}</span>
        <span aria-live="polite">Thẻ {{ lesson.index + 1 }}/{{ lesson.topic.words.length }}</span>
    </div>
    <h2 class="study-title" ref="heading" tabindex="-1">{{ lesson.topic.title }}</h2>
    <div class="study-meter">
        <span :style="{width: (lesson.index + 1) / lesson.topic.words.length * 100 + '%'}"></span>
    </div>

    <template v-if="page === 'cards'">
        <div class="flashcard" :class="{ flipped: lesson.flipped }">
            <button type="button" class="flash-face" @click="lesson.flipped = !lesson.flipped"
                :aria-pressed="lesson.flipped" aria-label="Lật thẻ">
                <span aria-live="polite" :key="lesson.index + ':' + lesson.flipped" class="flash-content">
                    <template v-if="!lesson.flipped">
                        <strong class="flash-hanzi cn-font" lang="zh-CN" :class="{ long: word.word.length > 5 }">{{ word.word }}</strong>
                        <span class="flash-pinyin">{{ word.pinyin }}</span>
                    </template>
                    <template v-else>
                        <span class="flash-meaning">{{ word.meaning }}</span>
                        <span class="flash-detail">Từ loại <b>{{ word.partOfSpeech || 'Chưa có dữ liệu' }}</b></span>
                        <span class="flash-detail">Âm Hán Việt <b>{{ getSinoVietnamese(word) || 'Chưa có dữ liệu' }}</b></span>
                    </template>
                </span>
                <span class="flip-hint"><i class="fa-solid fa-rotate" aria-hidden="true"></i>
                    {{ lesson.flipped ? 'Xem Hán tự' : 'Lật thẻ xem nghĩa' }}</span>
            </button>
            <button class="flash-speak" @click="speak(word.word)" type="button" aria-label="Nghe lại phát âm" title="Nghe lại phát âm">
                <i class="fa-solid fa-volume-high" aria-hidden="true"></i>
            </button>
        </div>
        <div class="study-actions">
            <button class="study-secondary" type="button" @click="session.showCard(lesson.index - 1)" :disabled="!lesson.index">
                <i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Thẻ trước
            </button>
            <button class="study-start-button" type="button" @click="last ? back() : session.showCard(lesson.index + 1)">
                {{ last ? 'Về danh sách' : 'Thẻ tiếp' }} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
            </button>
        </div>
    </template>

    <p class="study-note" role="status" v-if="audioError">Không phát được âm thanh. Hãy kiểm tra giọng đọc tiếng Trung trên thiết bị.</p>
</section>
`;
