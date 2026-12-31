import assert from 'node:assert/strict';
import test from 'node:test';
import { groupTopics, filterTopics, createTopicSession } from '../js/study/topics.js';
import { getSinoVietnamese } from '../js/study/sino-vietnamese.js';
import { generateQuizOptions } from '../js/quiz.js';

const words = Array.from({ length: 10 }, (_, i) => ({
    level: 1, id: i + 1, topic: 'greeting', word: '词' + i, meaning: 'Nghĩa ' + i,
}));
const [topic] = groupTopics(words);

function fixture() {
    const spoken = [];
    const controller = createTopicSession({
        reactive: data => data, speak: text => spoken.push(text), stop: () => {},
    });
    controller.open(topic);
    return { controller, state: controller.state, spoken };
}

test('catalogue separates levels and supports Vietnamese, Hanzi, status and fallback', () => {
    const groups = groupTopics([...words, { ...words[0], level: 2, word: '你好' }, { ...words[1], topic: '' }]);
    assert.deepEqual(groups.map(t => t.key), ['1:greeting', '2:greeting', '1:other']);
    const progress = { '1:greeting': 'done', '2:greeting': 'learning' };
    assert.deepEqual(filterTopics(groups, progress, 'CHAO HOI', 'done'), [groups[0]]);
    assert.deepEqual(filterTopics(groups, progress, '你好', 'learning'), [groups[1]]);
    assert.deepEqual(filterTopics(groups, progress, '', 'new'), [groups[2]]);
});

test('the CSV takes priority over supplemental flashcard readings', () => {
    assert.equal(getSinoVietnamese({ word: '你好', sinoVietnamese: '' }), 'nhĩ hảo');
    assert.equal(getSinoVietnamese({ word: '你好', sinoVietnamese: 'nhĩ hảo (CSV)' }), 'nhĩ hảo (CSV)');
});

test('each new card opens on the front and auto-plays only on its first visit', () => {
    const { controller, state, spoken } = fixture();
    state.flipped = true;
    controller.showCard(1);
    assert.equal(state.flipped, false);
    controller.showCard(0);
    controller.showCard(1);
    assert.deepEqual(spoken, ['词0', '词1']);
    controller.close();
    assert.equal(state.topic, null);
});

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
