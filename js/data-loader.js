import { fetchCsv, parseRows } from './csv.js';

const DICTIONARY_FILES = [
    { name: 'data/Từ vựng HSK1-4 - HSK1+2.csv', split: 'hsk12', level: 1 },
    { name: 'data/Từ vựng HSK1-4 - HSK3.csv', level: 3 },
    { name: 'data/Từ vựng HSK1-4 - HSK4.csv', level: 4 },
    { name: 'data/Từ vựng HSK1-4 - HSK5.csv', level: 5 },
];

export async function loadDictionary() {
    const all = [];
    for (const file of DICTIONARY_FILES) {
        const data = await fetchCsv(file.name);
        all.push(...parseRows(data, file));
    }
    return all;
}
