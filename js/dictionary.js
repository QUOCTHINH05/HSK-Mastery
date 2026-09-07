export const DICT_PAGE_SIZE = 100;

export function groupWordsByLevel(dictionary, levels) {
    const wordsByLevel = Object.fromEntries(levels.map((level) => [level, []]));
    for (const word of dictionary) {
        if (levels.includes(word.level)) wordsByLevel[word.level].push(word);
    }
    return wordsByLevel;
}

export function getDictionaryPageCount(words, pageSize = DICT_PAGE_SIZE) {
    return Math.max(1, Math.ceil(words.length / pageSize));
}

export function getDictionaryPage(words, page, pageSize = DICT_PAGE_SIZE) {
    const start = (page - 1) * pageSize;
    return words.slice(start, start + pageSize);
}

export function getDictionaryTabPages(pageCount) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
}

export function getDictionaryWordCount(wordsByLevel, level) {
    return wordsByLevel[level]?.length || 0;
}
