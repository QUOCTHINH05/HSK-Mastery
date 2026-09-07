export function normalizeCollections(raw, levels) {
    const empty = Object.fromEntries(levels.map((level) => [level, []]));
    if (!raw) return empty;
    if (Array.isArray(raw)) {
        for (const word of raw) {
            const level = Number(word.level);
            if (!levels.includes(level)) continue;
            if (!empty[level].some((item) => item.word === word.word)) empty[level].push(word);
        }
        return empty;
    }
    for (const level of levels) {
        const words = Array.isArray(raw[level]) ? raw[level] : [];
        empty[level] = words.filter((word) => word && word.word);
    }
    return empty;
}

export function loadCollections(storageKey, levels) {
    try {
        const raw = JSON.parse(localStorage.getItem(storageKey) || 'null');
        return normalizeCollections(raw, levels);
    } catch (e) {
        return normalizeCollections(null, levels);
    }
}

export function saveCollections(storageKey, collections) {
    localStorage.setItem(storageKey, JSON.stringify(collections));
}

export function addCollectionWord(collections, word, levels) {
    const level = Number(word.level);
    if (!levels.includes(level)) return 'invalid-level';
    if (collections[level].some((item) => item.word === word.word)) return 'exists';
    collections[level].push({ ...word });
    return 'added';
}
