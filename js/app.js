import { createApp, ref, computed, onMounted, watch } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { NB_KEY, quizModes, wordCountOptions, voiceOptions, VOICE_KEY } from './config.js';
import { loadDictionary } from './data-loader.js';
import { speakChinese, stopSpeaking, playVoiceSample, refreshZhVoices, playEffect } from './speech.js';
import { loadRecords, getBestRecord as readBestRecord, saveRecordIfBetter as writeRecordIfBetter } from './records.js';
import { loadCollections, saveCollections, addCollectionWord } from './collections.js';
import { groupWordsByLevel, getDictionaryPageCount, getDictionaryPage, getDictionaryTabPages, getDictionaryWordCount } from './dictionary.js';
import { generateQuizOptions, getQuizOptionLabel, getQuizOptionTextClass, isQuizAnswerCorrect, getQuizOptionClass } from './quiz.js';
import { createTimer, formatTime as formatClock } from './timer.js';
import { createReaderController } from './reader.js';
import { showToast } from './ui/toast.js';
import { createThemeController } from './ui/theme.js';
import { createNavigationController } from './ui/navigation.js';
import { createQuizSessionController } from './quiz-session.js';

const HSK_LEVELS = [1, 2, 3, 4, 5];
const PINYIN_KEY = 'hsk_mastery_show_pinyin_v1';
const savedShowPinyin = localStorage.getItem(PINYIN_KEY);
const showPinyin = ref(savedShowPinyin !== null ? savedShowPinyin === 'true' : true);
function toggleShowPinyin() {
    showPinyin.value = !showPinyin.value;
    localStorage.setItem(PINYIN_KEY, showPinyin.value);
}

createApp({
    setup() {
        const loading = ref(true);
        const loadError = ref('');
        const dictionary = ref([]);
        const currentView = ref('dashboard');
        const quizMode = ref('cn-vi');
        const challengeAnswer = ref('');
        const challengeAnswered = ref(false);
        const challengeWasCorrect = ref(false);

        const collections = ref(loadCollections(NB_KEY, HSK_LEVELS));

        const records = ref(loadRecords());

        const timerSeconds = ref(0);
        const timerRunning = ref(false);
        const timer = createTimer(timerSeconds, timerRunning);

        const sessionCorrectCount = ref(0);

        const currentLevel = ref(1);
        const quizQueue = ref([]);
        const quizIndex = ref(0);
        const options = ref([]);
        const answered = ref(false);
        const selectedOption = ref(null);
        const wasLastCorrect = ref(false);
        const sessionWordCount = ref(20);

        const dictLevel = ref(1);
        const dictPage = ref(1);

        const validVoiceIds = new Set(voiceOptions.map((v) => v.id));
        const savedVoice = localStorage.getItem(VOICE_KEY);
        const selectedVoiceId = ref(validVoiceIds.has(savedVoice) ? savedVoice : (voiceOptions[0]?.id || 'daoMing'));

        const readerText = ref('');
        const readerSpeaking = ref(false);
        const isDarkMode = ref(document.documentElement.classList.contains('dark'));
        const theme = createThemeController(isDarkMode);
        const navigation = createNavigationController(currentView, readerSpeaking, stopSpeaking);

        const currentQuestion = computed(() => quizQueue.value[quizIndex.value] || {});
        const modeLabel = computed(() => quizModes.find((x) => x.id === quizMode.value)?.label || '');
        const selectedVoiceLabel = computed(() => voiceOptions.find((x) => x.id === selectedVoiceId.value)?.label || '');

        const wordsByLevel = computed(() => groupWordsByLevel(dictionary.value, HSK_LEVELS));

        const notebookTotal = computed(() => HSK_LEVELS.reduce((sum, level) => sum + collections.value[level].length, 0));

        const dictWords = computed(() => wordsByLevel.value[dictLevel.value] || []);
        const dictPageCount = computed(() => getDictionaryPageCount(dictWords.value));
        const dictVisibleWords = computed(() => getDictionaryPage(dictWords.value, dictPage.value));
        const dictTabPages = computed(() => getDictionaryTabPages(dictPageCount.value));

        onMounted(async () => {
            try {
                dictionary.value = await loadDictionary();
            } catch (e) {
                loadError.value = e.message || String(e);
            } finally {
                loading.value = false;
            }
            refreshZhVoices();
        });

        const getWordCount = (lvl) => getDictionaryWordCount(wordsByLevel.value, lvl);

        const formatTime = formatClock;

        const recordLabel = (rec, size) => {
            if (!rec) return '—';
            return `${rec.correct}/${size} · ${formatTime(rec.time)}`;
        };

        const getBestRecord = (mode, size, level) => readBestRecord(records.value, mode, size, level);

        const startTimer = timer.start;
        const stopTimer = timer.stop;

        const saveRecordIfBetter = (mode, size, level, correct, timeSec) => {
            return writeRecordIfBetter(records.value, mode, size, level, correct, timeSec);
        };

        const toggleTheme = theme.toggle;
        const showView = navigation.showView;

        const selectDictLevel = (level) => {
            dictLevel.value = level;
            dictPage.value = 1;
            showView('dictionary');
        };

        const selectDictPage = (page) => {
            if (page < 1 || page > dictPageCount.value) return;
            dictPage.value = page;
        };

        const optionLabel = (opt) => getQuizOptionLabel(opt, quizMode.value);

        const optionTextClass = () => getQuizOptionTextClass(quizMode.value);

        const generateOptions = () => {
            const correct = currentQuestion.value;
            options.value = generateQuizOptions(dictionary.value, correct, currentLevel.value, quizMode.value);
            answered.value = false;
            selectedOption.value = null;
            wasLastCorrect.value = false;
        };

        const isCorrect = (opt) => isQuizAnswerCorrect(opt, currentQuestion.value);

        const addToCollection = (word, silent = false) => {
            const result = addCollectionWord(collections.value, word, HSK_LEVELS);
            if (result === 'invalid-level') return result;
            if (result === 'exists') {
                if (!silent) showToast('Từ này đã có trong collections.');
                return result;
            }
            if (!silent) showToast(`Đã thêm «${word.word}» vào collections HSK ${word.level}.`);
            return result;
        };

        const getOptionClass = (opt) => {
            return getQuizOptionClass(opt, currentQuestion.value, answered.value, selectedOption.value);
        };

        const removeFromCollection = (level, index) => {
            collections.value[level].splice(index, 1);
        };

        const clearCollection = (level) => {
            if (confirm(`Xóa toàn bộ collections HSK ${level}?`)) {
                collections.value[level] = [];
            }
        };

        const clearAllCollections = () => {
            if (!confirm('Xóa toàn bộ collections của tất cả cấp độ?')) return;
            for (const level of HSK_LEVELS) collections.value[level] = [];
        };

        const speak = (text) => {
            if (!text) return;
            speakChinese(String(text), selectedVoiceId.value);
        };

        const quizSession = createQuizSessionController({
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
        });
        const {
            startLevel,
            startDictionaryReview,
            startChallenge,
            checkAnswer,
            submitChallenge,
            nextQuestion,
            exitQuiz,
            startReview,
        } = quizSession;

        const previewVoice = (file) => playVoiceSample(file);
        const reader = createReaderController({
            readerText,
            readerSpeaking,
            selectedVoiceId,
            speakChinese,
            stopSpeaking,
            showToast,
        });
        const { speakReader, stopReader } = reader;

        const notebookKey = (w, i) => `${w.word}-${w.level}-${i}`;

        watch(collections, (v) => saveCollections(NB_KEY, v), { deep: true });
        watch(selectedVoiceId, (v) => localStorage.setItem(VOICE_KEY, v));
        watch(isDarkMode, (v) => theme.apply(v));
        watch(dictLevel, () => {
            if (dictPage.value > dictPageCount.value) dictPage.value = 1;
        });

        return {
            loading,
            loadError,
            quizModes,
            wordCountOptions,
            voiceOptions,
            selectedVoiceId,
            selectedVoiceLabel,
            sessionWordCount,
            quizMode,
            modeLabel,
            dictionary,
            collections,
            notebookTotal,
            currentView,
            currentLevel,
            quizQueue,
            quizIndex,
            options,
            currentQuestion,
            answered,
            selectedOption,
            wasLastCorrect,
            readerText,
            readerSpeaking,
            isDarkMode,
            dictLevel,
            dictPage,
            dictPageCount,
            dictVisibleWords,
            dictTabPages,
            getWordCount,
            showView,
            selectDictLevel,
            selectDictPage,
            startLevel,
            startDictionaryReview,
            startChallenge,
            startReview,
            checkAnswer,
            submitChallenge,
            isCorrect,
            getOptionClass,
            nextQuestion,
            exitQuiz,
            optionLabel,
            optionTextClass,
            addToCollection,
            removeFromCollection,
            clearCollection,
            clearAllCollections,
            speak,
            previewVoice,
            speakReader,
            stopReader,
            toggleTheme,
            notebookKey,
            HSK_LEVELS,
            showPinyin,
            toggleShowPinyin,
            timerSeconds,
            formatTime,
            recordLabel,
            getBestRecord,
            sessionCorrectCount,
            challengeAnswer,
            challengeAnswered,
            challengeWasCorrect,
            timerRunning,
            records,
        };
    },
}).mount('#app');
