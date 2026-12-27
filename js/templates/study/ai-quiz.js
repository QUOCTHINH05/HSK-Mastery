export default `
<section class="learning-panel" aria-labelledby="quiz-settings-title">
    <h3 id="quiz-settings-title">Tạo bài luyện tập</h3>
    <form @submit.prevent="learning.generate()"><fieldset :disabled="!!learn.pending">
        <div class="learning-controls">
            <label>Cấp độ<select v-model.number="learn.level"><option v-for="level in HSK_LEVELS" :value="level" :key="level">HSK {{ level }}</option></select></label>
            <label>Loại bài<select v-model="learn.kind"><option value="meaning">Chọn từ theo nghĩa</option><option value="fill_blank">Điền từ vào câu</option></select></label>
            <label>Số câu<select v-model.number="learn.count"><option v-for="n in [1,2,3]" :value="n" :key="n">{{ n }} câu</option></select></label>
            <label>Nguồn từ<select v-model="learn.source"><option value="level">Từ vựng cấp đã chọn</option><option value="collection">Collections cấp đã chọn</option></select></label>
        </div><button type="submit" class="learning-button primary">{{ learn.quiz ? 'Tạo đề mới' : 'Tạo đề bằng AI' }}</button>
    </fieldset></form>
    <p class="learning-help">Mỗi đề 1–3 câu để phù hợp model local. Với Collections, dùng tối đa 12 từ đầu tiên; từ phải thuộc CSV của cấp đã chọn.</p>
</section>
<section v-if="learn.quiz" class="learning-panel" aria-labelledby="quiz-questions-title">
    <h3 id="quiz-questions-title">Đề HSK {{ learn.quiz.hsk_level }} · {{ learn.quiz.kind === 'meaning' ? 'Chọn từ theo nghĩa' : 'Điền từ vào câu' }}</h3>
    <p class="learning-help">{{ learn.quiz.review_notice }}</p>
    <p v-if="learn.submitted" class="learning-status" role="status">Kết quả: {{ learning.score() }}/{{ learn.quiz.questions.length }} câu đúng.</p>
    <fieldset v-for="(question, index) in learn.quiz.questions" :key="question.id" class="learning-question" :disabled="learn.submitted || !!learn.pending">
        <legend>{{ index + 1 }}. {{ question.prompt }}</legend>
        <div class="learning-options" role="group" :aria-label="'Đáp án câu ' + (index + 1)">
            <button v-for="(option, optionIndex) in question.options" :key="optionIndex" type="button" class="learning-button learning-option"
                :aria-pressed="learn.answers[question.id] === optionIndex"
                :class="{ selected: learn.answers[question.id] === optionIndex, correct: learn.submitted && question.answer_index === optionIndex, wrong: learn.submitted && learn.answers[question.id] === optionIndex && optionIndex !== question.answer_index }"
                @click="learning.answer(question.id, optionIndex)">{{ 'ABCD'[optionIndex] }}. {{ option }}</button>
        </div>
        <div v-if="learn.submitted" class="learning-feedback"><p><strong>{{ learn.answers[question.id] === question.answer_index ? 'Đúng' : 'Chưa đúng' }} · Đáp án {{ 'ABCD'[question.answer_index] }}: {{ question.vocabulary.word }} ({{ question.vocabulary.pinyin }})</strong></p>
            <p>{{ question.sentence }}</p><p>{{ question.sentence_translation }}</p><p>{{ question.explanation }}</p></div>
    </fieldset>
    <div class="learning-actions"><button v-if="!learn.submitted" type="button" class="learning-button primary" @click="learning.submit()" :disabled="!learning.allAnswered() || !!learn.pending">Nộp bài</button>
        <button v-else type="button" class="learning-button" @click="learning.resetAnswers()" :disabled="!!learn.pending">Làm lại đề này</button></div>
</section>
<section v-if="learn.submitted && learning.card()" class="learning-panel" aria-labelledby="ai-flashcard-title">
    <h3 id="ai-flashcard-title">Flashcard · {{ learn.cardIndex + 1 }}/{{ learn.quiz.questions.length }}</h3>
    <button type="button" class="learning-button learning-card" @click="learn.cardFlipped = !learn.cardFlipped" :aria-pressed="learn.cardFlipped" aria-label="Lật flashcard">
        <span v-if="!learn.cardFlipped">{{ learning.card().word }}<small>Bấm để xem pinyin và nghĩa</small></span>
        <span v-else>{{ learning.card().pinyin }}<small>{{ learning.card().meaning }}</small></span>
    </button>
    <div class="learning-actions"><button type="button" class="learning-button" @click="learning.moveCard(-1)">Thẻ trước</button>
        <button type="button" class="learning-button" @click="speak(learning.card().word)">Nghe từ</button>
        <button type="button" class="learning-button primary" @click="learning.saveCard()">Thêm Collections</button>
        <button type="button" class="learning-button" @click="learning.moveCard(1)">Thẻ sau</button></div>
    <p class="learning-help">Chỉ từ được thêm vào Collections mới lưu trên thiết bị. Đề và kết quả hiện tại mất khi tải lại trang.</p>
</section>
`;
