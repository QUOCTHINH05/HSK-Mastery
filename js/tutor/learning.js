const chars = text => Array.from(text).length;

export function createLearningController({ reactive = x => x, apiFactory, connection,
    urls = globalThis.URL, addWord = () => {}, collectionWords = () => [] } = {}) {
    const state = reactive({
        pending: '', error: '', requestId: '', notice: '', checking: false,
        textReady: false, visionReady: false, healthLabel: 'Chưa kiểm tra kết nối',
        maxChars: 1600, maxUploadBytes: 5 * 1024 * 1024,
        file: null, preview: '', imageInfo: null, text: '', translation: '', translatedSource: '',
        level: 1, count: 3, kind: 'meaning', source: 'level', quiz: null,
        answers: {}, submitted: false, cardIndex: 0, cardFlipped: false,
    });
    const api = () => apiFactory(connection());
    let controller = null;
    let healthController = null;
    let version = 0;
    let healthVersion = 0;
    const errorText = error => error.message || 'Không hoàn thành được yêu cầu. Hãy thử lại.';

    async function checkHealth() {
        const current = ++healthVersion;
        healthController?.abort();
        healthController = new AbortController();
        state.checking = true;
        try {
            let data;
            try { data = (await api().aiHealth({ signal: healthController.signal })).data; }
            catch (error) { if (error.health) data = error.health; else throw error; }
            if (current !== healthVersion) return;
            const accepting = data.queue_accepting !== false && !data.recovery_required;
            state.textReady = Boolean(data.text_ready && accepting);
            state.visionReady = Boolean(data.vision_ready && accepting);
            state.healthLabel = data.recovery_required ? 'Cần khởi động lại Ollama và backend'
                : `Chat/Quiz: ${state.textReady ? 'sẵn sàng' : 'chưa sẵn sàng'} · OCR: ${state.visionReady ? 'sẵn sàng' : 'chưa sẵn sàng'}`;
            if (Number.isInteger(data.limits?.max_text_chars)) state.maxChars = data.limits.max_text_chars;
            if (Number.isInteger(data.limits?.max_upload_bytes)) state.maxUploadBytes = data.limits.max_upload_bytes;
        } catch (error) {
            if (current !== healthVersion) return;
            state.textReady = state.visionReady = false;
            state.healthLabel = errorText(error);
        } finally { if (current === healthVersion) state.checking = false; }
    }

    function stop() {
        version++;
        controller?.abort(); controller = null;
        state.pending = '';
    }
    async function run(kind, operation) {
        if (state.pending) return;
        const current = ++version;
        controller = new AbortController();
        state.pending = kind; state.error = ''; state.requestId = ''; state.notice = '';
        try {
            const result = await operation(api(), controller.signal);
            if (current !== version) return;
            state.requestId = result.request_id;
            return result;
        } catch (error) {
            if (current !== version || error.code === 'CANCELLED') return;
            state.error = error.status === 404
                ? 'Backend đang chạy chưa có chức năng này. Hãy dừng và chạy lại backend, rồi thử lại.'
                : errorText(error);
            state.requestId = error.requestId || '';
        } finally {
            if (current === version) { state.pending = ''; controller = null; }
        }
    }
    function clearImage() {
        stop();
        if (state.preview) urls.revokeObjectURL(state.preview);
        state.file = null; state.preview = ''; state.imageInfo = null;
        state.text = ''; state.translation = ''; state.translatedSource = '';
        state.error = ''; state.notice = '';
    }
    function selectFile(file) {
        if (!file) return;
        if (!['image/jpeg', 'image/png'].includes(file.type)) {
            state.error = 'Chỉ nhận ảnh JPEG hoặc PNG. Hãy đổi định dạng ảnh rồi chọn lại.'; return;
        }
        if (!file.size || file.size > state.maxUploadBytes) {
            state.error = `Ảnh phải có dung lượng từ 1 byte đến ${Math.floor(state.maxUploadBytes / 1024 / 1024)} MB.`; return;
        }
        clearImage();
        state.file = file; state.preview = urls.createObjectURL(file);
    }
    function onFile(event) {
        selectFile(event.target.files?.[0]);
        event.target.value = '';
    }
    function editText(text) {
        state.text = text;
        if (text.trim() !== state.translatedSource) { state.translation = ''; state.translatedSource = ''; }
    }
    async function ocr() {
        if (!state.file || state.pending) return;
        const result = await run('ocr', (client, signal) => client.ocr(state.file, { signal }));
        if (!result) return;
        state.text = result.data.text; state.imageInfo = result.data;
        state.translation = ''; state.translatedSource = '';
        state.notice = !state.text.trim() ? 'Không nhận ra văn bản. Hãy chọn ảnh rõ hơn hoặc nhập văn bản thủ công.'
            : result.meta?.truncated ? 'OCR đã chạm giới hạn đầu ra. Hãy chụp đoạn ngắn hơn và kiểm tra phần thiếu.'
                : 'Hãy kiểm tra và sửa văn bản, đặc biệt các ký tự [???], trước khi bấm dịch.';
    }
    async function translate() {
        const text = state.text.trim();
        if (!text || state.pending) return;
        if (chars(text) > state.maxChars) { state.error = `Hãy chia đoạn tối đa ${state.maxChars} ký tự.`; return; }
        // Hide an earlier translation while replacing it, including on failure.
        state.translation = ''; state.translatedSource = '';
        const result = await run('translate', (client, signal) => client.translate(text, { signal }));
        if (!result || state.text.trim() !== text) return;
        state.translation = result.data.text; state.translatedSource = text;
        if (result.meta?.truncated) state.notice = 'Bản dịch đã chạm giới hạn đầu ra; hãy chia đoạn nhỏ hơn.';
    }
    async function generate() {
        if (state.pending) return;
        const words = state.source === 'collection'
            ? [...new Set(collectionWords(state.level).map(w => w.word))].slice(0, 12) : [];
        if (state.source === 'collection' && words.length < state.count) {
            state.error = `Collections HSK ${state.level} cần ít nhất ${state.count} từ khác nhau.`; return;
        }
        const result = await run('quiz', (client, signal) => client.generateQuiz({
            hsk_level: state.level, count: state.count, kind: state.kind, words,
        }, { signal }));
        if (!result) return;
        state.quiz = result.data; resetAnswers();
    }
    function answer(id, index) {
        const question = state.quiz?.questions.find(q => q.id === id);
        if (state.submitted || !question || !Number.isInteger(index) || index < 0 || index >= question.options.length) return;
        state.answers[id] = index;
    }
    const allAnswered = () => Boolean(state.quiz?.questions.length
        && state.quiz.questions.every(q => Number.isInteger(state.answers[q.id])));
    function submit() { if (allAnswered()) state.submitted = true; }
    const score = () => state.quiz?.questions.filter(q => state.answers[q.id] === q.answer_index).length || 0;
    function resetAnswers() {
        state.answers = {}; state.submitted = false; state.cardIndex = 0; state.cardFlipped = false;
    }
    const card = () => state.quiz?.questions[state.cardIndex]?.vocabulary || null;
    function moveCard(delta) {
        const size = state.quiz?.questions.length || 0;
        if (!size) return;
        state.cardIndex = (state.cardIndex + delta + size) % size; state.cardFlipped = false;
    }
    function saveCard() { if (state.submitted && card()) addWord(card()); }
    function leave() {
        stop(); healthVersion++; healthController?.abort(); state.checking = false;
    }
    function dispose() { leave(); if (state.preview) urls.revokeObjectURL(state.preview); }
    return { state, checkHealth, stop, clearImage, selectFile, onFile, editText, ocr, translate,
        generate, answer, allAnswered, submit, score, resetAnswers, card, moveCard, saveCard, leave, dispose };
}
