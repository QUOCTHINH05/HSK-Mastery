/** @typedef {{ id: string, label: string, hint: string, icon: string }} QuizMode */

/** @type {string} */
export const NB_KEY = 'hsk_mastery_notebook_v1';

/** @type {QuizMode[]} */
export const quizModes = [
    { id: 'cn-vi', label: 'Trung → Việt', hint: 'Xem chữ Hán, chọn nghĩa tiếng Việt', icon: 'fa-solid fa-arrow-right' },
    { id: 'vi-cn', label: 'Việt → Trung', hint: 'Xem nghĩa Việt, chọn chữ Hán đúng', icon: 'fa-solid fa-arrow-left' },
];

/** Số từ trong một phiên ôn */
export const wordCountOptions = [10, 20, 50, 100];

// Web Speech presets for vocabulary and pasted text. Recordings live in readings.json.
export const voiceOptions = [
    { id: 'daoMing', label: 'Tiêu chuẩn' },
    { id: 'guoChao', label: 'Chậm' },
    { id: 'jing', label: 'Trầm' },
];

export const VOICE_KEY = 'hsk_mastery_voice_v1';

// Tutor checks the backend only when its screen is opened.
export const AI_CONFIG = Object.freeze({
    enabled: true,
    baseUrl: 'http://127.0.0.1:8000',
    timeoutMs: 220000,
});
