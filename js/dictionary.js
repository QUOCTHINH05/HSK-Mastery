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

export function normalizeDictionaryQuery(value) {
    return String(value || '').normalize('NFKD').replace(/\p{M}/gu, '')
        .replace(/[đĐ]/g, 'd').toLocaleLowerCase('vi').trim().replace(/\s+/g, ' ');
}

// Normalize once when CSV data changes; positions follow the same per-level order as the table.
export function buildDictionarySearchIndex(dictionary, pageSize = DICT_PAGE_SIZE) {
    const counts = new Map();
    return dictionary.map(word => {
        const position = (counts.get(word.level) || 0) + 1;
        counts.set(word.level, position);
        return {
            ...word, key: `${word.level}|${word.word}`, position,
            page: Math.ceil(position / pageSize),
            searchHan: normalizeDictionaryQuery(word.word),
            searchMeaning: normalizeDictionaryQuery(word.meaning),
            searchTerms: String(word.meaning || '').split(/[,;；/\n]+/).map(normalizeDictionaryQuery),
        };
    });
}

export function searchDictionary(index, query) {
    const keyword = normalizeDictionaryQuery(query);
    if (!keyword) return [];
    // Buckets preserve source order for equal relevance and avoid sorting large match lists.
    const buckets = Array.from({ length: 6 }, () => []);
    for (const entry of index) {
        let rank = -1;
        if (entry.searchHan === keyword) rank = 0;
        else if (entry.searchTerms.includes(keyword)) rank = 1;
        else if (entry.searchHan.startsWith(keyword)) rank = 2;
        else if (entry.searchMeaning.startsWith(keyword)) rank = 3;
        else if (entry.searchHan.includes(keyword)) rank = 4;
        else if (entry.searchMeaning.includes(keyword)) rank = 5;
        if (rank >= 0) buckets[rank].push(entry);
    }
    return buckets.flat();
}
