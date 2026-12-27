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
                    currentLevel }} · Thử thách · {{ modeLabel }}</div>
                <div class="text-sm text-slate-500 truncate">Phiên {{ quizQueue.length }} từ · Câu {{
                    quizIndex + 1 }} / {{ quizQueue.length }}</div>
                <div class="text-xs text-slate-400 mt-1 flex items-center justify-center gap-4">
                    <div class="flex items-center gap-2"><i class="fa-regular fa-clock"></i>
                        <span class="font-medium">{{ formatTime(timerSeconds) }}</span>
                    </div>
                    <div v-if="getBestRecord(challengeRecordMode, quizQueue.length, currentLevel)"
                        class="flex items-center gap-2">
                        <i class="fa-solid fa-trophy text-amber-500"></i>
                        <span class="text-xs">Kỷ lục: {{ getBestRecord(challengeRecordMode, quizQueue.length,
                            currentLevel).correct }}/{{ quizQueue.length }} · {{
                            formatTime(getBestRecord(challengeRecordMode, quizQueue.length, currentLevel).time)
                            }}</span>
                    </div>
                </div>
            </div>
            <div class="w-10"></div>
        </div>
        <div class="h-1.5 bg-slate-100">
            <div class="progress-shine h-full rounded-r transition-all duration-500 ease-out"
                :style="{ width: ((quizIndex + 1) / Math.max(quizQueue.length, 1)) * 100 + '%' }"></div>
        </div>
        <div class="p-6 md:p-10">
            <div class="text-center mb-10">
                <p class="text-2xl md:text-3xl font-semibold text-slate-900 leading-snug max-w-xl mx-auto" :class="{ 'cn-font text-5xl': quizMode === 'cn-vi' }">{{ quizMode === 'cn-vi' ? currentQuestion.word : currentQuestion.meaning }}</p>
                <p id="challenge-answer-hint" class="text-sm text-slate-500 mt-3">{{ quizMode === 'cn-vi' ? 'Nhập một nghĩa tiếng Việt có trong từ điển, có dấu.' : 'Nhập chữ Hán tương ứng với nghĩa tiếng Việt.' }}</p>
            </div>
            <form @submit.prevent="submitChallenge" class="space-y-4">
                <label for="challenge-answer" class="sr-only">{{ quizMode === 'cn-vi' ? 'Đáp án tiếng Việt' : 'Đáp án chữ Hán' }}</label>
                <input id="challenge-answer" v-model="challengeAnswer" type="text" autocomplete="off" :disabled="challengeAnswered" aria-describedby="challenge-answer-hint"
                    @keydown.enter="($event.isComposing || $event.keyCode === 229) && $event.preventDefault()"
                    class="w-full rounded-3xl border border-slate-200 bg-white px-5 py-4 text-xl font-medium text-slate-900 shadow-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
                    :placeholder="quizMode === 'cn-vi' ? 'Nhập nghĩa tiếng Việt…' : 'Nhập chữ Hán…'" />
                <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                    <button type="submit" :disabled="challengeAnswered || !challengeAnswer.trim()"
                        class="min-w-[10rem] rounded-2xl bg-blue-600 text-white px-6 py-3 font-semibold shadow-lg hover:bg-blue-700 disabled:opacity-50">Nộp</button>
                    <div class="text-sm text-slate-600 mt-2 sm:mt-0" aria-live="polite">
                        <p v-if="challengeAnswered && challengeWasCorrect" class="text-emerald-600 font-medium"><i class="fa-solid fa-check mr-2" aria-hidden="true"></i>Chính xác!</p>
                        <p v-else-if="challengeAnswered" class="text-rose-600 font-medium"><i class="fa-solid fa-xmark mr-2" aria-hidden="true"></i>Chưa đúng. Đáp án: <span class="font-semibold">{{ challengeExpected }}</span></p>
                    </div>
                </div>
            </form>

            <div v-if="challengeAnswered" class="mt-6 flex justify-end">
                <button type="button" @click="nextQuestion"
                    class="rounded-2xl bg-slate-100 text-slate-700 px-6 py-3 font-semibold hover:bg-slate-200">{{
                    quizIndex < quizQueue.length - 1 ? 'Câu tiếp' : 'Hoàn thành' }}</button>
            </div>
        </div>
    </div>
</main>
`;
