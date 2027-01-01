import { normalizeDictionaryQuery } from '../dictionary.js?v=20261205-1';
import { createQuizQueue, generateQuizOptions, isQuizAnswerCorrect } from '../quiz.js?v=20261231-2';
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

export function passed(correct, total) {
    return total > 0 && correct * 5 > total * 4;
}

export function topicProgress(storage, uid) {
    const key = 'hsk_mastery_topics_v1:' + (uid ? 'user:' + uid : 'guest');
    function read() {
        try {
            const saved = JSON.parse(storage.getItem(key) || '{}');
            return Object.fromEntries(Object.entries(saved).filter(([, value]) =>
                value === 'done' || value === 'learning'));
        } catch { return {}; }
    }
    return {
        read,
        write(topicKey, status) {
            storage.setItem(key, JSON.stringify({ ...read(), [topicKey]: status }));
        },
    };
}

// A topic review uses its own queue and score, independent of timed practice and records.
export function createTopicSession({ reactive, speak, stop, mark, effect }) {
    const state = reactive({
        topic: null, phase: 'cards', index: 0, flipped: false, queue: [],
        choices: [], selected: null, missed: [],
    });
    let furthest = -1;

    function open(topic) {
        state.topic = topic;
        state.phase = 'cards';
        state.missed = [];
        furthest = -1;
        mark(topic.key, 'learning', true);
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

    function review() {
        stop();
        state.queue = createQuizQueue(state.topic.words);
        state.missed = [];
        state.phase = 'review';
        ask(0);
    }

    function ask(index) {
        state.index = index;
        state.selected = null;
        const question = state.queue[index];
        state.choices = generateQuizOptions(state.queue, question, question.level, 'cn-vi');
    }

    function answer(option) {
        if (state.selected || state.phase !== 'review') return;
        const question = state.queue[state.index];
        state.selected = option;
        const correct = isQuizAnswerCorrect(option, question);
        if (!correct) state.missed.push(question);
        const total = state.queue.length;
        if (state.index + 1 === total) {
            mark(state.topic.key, passed(total - state.missed.length, total) ? 'done' : 'learning');
        }
        effect(correct ? 'right' : 'wrong');
    }

    function next() {
        if (state.phase !== 'review' || !state.selected) return;
        stop();
        if (state.index + 1 < state.queue.length) return ask(state.index + 1);
        state.phase = 'result';
    }

    function close() {
        stop();
        state.topic = null;
    }

    return { state, open, showCard, review, answer, next, close };
}
