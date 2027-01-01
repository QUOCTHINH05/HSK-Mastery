export function createQuizQueue(words, count = words.length) {
    return [...words].sort(() => Math.random() - 0.5).slice(0, count);
}

function meanings(word) {
    return word.meaning.toLocaleLowerCase('vi').normalize('NFC')
        .replace(/\([^)]*\)/g, '').split(/[,;；/\n]+/).map(part => part.trim()).filter(Boolean);
}

export function generateQuizOptions(dictionary, correct, level, quizMode) {
    const pool = dictionary.filter((word) => word.level === level && word.word !== correct.word);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const wrong = [];
    const label = word => getQuizOptionLabel(word, quizMode).normalize('NFC').trim().toLocaleLowerCase('vi');
    const used = new Set([label(correct)]);
    const accepted = new Set(meanings(correct));

    for (const word of shuffled) {
        if (wrong.length >= 3) break;
        const key = label(word);
        if (used.has(key) || meanings(word).some(part => accepted.has(part))) continue;
        used.add(key);
        wrong.push(word);
    }

    return [correct, ...wrong].slice(0, 4).sort(() => Math.random() - 0.5);
}

export function getQuizOptionLabel(option, quizMode) {
    if (quizMode === 'cn-vi') return option.meaning;
    if (quizMode === 'vi-cn') return option.word;
    return option.word;
}

export function getQuizOptionTextClass(quizMode) {
    if (quizMode === 'vi-cn') return 'cn-font text-xl md:text-2xl';
    return 'text-base md:text-lg';
}

export function isQuizAnswerCorrect(option, question) {
    return option.word === question.word;
}

export function getChallengeAnswer(question, mode) {
    return mode === 'cn-vi' ? question.meaning : question.word;
}

export function getChallengeRecordMode(mode) {
    // Preserve existing Vietnamese -> Chinese challenge records.
    return mode === 'cn-vi' ? 'challenge-cn-vi' : 'challenge';
}

export function isChallengeAnswerCorrect(answer, question, mode) {
    if (!String(answer || '').trim() || !String(getChallengeAnswer(question, mode) || '').trim()) return false;
    const normalize = text => String(text || '').normalize('NFC').trim().toLocaleLowerCase('vi')
        .replace(/\s+/g, ' ').replace(/[.!?。！？]+$/u, '').trim();
    if (mode !== 'cn-vi') {
        return String(answer || '').normalize('NFC').replace(/\s+/g, '')
            === String(question.word || '').normalize('NFC').replace(/\s+/g, '');
    }
    const meaning = String(question.meaning || '');
    // Accept an individual dictionary meaning; accents remain significant.
    const alternatives = [meaning, ...meaning.split(/[,;；/\n]+/)];
    return alternatives.some(text => normalize(text) && normalize(text) === normalize(answer));
}

export function getQuizOptionClass(option, question, answered, selectedOption) {
    if (!answered) return 'border-slate-100 bg-white hover:border-teal-200 hover:bg-teal-50/50 text-slate-800';
    if (isQuizAnswerCorrect(option, question)) return 'border-emerald-400 bg-emerald-50 text-emerald-900';
    if (selectedOption === option) return 'border-rose-400 bg-rose-50 text-rose-900';
    return 'border-slate-100 bg-slate-50/80 text-slate-400';
}
