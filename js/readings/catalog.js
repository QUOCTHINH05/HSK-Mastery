const TYPES = {
    lesson: { title: 'Bài học', description: 'Luyện đọc theo từng bài khóa, từ đời sống đến văn hóa Trung Quốc.' },
    passage: { title: 'Đoạn văn dài', description: 'Theo dõi những câu chuyện và góc nhìn về học tập, du lịch và cuộc sống.' },
};

export function groupReadings(rows) {
    const groups = new Map();
    for (const row of rows) {
        if (!row.id || !row.type || !row.content?.cn) continue;
        const { type, id } = row;
        if (!groups.has(type)) {
            const info = TYPES[type] || { title: type, description: 'Chọn bài để luyện nghe và đọc hiểu.' };
            groups.set(type, { type, ...info, items: [] });
        }
        const lesson = /^(\d+)_(\d+)$/.exec(id);
        const name = lesson ? 'Bài ' + lesson[1] + ' · Phần ' + Number(lesson[2])
            : /^P\d+$/.test(id) ? 'Đoạn ' + id.slice(1) : id;
        groups.get(type).items.push({ ...row, name, title: row.topicVi || row.topic || name });
    }
    return [...groups.values()].map(group => ({
        ...group,
        levels: [...new Set(group.items.map(item => item.level))].map(l => 'HSK ' + l).join(' · '),
    }));
}

// Sentence numbers in "join" are one-based. Attach those sentences to the
// preceding one when one translation covers multiple source sentences (or vice versa).
function splitText(text, chinese, joins = []) {
    const boundary = chinese ? /(?<=[。！？][”’"]?)(?![”’"]|$)\s*/u : /(?<=[.!?][”’"]?)(?:\s+|(?=“))/u;
    const parts = [];
    text.trim().split(boundary).forEach((sentence, index) => {
        if (index && joins.includes(index + 1)) parts[parts.length - 1] += (chinese ? '' : ' ') + sentence;
        else parts.push(sentence);
    });
    return parts;
}

export function readingBlocks({ content, join = {} }) {
    const cn = splitText(content.cn, true, join.cn);
    const pinyin = splitText(content.pinyin || '', false, join.pinyin || join.cn);
    const vi = splitText(content.vi || '', false, join.vi);
    // For new, unaligned content, show the complete texts without pairing unrelated sentences.
    if (cn.length !== pinyin.length || cn.length !== vi.length) return [content];
    return cn.map((text, i) => ({ cn: text, pinyin: pinyin[i], vi: vi[i] }));
}

export function clock(seconds) {
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
