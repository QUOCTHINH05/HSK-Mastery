import { ref, reactive, computed, watch, nextTick, onBeforeUnmount } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { quizModes, wordCountOptions } from '../config.js?v=20261227-2';
import { speakChinese, stopSpeaking } from '../speech.js?v=20261231-2';
import { getSinoVietnamese } from './sino-vietnamese.js';
import { createTopicSession, groupTopics, filterTopics } from './topics.js';
import template from '../templates/study/dashboard.js?v=20261231-2';

const scenes = ['lesson', 'terraces', 'river', 'lanterns', 'passage'];
const modes = [
    { id: 'quiz', title: 'Trắc nghiệm', description: 'Chọn đáp án đúng trong bốn lựa chọn.' },
    { id: 'challenge', title: 'Thử thách', description: 'Tự nhập chữ Hán hoặc nghĩa tiếng Việt.' },
    { id: 'topics', title: 'Học theo chủ đề', description: 'Học bằng flashcard.' },
];

export default {
    template,
    props: ['wordsByLevel', 'initialLevel', 'voice', 'direction', 'count'],
    emits: ['level', 'start'],
    setup(props, { emit }) {
        const heading = ref(null);
        const level = ref(props.initialLevel);
        const mode = ref(null);
        const direction = ref(props.direction);
        const count = ref(props.count);
        const query = ref('');
        const catalog = computed(() => scenes.map((image, i) => {
            const words = props.wordsByLevel[i + 1];
            return { level: i + 1, image, total: words.length, topics: groupTopics(words) };
        }));
        const current = computed(() => catalog.value[level.value - 1]);
        const visible = computed(() => filterTopics(current.value.topics, {}, query.value));

        const audioError = ref(false);
        function speak(word) {
            audioError.value = false;
            speakChinese(word, props.voice, { onError: () => { audioError.value = true; } });
        }
        const session = createTopicSession({ reactive, speak, stop: stopSpeaking });
        const lesson = session.state;
        const page = computed(() => !level.value ? 'levels' : !mode.value ? 'modes'
            : mode.value.id !== 'topics' ? 'setup' : lesson.topic ? lesson.phase : 'topics');
        const word = computed(() => lesson.topic.words[lesson.index]);
        const last = computed(() => lesson.index === lesson.topic.words.length - 1);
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
                returnKey = lesson.topic.key;
                session.close();
            } else if (mode.value) {
                query.value = '';
                mode.value = null;
            } else chooseLevel(0);
        }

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

        return { heading, level, mode, page, direction, count, query, catalog,
            current, visible, chooseLevel, start, back, modes, quizModes, wordCountOptions,
            session, lesson, word, last, speak, audioError, getSinoVietnamese };
    },
};
