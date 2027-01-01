import { createApp, ref, computed, onMounted, watch } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { reactive, onBeforeUnmount, nextTick } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { NB_KEY, quizModes, wordCountOptions, voiceOptions, VOICE_KEY, AI_CONFIG } from './config.js?v=20261227-2';
import { createApiClient } from './api/client.js?v=20261204-1';
import { createTutorController, countCharacters } from './tutor/state.js?v=20261130-2';
import { createLearningController } from './tutor/learning.js?v=20261204-1';
import { loadDictionary } from './data-loader.js?v=20261231-2';
import { speakChinese, stopSpeaking, refreshZhVoices, playEffect } from './speech.js?v=20261231-2';
import { loadRecords, getBestRecord as readBestRecord, saveRecordIfBetter as writeRecordIfBetter } from './records.js?v=20261228-1';
import { loadCollections, saveCollections, addCollectionWord } from './collections.js';
import { DICT_PAGE_SIZE, groupWordsByLevel, getDictionaryPageCount, getDictionaryPage, getDictionaryTabPages, getDictionaryWordCount, buildDictionarySearchIndex, searchDictionary } from './dictionary.js?v=20261205-1';
import { generateQuizOptions, getQuizOptionLabel, getQuizOptionTextClass, isQuizAnswerCorrect, getQuizOptionClass, getChallengeAnswer, getChallengeRecordMode } from './quiz.js?v=20261231-2';
import { createTimer, formatTime as formatClock } from './timer.js';
import { createReaderController } from './reader.js';
import { showToast } from './ui/toast.js';
import { createThemeController } from './ui/theme.js';
import { mountPalettePicker } from './ui/palette.js';
import { mountAccount } from './auth/ui.js';
import { wordKey } from './auth/progress.js';
import { createNavigationController } from './ui/navigation.js';
import { createSidebarController, navigationGroups } from './ui/sidebar.js?v=20261227-2';
import { createQuizSessionController } from './quiz-session.js?v=20261231-1';
import studyPageTemplate from './templates/study-page.js?v=20261231-3';
import StudyDashboard from './study/dashboard.js';
import { getSinoVietnamese } from './study/sino-vietnamese.js';
import ReadingLibrary from './readings/library.js?v=20261227-2';

const HSK_LEVELS = [1, 2, 3, 4, 5];
const PINYIN_KEY = 'hsk_mastery_show_pinyin_v1';
const savedShowPinyin = localStorage.getItem(PINYIN_KEY);
const showPinyin = ref(savedShowPinyin !== null ? savedShowPinyin === 'true' : true);
function toggleShowPinyin() {
    showPinyin.value = !showPinyin.value;
    localStorage.setItem(PINYIN_KEY, showPinyin.value);
}

createApp({
    template: studyPageTemplate,
    components: { ReadingLibrary, StudyDashboard },
    setup() {
        const loading = ref(true);
        const loadError = ref('');
        const dictionary = ref([]);
        const entryView = window.location.hash === '#voice' ? 'readings' : window.location.hash.slice(1);
        const allowedEntryViews = navigationGroups.filter(group => !group.ai || AI_CONFIG.enabled).flatMap(group => group.items.map(item => item.view));
        const currentView = ref(allowedEntryViews.includes(entryView) ? entryView : 'dashboard');
        const sidebar = createSidebarController({ reactive, nextTick, window, document });
        const shell = sidebar.state;
        const sidebarGroups = navigationGroups.filter(group => !group.ai || AI_CONFIG.enabled);
        const activeNavView = computed(() => ['quiz', 'challenge'].includes(currentView.value) ? 'dashboard' : currentView.value);
        const pageInfo = computed(() => {
            for (const group of sidebarGroups) {
                const item = group.items.find(item => item.view === currentView.value);
                if (item) return { ...item, group: group.label };
            }
            return { label: 'Phiên luyện tập', description: 'Từng bước ghi nhớ, mỗi ngày tiến bộ', group: 'Học tập' };
        });
        const tutor = createTutorController({
            reactive, storage: localStorage, baseUrl: AI_CONFIG.baseUrl,
            apiFactory: (options) => createApiClient({ ...options, timeoutMs: AI_CONFIG.timeoutMs }),
            confirmDelete: (message) => window.confirm(message),
        });
        const chat = tutor.state;
        const learning = createLearningController({
            reactive,
            apiFactory: options => createApiClient({ ...options, timeoutMs: AI_CONFIG.timeoutMs }),
            connection: () => ({ baseUrl: chat.baseUrl, apiKey: chat.apiKey }),
            addWord: word => addToCollection(word),
            collectionWords: level => collections.value[level] || [],
        });
        const learn = learning.state;
        const chatSession = computed(() => tutor.session());
        const chatMessages = computed(() => chatSession.value?.messages || []);
        const chatStatus = computed(() => chat.pending
            ? (chat.phase === 'queued' ? 'Đang chờ đến lượt…' : 'Tutor đang trả lời…') : chat.healthLabel);
        watch(currentView, (view, previous) => {
            if (view === 'readings') stopSpeaking();
            if (view !== previous) sidebar.navigated();
            if (['scan', 'ai-quiz'].includes(previous) && view !== previous) learning.leave();
            if (['scan', 'ai-quiz'].includes(view)) void learning.checkHealth();
            if (previous === 'tutor' && view !== 'tutor') tutor.stop();
            if (view === 'tutor') void tutor.checkHealth();
        }, { immediate: true });
        watch(() => chat.scrollVersion, async () => {
            await nextTick();
            const box = document.getElementById('tutor-messages');
            if (box && chat.follow) box.scrollTop = box.scrollHeight;
        });
        const trackChatScroll = (event) => {
            const box = event.target;
            chat.follow = box.scrollHeight - box.scrollTop - box.clientHeight < 64;
        };
        const scrollChatDown = () => { chat.follow = true; chat.scrollVersion++; };
        const copyChatMessage = async (message) => {
            try {
                await navigator.clipboard.writeText(message.text);
                chat.copiedId = message.id;
                setTimeout(() => { chat.copiedId = ''; }, 1800);
            } catch { showToast('Chưa sao chép được. Bạn có thể chọn và sao chép văn bản.'); }
        };
        onBeforeUnmount(() => { tutor.dispose(); learning.dispose(); sidebar.dispose(); stopSpeaking(); });
        const quizMode = ref('cn-vi');
        const entryLevel = Number(new URLSearchParams(window.location.search).get('level'));
        const studyLevel = ref(HSK_LEVELS.includes(entryLevel) ? entryLevel : 0);
        const studyOwner = ref('');
        const dashboardKey = ref(0);
        const exerciseType = ref('quiz');
        const challengeAnswer = ref('');
        const challengeAnswered = ref(false);
        const challengeWasCorrect = ref(false);

        const collections = ref(loadCollections(NB_KEY, HSK_LEVELS));

        const records = ref(loadRecords());
        let account;
        let accountData = null;
        const wordsByKey = new Map();
        function applyProgress(data) {
            accountData = data;
            if (!data) {
                collections.value = loadCollections(NB_KEY, HSK_LEVELS);
                records.value = loadRecords();
                return;
            }
            const grouped = Object.fromEntries(HSK_LEVELS.map(level => [level, []]));
            for (const key of data.words) {
                const word = wordsByKey.get(key);
                if (word) grouped[word.level].push(word);
            }
            collections.value = grouped;
            records.value = data.records;
        }
        function saveCollectionChanges(words, added) {
            if (!accountData) return saveCollections(NB_KEY, collections.value);
            account.progress.save({ words: Object.fromEntries(words.map(word => [wordKey(word), added])) });
        }
        onBeforeUnmount(() => account?.dispose());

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
        const sessionWordCount = ref(20);

        const dictLevel = ref(1);
        const dictPage = ref(1);
        const dictQuery = ref('');
        const dictSearchLimit = ref(8);
        const dictActiveResult = ref(null);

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
        const challengeExpected = computed(() => getChallengeAnswer(currentQuestion.value, quizMode.value));
        const challengeRecordMode = computed(() => getChallengeRecordMode(quizMode.value));
        const selectedRecordMode = computed(() => exerciseType.value === 'challenge' ? challengeRecordMode.value : quizMode.value);

        const wordsByLevel = computed(() => groupWordsByLevel(dictionary.value, HSK_LEVELS));

        const notebookTotal = computed(() => HSK_LEVELS.reduce((sum, level) => sum + collections.value[level].length, 0));

        const dictWords = computed(() => wordsByLevel.value[dictLevel.value] || []);
        const dictPageCount = computed(() => getDictionaryPageCount(dictWords.value));
        const dictVisibleWords = computed(() => getDictionaryPage(dictWords.value, dictPage.value));
        const dictTabPages = computed(() => getDictionaryTabPages(dictPageCount.value));
        const dictPageStart = computed(() => dictWords.value.length ? (dictPage.value - 1) * DICT_PAGE_SIZE + 1 : 0);
        const dictPageEnd = computed(() => Math.min(dictPage.value * DICT_PAGE_SIZE, dictWords.value.length));
        const dictSearchIndex = computed(() => buildDictionarySearchIndex(dictionary.value));
        const dictSearchResults = computed(() => searchDictionary(dictSearchIndex.value, dictQuery.value));
        const dictSearchPreview = computed(() => dictSearchResults.value.slice(0, dictSearchLimit.value));
        const dictMatchKeys = computed(() => new Set(dictSearchResults.value.map(result => result.key)));
        const isDictionaryMatch = word => dictMatchKeys.value.has(`${word.level}|${word.word}`);
        const isDictionaryActive = word => dictActiveResult.value?.key === `${word.level}|${word.word}`;

        const revealDictionaryResult = async (result, scroll = false) => {
            if (!result) return;
            dictActiveResult.value = result;
            dictLevel.value = result.level;
            dictPage.value = result.page;
            if (scroll) {
                await nextTick();
                document.getElementById(`dict-word-${result.level}-${result.position}`)?.scrollIntoView({
                    block: 'center', inline: 'nearest',
                    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                });
            }
        };
        const jumpDictionaryResult = () => revealDictionaryResult(dictActiveResult.value, true);
        const clearDictionarySearch = () => { dictQuery.value = ''; };
        watch(dictSearchResults, results => {
            dictSearchLimit.value = 8;
            dictActiveResult.value = results[0] || null;
            // Keep input focus and viewport stable while typing, including Chinese IME input.
            if (results.length) void revealDictionaryResult(results[0]);
        }, { flush: 'sync' });

        onMounted(async () => {
            mountPalettePicker();
            account = mountAccount(applyProgress);
            account.auth.subscribe(({ user }) => { studyOwner.value = user?.uid || ''; });
            try {
                dictionary.value = await loadDictionary();
                for (const word of dictionary.value) wordsByKey.set(wordKey(word), word);
                if (accountData) applyProgress(accountData);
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
            return writeRecordIfBetter(records.value, mode, size, level, correct, timeSec,
                accountData ? (key, record) => account.progress.save({ records: { [key]: record } }) : undefined);
        };

        const toggleTheme = theme.toggle;
        const showView = view => {
            if (['quiz', 'challenge'].includes(currentView.value) && currentView.value !== view) {
                stopTimer();
                stopSpeaking();
            }
            navigation.showView(view);
        };
        const openFooterView = async view => {
            showView(view);
            await nextTick();
            window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        };
        const selectSidebarView = view => {
            if (view === 'dashboard') {
                studyLevel.value = 0;
                dashboardKey.value++;
                window.scrollTo(0, 0);
            }
            showView(view);
            sidebar.navigated();
            if (view === 'readings') window.scrollTo(0, 0);
        };

        const selectDictLevel = (level) => {
            dictLevel.value = level;
            dictPage.value = 1;
            showView('dictionary');
        };

        const selectDictPage = (page) => {
            const target = Number(page);
            if (!Number.isInteger(target) || target < 1 || target > dictPageCount.value) return;
            dictPage.value = target;
        };

        const optionLabel = (opt) => getQuizOptionLabel(opt, quizMode.value);

        const optionTextClass = () => getQuizOptionTextClass(quizMode.value);

        const generateOptions = () => {
            const correct = currentQuestion.value;
            options.value = generateQuizOptions(dictionary.value, correct, currentLevel.value, quizMode.value);
            answered.value = false;
            selectedOption.value = null;
        };

        const isCorrect = (opt) => isQuizAnswerCorrect(opt, currentQuestion.value);

        const addToCollection = (word, silent = false) => {
            const result = addCollectionWord(collections.value, word, HSK_LEVELS);
            if (result === 'invalid-level') return result;
            if (result === 'exists') {
                if (!silent) showToast('Từ này đã có trong collections.');
                return result;
            }
            if (!wordsByKey.has(wordKey(word))) wordsByKey.set(wordKey(word), word);
            saveCollectionChanges([word], true);
            if (!silent) showToast(`Đã thêm «${word.word}» vào collections HSK ${word.level}.`);
            return result;
        };

        const getOptionClass = (opt) => {
            return getQuizOptionClass(opt, currentQuestion.value, answered.value, selectedOption.value);
        };

        const removeFromCollection = (level, index) => {
            saveCollectionChanges(collections.value[level].splice(index, 1), false);
        };

        const clearCollection = (level) => {
            if (confirm(`Xóa toàn bộ collections HSK ${level}?`)) {
                saveCollectionChanges(collections.value[level].splice(0), false);
            }
        };

        const clearAllCollections = () => {
            if (!confirm('Xóa toàn bộ collections của tất cả cấp độ?')) return;
            saveCollectionChanges(HSK_LEVELS.flatMap(level => collections.value[level].splice(0)), false);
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

        watch(() => currentView.value === 'quiz' && answered.value && !(shell.mobile && shell.open), (ready, _, onCleanup) => {
            if (!ready) return;
            const handleEnter = event => {
                if (event.key !== 'Enter' || event.defaultPrevented || event.repeat || event.isComposing
                    || event.keyCode === 229 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                if (event.target.closest?.('button:enabled, a[href], input, textarea, select, summary, [contenteditable], dialog')) return;
                event.preventDefault();
                nextQuestion();
            };
            window.addEventListener('keydown', handleEnter);
            onCleanup(() => window.removeEventListener('keydown', handleEnter));
        });

        const startStudy = ({ type, direction, count }) => {
            if (!HSK_LEVELS.includes(studyLevel.value) || !wordCountOptions.includes(count)
                || !quizModes.some(mode => mode.id === direction)) return;
            quizMode.value = direction;
            sessionWordCount.value = count;
            exerciseType.value = type;
            window.scrollTo(0, 0);
            if (exerciseType.value === 'challenge') startChallenge(studyLevel.value);
            else if (exerciseType.value === 'quiz') startLevel(studyLevel.value);
        };

        const reader = createReaderController({
            readerText,
            readerSpeaking,
            selectedVoiceId,
            speakChinese,
            stopSpeaking,
            showToast,
        });
        const { speakReader, stopReader } = reader;
        const scanToReader = () => { readerText.value = learn.text; showView('reader'); };
        const scanToTutor = () => {
            if (!learn.text.trim() || chat.pending) return;
            tutor.useStarter(`Giải thích đoạn tiếng Trung sau bằng tiếng Việt:\n${learn.text}`);
            showView('tutor');
        };

        const notebookKey = (w, i) => `${w.word}-${w.level}-${i}`;

        watch(selectedVoiceId, (v) => localStorage.setItem(VOICE_KEY, v));
        watch(isDarkMode, (v) => theme.apply(v));
        watch(dictLevel, () => {
            if (dictPage.value > dictPageCount.value) dictPage.value = 1;
        });

        return {
            DICT_PAGE_SIZE, dictQuery, dictSearchLimit, dictActiveResult, dictSearchResults, dictSearchPreview,
            dictPageStart, dictPageEnd, isDictionaryMatch, isDictionaryActive,
            revealDictionaryResult, jumpDictionaryResult, clearDictionarySearch,
            openFooterView,
            studyLevel, studyOwner, dashboardKey, wordsByLevel, exerciseType, startStudy, challengeExpected, challengeRecordMode, selectedRecordMode,
            sidebar, shell, sidebarGroups, activeNavView, pageInfo, selectSidebarView,
            learning, learn, scanToReader, scanToTutor,
            tutor, chat, chatSession, chatMessages, chatStatus, trackChatScroll, scrollChatDown,
            copyChatMessage, countCharacters, AI_CONFIG,
            loading,
            loadError,
            quizModes,
            wordCountOptions,
            voiceOptions,
            selectedVoiceId,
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
            getSinoVietnamese,
            removeFromCollection,
            clearCollection,
            clearAllCollections,
            speak,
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
