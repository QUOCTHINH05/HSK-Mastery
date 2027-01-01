export default `
<section class="study-panel lesson-panel">
    <div class="topic-meta">
        <span>HSK {{ level }} · Chủ đề {{ lesson.topic.number }}</span>
        <span v-if="page !== 'result'" aria-live="polite">
            {{ page === 'cards' ? 'Thẻ' : 'Câu' }} {{ lesson.index + 1 }}/{{ lesson.topic.words.length }}
        </span>
        <span v-else>Kết quả ôn tập</span>
    </div>
    <h2 class="study-title" ref="heading" tabindex="-1">{{ lesson.topic.title }}</h2>
    <div v-if="page !== 'result'" class="study-meter">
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
            <button class="study-start-button" type="button" @click="last ? session.review() : session.showCard(lesson.index + 1)">
                {{ last ? 'Ôn trắc nghiệm' : 'Thẻ tiếp' }} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
            </button>
        </div>
    </template>

    <template v-else-if="page === 'review'">
        <p class="review-instruction">Chọn nghĩa tiếng Việt phù hợp</p>
        <div class="review-word" aria-live="polite">
            <strong class="flash-hanzi cn-font" :class="{ long: word.word.length > 5 }" lang="zh-CN">{{ word.word }}</strong>
            <button type="button" class="flash-speak" aria-label="Nghe phát âm" @click="speak(word.word)">
                <i class="fa-solid fa-volume-high" aria-hidden="true"></i>
            </button>
        </div>
        <p class="flash-pinyin">{{ word.pinyin }}</p>
        <div class="topic-answers">
            <button v-for="(option, i) in lesson.choices" :key="option.id" type="button" :disabled="!!lesson.selected"
                :class="{ right: lesson.selected && option.id === word.id,
                    wrong: lesson.selected === option && option.id !== word.id }"
                @click="session.answer(option)">
                <span>{{ 'ABCD'[i] }}</span>{{ option.meaning }}
                <i v-if="lesson.selected && option.id === word.id" class="fa-solid fa-check" aria-label="Đúng"></i>
                <i v-else-if="lesson.selected === option" class="fa-solid fa-xmark" aria-label="Sai"></i>
            </button>
        </div>
        <div class="study-actions" v-if="lesson.selected">
            <p role="status">{{ lesson.selected.id === word.id ? 'Chính xác!' : 'Đáp án đúng là “' + word.meaning + '”.' }}</p>
            <button type="button" class="study-start-button" @click="session.next">
                {{ last ? 'Xem kết quả' : 'Câu tiếp' }} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
            </button>
        </div>
    </template>

    <div v-else class="topic-result">
        <div role="status">
            <strong>{{ (correct * 100 / lesson.queue.length).toLocaleString('vi-VN', {maximumFractionDigits: 1}) }}%</strong>
            <span class="topic-status" :class="success ? 'done' : 'learning'">{{ success ? 'Đã hoàn thành' : 'Đang học' }}</span>
            <p>Bạn trả lời đúng {{ correct }}/{{ lesson.queue.length }} câu.</p>
            <p class="study-note" v-if="!success">Cần đúng trên 80% số câu để hoàn thành chủ đề.</p>
        </div>
        <details v-if="lesson.missed.length">
            <summary>Từ cần ôn lại ({{ lesson.missed.length }})</summary>
            <p v-for="item in lesson.missed" :key="item.id"><b>{{ item.word }} · {{ item.pinyin }}</b> {{ item.meaning }}</p>
        </details>
        <div class="study-actions">
            <button class="study-secondary" type="button" @click="session.open(lesson.topic)">Học lại thẻ</button>
            <button v-if="!success" class="study-start-button" type="button" @click="session.review">Làm lại trắc nghiệm</button>
            <button v-else-if="following" class="study-start-button" type="button" @click="session.open(following)">
                Chủ đề tiếp theo <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
            </button>
            <button v-else class="study-start-button" type="button" @click="back">Về danh sách chủ đề</button>
        </div>
    </div>
    <p class="study-note" role="status" v-if="audioError">Không phát được âm thanh. Hãy kiểm tra giọng đọc tiếng Trung trên thiết bị.</p>
</section>
`;
