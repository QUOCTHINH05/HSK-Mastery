import { normalizeDictionaryQuery } from '../dictionary.js?v=20261205-1';
import { topicNames } from './topic-names.js';

export const statusLabels = { new: 'Chưa học', learning: 'Đang học', done: 'Đã hoàn thành' };

export function groupTopics(words) {
    const groups = new Map();
    for (const word of words) {
        const slug = word.topic || 'other';
        const key = word.level + ':' + slug;
        if (!groups.has(key)) {
            const title = topicNames[slug] || slug.replaceAll('_', ' ');
            groups.set(key, { key, title, words: [], search: normalizeDictionaryQuery(title + ' ' + slug) });
        }
        groups.get(key).words.push(word);
    }
    return [...groups.values()].map((topic, index) => ({ ...topic, number: index + 1 }));
}

export function filterTopics(topics, progress, query, filter) {
    const term = normalizeDictionaryQuery(query);
    return topics.filter(topic => (!filter || (progress[topic.key] || 'new') === filter)
        && (topic.search.includes(term) || topic.words.some(w => w.word.includes(term))));
}

export function createTopicSession({ reactive, speak, stop }) {
    const state = reactive({
        topic: null, phase: 'cards', index: 0, flipped: false,
    });
    let furthest = -1;

    function open(topic) {
        state.topic = topic;
        state.phase = 'cards';
        furthest = -1;
        showCard(0);
    }

    function showCard(index) {
        const word = state.topic.words[index];
        if (!word || state.phase !== 'cards') return;
        state.index = index;
        state.flipped = false;
        stop();
        if (index > furthest) {
            furthest = index;
            speak(word.word);
        }
    }

    function close() {
        stop();
        state.topic = null;
    }

    return { state, open, showCard, close };
}
