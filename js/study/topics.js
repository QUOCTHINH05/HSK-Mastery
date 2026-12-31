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
