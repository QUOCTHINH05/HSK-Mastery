import { ref, computed, watch, nextTick } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { quizModes, wordCountOptions } from '../config.js?v=20261227-2';
import template from '../templates/study/dashboard.js?v=20261231-2';

const scenes = ['lesson', 'terraces', 'river', 'lanterns', 'passage'];
const modes = [
    { id: 'quiz', title: 'Trắc nghiệm', description: 'Chọn đáp án đúng trong bốn lựa chọn.' },
    { id: 'challenge', title: 'Thử thách', description: 'Tự nhập chữ Hán hoặc nghĩa tiếng Việt.' },
];

export default {
    template,
    props: ['wordsByLevel', 'initialLevel', 'direction', 'count'],
    emits: ['level', 'start'],
    setup(props, { emit }) {
        const heading = ref(null);
        const level = ref(props.initialLevel);
        const mode = ref(null);
        const direction = ref(props.direction);
        const count = ref(props.count);
        const catalog = computed(() => scenes.map((image, i) => {
            const words = props.wordsByLevel[i + 1];
            return { level: i + 1, image, total: words.length };
        }));
        const current = computed(() => catalog.value[level.value - 1]);
        const page = computed(() => !level.value ? 'levels' : !mode.value ? 'modes' : 'setup');

        function chooseLevel(value) {
            level.value = value;
            emit('level', value);
        }
        function start() {
            emit('start', { type: mode.value.id, direction: direction.value, count: count.value });
        }

        function back() {
            if (mode.value) mode.value = null;
            else chooseLevel(0);
        }

        watch(page, async () => {
            await nextTick();
            window.scrollTo(0, 0);
            heading.value?.focus({ preventScroll: true });
        });

        return { heading, level, mode, page, direction, count, catalog,
            current, chooseLevel, start, back, modes, quizModes, wordCountOptions };
    },
};
