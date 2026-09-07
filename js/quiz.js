export function createQuizQueue(words, count = words.length) {
    return [...words].sort(() => Math.random() - 0.5).slice(0, count);
}

export function generateQuizOptions(dictionary, correct, level, quizMode) {
    const pool = dictionary.filter((word) => word.level === level && word.word !== correct.word);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const wrong = [];
    const used = new Set([correct.word]);

    for (const word of shuffled) {
        if (wrong.length >= 3) break;
        const key = `${word.word}|${quizMode.includes('en') ? word.english : word.meaning}`;
        if (used.has(key)) continue;
        used.add(key);
        wrong.push(word);
    }

    return [correct, ...wrong].slice(0, 4).sort(() => Math.random() - 0.5);
}

export function getQuizOptionLabel(option, quizMode) {
    if (quizMode === 'cn-vi') return option.meaning;
    if (quizMode === 'vi-cn') return option.word;
    if (quizMode === 'cn-en') return option.english;
    return option.word;
}

export function getQuizOptionTextClass(quizMode) {
    if (quizMode === 'vi-cn' || quizMode === 'en-cn') return 'cn-font text-xl md:text-2xl';
    return 'text-base md:text-lg';
}

export function isQuizAnswerCorrect(option, question) {
    return option.word === question.word;
}

export function getQuizOptionClass(option, question, answered, selectedOption) {
    if (!answered) return 'border-slate-100 bg-white hover:border-teal-200 hover:bg-teal-50/50 text-slate-800';
    if (isQuizAnswerCorrect(option, question)) return 'border-emerald-400 bg-emerald-50 text-emerald-900';
    if (selectedOption === option) return 'border-rose-400 bg-rose-50 text-rose-900';
    return 'border-slate-100 bg-slate-50/80 text-slate-400';
}
