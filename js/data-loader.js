import { fetchCsv, parseRows } from './csv.js?v=20261231-2';

export async function loadDictionary() {
    const rows = await fetchCsv('data/vocabulary.csv');
    return parseRows(rows);
}
