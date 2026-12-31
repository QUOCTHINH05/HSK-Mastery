import assert from 'node:assert/strict';
import test from 'node:test';
import { groupTopics, filterTopics, passed, topicProgress, createTopicSession } from '../js/study/topics.js';
import { getSinoVietnamese } from '../js/study/sino-vietnamese.js';
import { generateQuizOptions } from '../js/quiz.js';

const words = Array.from({ length: 10 }, (_, i) => ({
    level: 1, id: i + 1, topic: 'greeting', word: '词' + i, meaning: 'Nghĩa ' + i,
}));
const [topic] = groupTopics(words);

function fixture() {
    const spoken = [], effects = [], marks = [];
    const controller = createTopicSession({
        reactive: data => data, speak: text => spoken.push(text), stop: () => {},
        effect: effect => effects.push(effect), mark: (key, status) => marks.push([key, status]),
    });
    controller.open(topic);
    return { controller, state: controller.state, spoken, effects, marks };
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
    const { controller, state, spoken, marks } = fixture();
    assert.deepEqual(marks, [['1:greeting', 'learning']]);
    state.flipped = true;
    controller.showCard(1);
    assert.equal(state.flipped, false);
    controller.showCard(0);
    controller.showCard(1);
    assert.deepEqual(spoken, ['词0', '词1']);
    controller.close();
    assert.equal(state.topic, null);
    assert.equal(marks.length, 1);
});

test('review tests every word once, prevents double scoring, and requires strictly over 80%', () => {
    const { controller, state, marks, effects } = fixture();
    for (const misses of [2, 1]) {
        controller.review();
        assert.equal(state.phase, 'review');
        assert.deepEqual(new Set(state.queue), new Set(words));
        assert.equal(state.queue.length, words.length);
        assert.equal(state.missed.length, 0);
        for (let i = 0; i < words.length; i++) {
            const question = state.queue[i];
            assert.equal(state.index, i);
            assert.equal(new Set(state.choices).size, 4);
            assert.ok(state.choices.includes(question));
            controller.next();
            assert.equal(state.index, i);
            const wrong = state.choices.find(w => w !== question);
            controller.answer(i < misses ? wrong : question);
            controller.answer(wrong);
            controller.next();
        }
        assert.equal(state.missed.length, misses);
        assert.equal(state.phase, 'result');
        assert.deepEqual(marks.at(-1), ['1:greeting', misses === 2 ? 'learning' : 'done']);
    }
    assert.equal(effects.length, 20);
    assert.equal(passed(4, 5), false);
    assert.equal(passed(7, 8), true);
    assert.equal(passed(0, 0), false);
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

test('local progress survives reloads and keeps guests, accounts and levels separate', () => {
    const data = new Map();
    const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
    const guest = topicProgress(storage, '');
    const account = topicProgress(storage, 'a');
    guest.write('1:family', 'learning');
    account.write('1:family', 'done');
    account.write('2:family', 'learning');
    assert.deepEqual(topicProgress(storage, 'a').read(), { '1:family': 'done', '2:family': 'learning' });
    assert.deepEqual(guest.read(), { '1:family': 'learning' });
    assert.deepEqual(topicProgress(storage, 'b').read(), {});
});
