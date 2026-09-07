const RECORDS_KEY = 'hsk_mastery_records_v1';

export function loadRecords() {
    try {
        return JSON.parse(localStorage.getItem(RECORDS_KEY) || '{}') || {};
    } catch (e) {
        return {};
    }
}

export function getRecordKey(mode, size, level) {
    return `${mode}::${size}::${level}`;
}

export function getBestRecord(records, mode, size, level) {
    return records[getRecordKey(mode, size, level)] || null;
}

export function saveRecordIfBetter(records, mode, size, level, correct, timeSec) {
    const key = getRecordKey(mode, size, level);
    const previous = records[key];
    const now = new Date().toISOString();

    if (!previous || correct > previous.correct || (correct === previous.correct && timeSec < previous.time)) {
        records[key] = { correct, time: timeSec, date: now };
        localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
        return true;
    }
    return false;
}
