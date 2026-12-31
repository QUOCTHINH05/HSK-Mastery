import { ref, reactive, computed, watch, nextTick, onBeforeUnmount } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { quizModes, wordCountOptions } from '../config.js?v=20261227-2';
import { speakChinese, stopSpeaking, playEffect } from '../speech.js?v=20261231-2';
import { showToast } from '../ui/toast.js';
import { getSinoVietnamese } from './sino-vietnamese.js';
import { createTopicSession, groupTopics, filterTopics, statusLabels, topicProgress, passed } from './topics.js';
import template from '../templates/study/dashboard.js?v=20261231-2';

const scenes = ['lesson', 'terraces', 'river', 'lanterns', 'passage'];
const modes = [
    { id: 'quiz', title: 'Trắc nghiệm', description: 'Chọn đáp án đúng trong bốn lựa chọn.' },
    { id: 'challenge', title: 'Thử thách', description: 'Tự nhập chữ Hán hoặc nghĩa tiếng Việt.' },
    { id: 'topics', title: 'Học theo chủ đề', description: 'Học bằng flashcard rồi ôn lại qua trắc nghiệm.' },
];

export default {
    template,
    props: ['wordsByLevel', 'initialLevel', 'voice', 'owner', 'direction', 'count'],
    emits: ['level', 'start'],
    setup(props, { emit }) {
        const heading = ref(null);
        const level = ref(props.initialLevel);
        const mode = ref(null);
        const direction = ref(props.direction);
        const count = ref(props.count);
        const query = ref('');
        const filter = ref('');
        const progress = ref({});
        let store;
        const catalog = computed(() => scenes.map((image, i) => {
            const words = props.wordsByLevel[i + 1];
            return { level: i + 1, image, total: words.length, topics: groupTopics(words) };
        }));
        const current = computed(() => catalog.value[level.value - 1]);
        const completed = item => item.topics.filter(t => progress.value[t.key] === 'done').length;
        const visible = computed(() => filterTopics(current.value.topics, progress.value, query.value, filter.value));

        function mark(key, status, starting = false) {
            if (starting && progress.value[key]) return;
            progress.value[key] = status;
            try { store.write(key, status); }
            catch { showToast('Không thể lưu tiến độ trên trình duyệt này.'); }
        }

        const audioError = ref(false);
        function speak(word) {
            audioError.value = false;
            speakChinese(word, props.voice, { onError: () => { audioError.value = true; } });
        }
        const session = createTopicSession({ reactive, speak, stop: stopSpeaking, mark, effect: playEffect });
        const lesson = session.state;
        const page = computed(() => !level.value ? 'levels' : !mode.value ? 'modes'
            : mode.value.id !== 'topics' ? 'setup' : lesson.topic ? lesson.phase : 'topics');
        const word = computed(() => lesson.phase === 'cards'
            ? lesson.topic.words[lesson.index] : lesson.queue[lesson.index]);
        const last = computed(() => lesson.index === lesson.topic.words.length - 1);
        const correct = computed(() => lesson.queue.length - lesson.missed.length);
        const success = computed(() => passed(correct.value, lesson.queue.length));
        const following = computed(() => current.value.topics[lesson.topic.number]);

        watch(() => props.owner, uid => {
            if (lesson.topic) session.close();
            store = topicProgress(localStorage, uid);
            progress.value = store.read();
        }, { immediate: true });
        onBeforeUnmount(stopSpeaking);

        function chooseLevel(value) {
            level.value = value;
            emit('level', value);
        }
        function start() {
            emit('start', { type: mode.value.id, direction: direction.value, count: count.value });
        }

        let returnKey;
        function back() {
            if (lesson.topic) {
                if (page.value === 'review' && !(last.value && lesson.selected)
                    && !window.confirm('Thoát bài ôn tập và trở về danh sách chủ đề?')) return;
                returnKey = lesson.topic.key;
                session.close();
            } else if (mode.value) {
                query.value = filter.value = '';
                mode.value = null;
            } else chooseLevel(0);
        }

        watch(() => lesson.index, () => {
            if (lesson.topic && page.value === 'review') {
                window.scrollTo(0, 0);
                heading.value?.focus({ preventScroll: true });
            }
        });
        watch(page, async value => {
            if (value !== 'cards') audioError.value = false;
            await nextTick();
            const previous = returnKey && document.getElementById('topic-' + returnKey);
            returnKey = null;
            if (previous) {
                previous.focus({ preventScroll: true });
                previous.scrollIntoView({ block: 'center' });
            } else {
                window.scrollTo(0, 0);
                heading.value?.focus({ preventScroll: true });
            }
        });

        return { heading, level, mode, page, direction, count, query, filter, progress, catalog,
            current, visible, completed, chooseLevel, start, back, modes, quizModes, wordCountOptions,
            statusLabels, session, lesson, word, last, correct, success, following, speak, audioError, getSinoVietnamese };
    },
};
