import assert from 'node:assert/strict';
import test from 'node:test';
import { generateQuizOptions } from '../js/quiz.js';

const words = Array.from({ length: 10 }, (_, i) => ({
    level: 1, id: i + 1, topic: 'greeting', word: '词' + i, meaning: 'Nghĩa ' + i,
}));

test('wrong options cannot repeat the correct meaning or one of its synonyms', () => {
    const question = { ...words[0], meaning: 'chuyện, sự việc' };
    const similar = { ...words[1], meaning: 'Sự việc' };
    const pool = [question, similar, ...words.slice(2, 5)];
    for (const mode of ['cn-vi', 'vi-cn']) {
        const choices = generateQuizOptions(pool, question, 1, mode);
        assert.equal(choices.length, 4);
        assert.ok(!choices.includes(similar));
    }
});
