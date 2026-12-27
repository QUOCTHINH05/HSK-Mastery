export default `
<main class="study-dashboard fade-in">
    <section class="study-panel" aria-labelledby="study-title">
        <div class="study-heading"><span class="study-heading-icon" aria-hidden="true"><i class="fa-solid fa-sliders"></i></span>
            <div><h2 id="study-title">Bắt đầu buổi học</h2><p>Chọn cách học phù hợp, rồi bắt đầu luyện tập.</p></div></div>
        <form @submit.prevent="startStudy()">
            <div class="study-fields">
                <label for="study-level"><span>Cấp độ HSK</span><select id="study-level" v-model.number="studyLevel"><option v-for="level in HSK_LEVELS" :key="level" :value="level">HSK {{ level }}</option></select></label>
                <label for="study-direction"><span>Chiều luyện tập</span><select id="study-direction" v-model="quizMode"><option v-for="mode in quizModes" :key="mode.id" :value="mode.id">{{ mode.label }}</option></select></label>
                <label for="study-count"><span>Số từ</span><select id="study-count" v-model.number="sessionWordCount"><option v-for="count in wordCountOptions" :key="count" :value="count">{{ count }} từ</option></select></label>
                <label for="study-type"><span>Kiểu bài</span><select id="study-type" v-model="exerciseType"><option value="quiz">Trắc nghiệm</option><option value="challenge">Thử thách</option></select></label>
            </div>
            <p class="study-hint" id="study-hint"><i :class="exerciseType === 'quiz' ? 'fa-regular fa-circle-check' : 'fa-regular fa-keyboard'" aria-hidden="true"></i>
                {{ exerciseType === 'quiz' ? 'Chọn một trong các đáp án cho mỗi từ.' : quizMode === 'cn-vi' ? 'Tự nhập một nghĩa tiếng Việt có trong từ điển, có dấu.' : 'Tự nhập chữ Hán theo nghĩa tiếng Việt được gợi ý.' }}</p>
            <div class="study-start-row"><div><p class="study-summary">HSK {{ studyLevel }}<span>·</span>{{ modeLabel }}<span>·</span>{{ sessionWordCount }} từ<span>·</span>{{ exerciseType === 'quiz' ? 'Trắc nghiệm' : 'Thử thách' }}</p>
                <p class="study-available">{{ getWordCount(studyLevel) }} từ có sẵn trong cấp độ này.</p></div>
                <button type="submit" class="study-start-button" :disabled="getWordCount(studyLevel) < (exerciseType === 'quiz' ? 4 : 1)" aria-describedby="study-hint">Bắt đầu học<i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
            </div>
        </form>
    </section>
</main>
`;
