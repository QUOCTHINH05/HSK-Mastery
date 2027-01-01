/**
 * @param {string|null|undefined} s
 */
export function norm(s) {
    return (s == null ? '' : String(s)).trim();
}

/**
 * @param {Record<string, string>[]} data
 */
export function parseRows(data) {
    const seen = new Set();
    const out = [];
    for (const row of data) {
        const id = Number(row.id);
        const level = Number(row.level);
        const word = norm(row.hanzi);
        const pinyin = norm(row.pinyin);
        const meaning = norm(row.meaning_vi);
        if (!Number.isSafeInteger(id) || id < 1 || !word || !pinyin || !meaning) continue;
        if (!Number.isInteger(level) || level < 1 || level > 5) continue;

        // Keep the first entry per level and hanzi for study, as before.
        const dedupeKey = `${level}|${word}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        out.push({
            id, word, pinyin, meaning, level,
            topic: norm(row.topic) || 'other',
            partOfSpeech: norm(row.part_of_speech),
            sinoVietnamese: norm(row.sino_vietnamese),
        });
    }
    return out;
}

/**
 * @param {string} name
 */
export async function fetchCsv(name) {
    const url = encodeURI(name);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${name}: ${res.status}`);
    const text = await res.text();
    return new Promise((resolve, reject) => {
        window.Papa.parse(text, {
            header: true,
            skipEmptyLines: true,
            complete: (r) => resolve(r.data),
            error: reject,
        });
    });
}
