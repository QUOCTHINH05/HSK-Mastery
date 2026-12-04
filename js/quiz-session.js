import { createQuizQueue, isChallengeAnswerCorrect, getChallengeRecordMode } from './quiz.js?v=20261204-3';

export function createQuizSessionController({
    wordsByLevel,
    dictVisibleWords,
    dictLevel,
    collections,
    currentView,
    currentLevel,
    quizQueue,
    quizIndex,
    sessionCorrectCount,
    sessionWordCount,
    quizMode,
    currentQuestion,
    isCorrect,
    options,
    answered,
    selectedOption,
    wasLastCorrect,
    challengeAnswer,
    challengeAnswered,
    challengeWasCorrect,
    timerSeconds,
    startTimer,
    stopTimer,
    generateOptions,
    showView,
    showToast,
    playEffect,
    speak,
    addToCollection,
    saveRecordIfBetter,
    formatTime,
}) {
    const startWords = (words, target, view) => {
        currentLevel.value = view.level;
        quizQueue.value = createQuizQueue(words, target);
        quizIndex.value = 0;
        sessionCorrectCount.value = 0;
        startTimer();
        if (view.type === 'quiz') generateOptions();
        showView(view.type);
        if (target < sessionWordCount.value) {
            showToast(`Cấp HSK ${view.level} hiện có ${words.length} từ — đã chọn ${target} từ cho phiên này.`);
        }
    };

    const startLevel = (level) => {
        const words = wordsByLevel.value[level] || [];
        if (words.length < 4) {
            showToast('Không đủ từ vựng cho cấp độ này (cần ít nhất 4 từ).');
            return;
        }
        startWords(words, Math.min(sessionWordCount.value, words.length), { type: 'quiz', level });
    };

    const startDictionaryReview = () => {
        const words = dictVisibleWords.value;
        if (words.length < 4) {
            showToast('Tab này chưa đủ từ vựng để tạo bài trắc nghiệm (cần ít nhất 4 từ).');
            return;
        }
        currentLevel.value = dictLevel.value;
        quizQueue.value = createQuizQueue(words);
        quizIndex.value = 0;
        sessionCorrectCount.value = 0;
        startTimer();
        generateOptions();
        showView('quiz');
    };

    const startChallenge = (level) => {
        const words = wordsByLevel.value[level] || [];
        if (!words.length) {
            showToast('Không đủ từ cho chế độ Thử thách này.');
            return;
        }
        challengeAnswer.value = '';
        challengeAnswered.value = false;
        challengeWasCorrect.value = false;
        startWords(words, Math.min(sessionWordCount.value, words.length), { type: 'challenge', level });
    };

    const checkAnswer = (option) => {
        if (answered.value) return;
        selectedOption.value = option;
        answered.value = true;
        const correct = isCorrect(option);
        wasLastCorrect.value = correct;
        if (correct) {
            playEffect('right');
            sessionCorrectCount.value += 1;
            showToast('Chính xác!');
            setTimeout(() => speak(currentQuestion.value.word), 1000);
        } else {
            playEffect('wrong');
            const result = addToCollection(currentQuestion.value, true);
            if (result === 'added') {
                showToast(`Đã thêm vào collections HSK ${currentLevel.value}.`);
            }
        }
    };

    const submitChallenge = () => {
        if (challengeAnswered.value) return;
        const answer = String(challengeAnswer.value || '').trim();
        if (!answer) {
            showToast('Nhập đáp án trước khi nộp.');
            return;
        }
        challengeAnswered.value = true;
        const correct = isChallengeAnswerCorrect(answer, currentQuestion.value, quizMode.value);
        challengeWasCorrect.value = correct;
        if (correct) {
            playEffect('right');
            sessionCorrectCount.value += 1;
            showToast('Chính xác!');
            setTimeout(() => speak(currentQuestion.value.word), 900);
        } else {
            playEffect('wrong');
            const result = addToCollection(currentQuestion.value, true);
            if (result === 'added') {
                showToast(`Đã thêm vào collections HSK ${currentLevel.value}.`);
            }
        }
    };

    const nextQuestion = () => {
        if (quizIndex.value < quizQueue.value.length - 1) {
            quizIndex.value += 1;
            if (currentView.value === 'quiz') {
                generateOptions();
            } else if (currentView.value === 'challenge') {
                challengeAnswer.value = '';
                challengeAnswered.value = false;
                challengeWasCorrect.value = false;
            }
            return;
        }

        stopTimer();
        const total = quizQueue.value.length;
        const correct = sessionCorrectCount.value;
        const timeSec = timerSeconds.value;
        const modeKey = currentView.value === 'challenge' ? getChallengeRecordMode(quizMode.value) : quizMode.value;
        const isNew = saveRecordIfBetter(modeKey, total, currentLevel.value, correct, timeSec);
        showToast(`Hoàn thành — ${correct}/${total} · ${formatTime(timeSec)}${isNew ? ' — Kỷ lục mới!' : ''}`);
        showView('dashboard');
    };

    const exitQuiz = () => {
        if (confirm('Thoát bài làm hiện tại?')) {
            stopTimer();
            showView('dashboard');
        }
    };

    const startReview = (level) => {
        const words = collections.value[level] || [];
        if (!words.length) {
            showToast(`Không có từ trong collections HSK ${level} để ôn tập.`);
            return;
        }
        currentLevel.value = level;
        quizQueue.value = createQuizQueue(words);
        quizIndex.value = 0;
        sessionCorrectCount.value = 0;
        startTimer();
        generateOptions();
        showView('quiz');
    };

    return { startLevel, startDictionaryReview, startChallenge, checkAnswer, submitChallenge, nextQuestion, exitQuiz, startReview };
}
