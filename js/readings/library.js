import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { clock, groupReadings, readingBlocks } from './catalog.js';
import { createReadingPlayer } from './player.js';
import template from '../templates/study/readings.js';

export default {
    template,
    setup() {
        const groups = ref([]);
        const group = ref(null);
        const reading = ref(null);
        const loading = ref(false);
        const error = ref('');
        const heading = ref(null);
        const dock = ref(null);
        const transcript = ref(null);
        const player = createReadingPlayer(reactive);
        const media = player.state;
        const active = computed(() => ['playing', 'buffering'].includes(media.status));
        const playLabel = computed(() => active.value ? 'Tạm dừng' : media.status === 'paused' ? 'Tiếp tục' : 'Phát');
        const blocks = computed(() => reading.value ? readingBlocks(reading.value) : []);
        const languages = [
            { key: 'cn', label: 'Tiếng Trung' },
            { key: 'pinyin', label: 'Pinyin' },
            { key: 'vi', label: 'Tiếng Việt' },
        ];
        const visible = reactive({ cn: true, pinyin: true, vi: false });
        const hasText = computed(() => Object.values(visible).some(Boolean));
        const abort = new AbortController();
        let previousScroll = 0;
        let trigger;
        let resumeBlock = null;

        async function toggleLanguage(key) {
            const top = dock.value.getBoundingClientRect().bottom;
            if (transcript.value) {
                const lines = [...transcript.value.children];
                const index = lines.findIndex(line => line.getBoundingClientRect().bottom > top + 32);
                resumeBlock = index > 0 ? index : null;
            }
            visible[key] = !visible[key];
            await nextTick();
            const anchor = transcript.value?.children[resumeBlock];
            if (anchor) {
                const offset = dock.value.offsetHeight + 12;
                window.scrollBy(0, anchor.getBoundingClientRect().top - offset);
            }
        }

        async function load() {
            loading.value = true;
            error.value = '';
            try {
                const res = await fetch('data/readings.json', { signal: abort.signal });
                if (!res.ok) throw new Error('Missing readings');
                groups.value = groupReadings(await res.json());
            } catch (err) {
                if (err.name !== 'AbortError') error.value = 'Không tải được danh sách bài đọc.';
            } finally {
                loading.value = false;
            }
        }

        async function focusPage() {
            await nextTick();
            heading.value?.focus({ preventScroll: true });
            window.scrollTo(0, 0);
        }

        function chooseGroup(category) {
            group.value = category;
            focusPage();
        }

        function chooseReading(item, button) {
            previousScroll = window.scrollY;
            trigger = button.id;
            resumeBlock = null;
            reading.value = item;
            player.open(item, blocks.value);
            focusPage();
        }

        async function back() {
            if (!reading.value) {
                group.value = null;
                focusPage();
                return;
            }
            player.dispose();
            reading.value = null;
            await nextTick();
            (document.getElementById(trigger) || heading.value)?.focus({ preventScroll: true });
            window.scrollTo(0, previousScroll);
        }

        onMounted(load);
        onBeforeUnmount(() => { abort.abort(); player.dispose(); });
        return {
            groups, group, reading, blocks, languages, visible, hasText,
            load, loading, error, heading, dock, transcript, toggleLanguage, chooseGroup, chooseReading, back,
            media, player, active, playLabel, clock,
        };
    },
};
