export default `
<main class="fade-in">
    <div class="glass rounded-3xl border border-slate-200/80 shadow-lg overflow-hidden">
        <div
            class="flex items-center justify-between gap-3 px-4 py-4 md:px-8 border-b border-slate-100 bg-white/50">
            <button type="button" @click="exitQuiz"
                class="text-slate-500 hover:text-slate-800 text-sm font-medium"><i
                    class="fa-solid fa-arrow-left mr-2"></i>Thoát</button>
            <div class="text-center flex-1 min-w-0">
                <div class="text-[10px] font-bold uppercase tracking-widest text-blue-600">HSK {{
                    currentLevel }} · {{ modeLabel }}</div>
                <div class="text-sm text-slate-500 truncate">Phiên {{ quizQueue.length }} từ · Câu {{
                    quizIndex + 1 }} / {{ quizQueue.length }}</div>
                <div class="text-xs text-slate-400 mt-1 flex items-center justify-center gap-4">
                    <div class="flex items-center gap-2"><i class="fa-regular fa-clock"></i>
                        <span class="font-medium">{{ formatTime(timerSeconds) }}</span>
                    </div>
                    <div v-if="getBestRecord(quizMode, quizQueue.length, currentLevel)"
                        class="flex items-center gap-2">
                        <i class="fa-solid fa-trophy text-amber-500"></i>
                        <span class="text-xs">Kỷ lục: {{ getBestRecord(quizMode, quizQueue.length,
                            currentLevel).correct }}/{{ quizQueue.length }} · {{
                            formatTime(getBestRecord(quizMode, quizQueue.length, currentLevel).time)
                            }}</span>
                    </div>
                </div>
            </div>
            <!-- Nút bật/tắt hiển thị Pinyin -->
            <button type="button" @click="toggleShowPinyin"
                class="text-slate-500 hover:text-slate-800 text-sm font-medium flex items-center gap-1"
                title="Hiển thị/ẩn Pinyin">
                <i :class="showPinyin ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash'"></i>
                <span class="hidden sm:inline ml-1">Pinyin</span>
            </button>
        </div>
        <div class="h-1.5 bg-slate-100">
            <div class="progress-shine h-full rounded-r transition-all duration-500 ease-out"
                :style="{ width: ((quizIndex + 1) / Math.max(quizQueue.length, 1)) * 100 + '%' }"></div>
        </div>
        <div class="p-6 md:p-10">
            <div class="text-center mb-10">
                <button type="button" @click="speak(currentQuestion.word)"
                    class="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors shadow-inner"
                    title="Nghe phát âm"><i class="fa-solid fa-volume-high text-xl"></i></button>
                <template v-if="quizMode === 'cn-vi'">
                    <p class="cn-font text-5xl md:text-6xl font-bold text-slate-900 mb-3 leading-tight">{{
                        currentQuestion.word }}</p>
                    <!-- Hiển thị pinyin có điều kiện -->
                    <p v-if="showPinyin" class="text-lg text-blue-700/90 font-medium">[{{
                        currentQuestion.pinyin }}]</p>
                </template>
                <template v-else-if="quizMode === 'vi-cn'">
                    <p
                        class="text-2xl md:text-3xl font-semibold text-slate-900 leading-snug max-w-xl mx-auto">
                        {{ currentQuestion.meaning }}</p>
                    <p class="text-sm text-slate-400 mt-3">Chọn đáp án đúng bằng chữ Hán</p>
                </template>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <button v-for="(opt, idx) in options" :key="idx" type="button" @click="checkAnswer(opt)"
                    :disabled="answered"
                    class="quiz-option p-4 md:p-5 rounded-2xl border-2 text-left flex items-center justify-between gap-3 min-h-[3.5rem]"
                    :class="getOptionClass(opt)">
                    <span class="font-medium leading-snug break-words flex-1"
                        :class="optionTextClass(opt)">{{ optionLabel(opt) }}</span>
                    <span class="shrink-0 text-lg"><i v-if="answered && isCorrect(opt)"
                            class="fa-solid fa-circle-check text-emerald-500"></i><i
                            v-else-if="answered && selectedOption === opt && !isCorrect(opt)"
                            class="fa-solid fa-circle-xmark text-rose-500"></i></span>
                </button>
            </div>
            <div v-if="answered"
                class="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
                <p v-if="!wasLastCorrect" class="text-sm text-rose-600 font-medium flex items-center gap-2">
                    <i class="fa-solid fa-bookmark"></i>Đã thêm vào collections HSK {{ currentLevel }}
                </p>
                <p v-else class="text-sm text-emerald-600 font-medium"><i
                        class="fa-solid fa-check mr-2"></i>Chính xác!</p>
                <button type="button" @click="nextQuestion"
                    class="px-8 py-3.5 rounded-2xl bg-blue-600 text-white font-bold shadow-lg hover:bg-blue-700 transition-colors sm:ml-auto">{{
                    quizIndex < quizQueue.length - 1 ? 'Câu tiếp' : 'Hoàn thành' }}<i
                        class="fa-solid fa-arrow-right ml-2"></i></button>
            </div>
        </div>
    </div>
</main>
`;
