const STORAGE_KEY = 'hsk_mastery_tutor_v1';
const MODES = new Set(['tutor', 'conversation', 'hint']);
export const countCharacters = (text) => Array.from(text).length;
const count = countCharacters;
const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export function buildHistory(messages, message, budget = 1600) {
    let remaining = budget - count(message);
    const history = [];
    for (let i = messages.length - 2; i >= 0 && history.length < 8; i -= 2) {
        const user = messages[i];
        const assistant = messages[i + 1];
        if (user?.role !== 'user' || assistant?.role !== 'assistant' || assistant.status !== 'complete'
            || !user.text.trim() || !assistant.text.trim()) continue;
        const size = count(user.text) + count(assistant.text);
        if (size > remaining || count(user.text) > 4000 || count(assistant.text) > 4000) break;
        history.unshift({ role: 'user', content: user.text }, { role: 'assistant', content: assistant.text });
        remaining -= size;
    }
    return history;
}

function cleanSessions(sessions) {
    if (!Array.isArray(sessions)) return [];
    return sessions.slice(0, 10).filter(s => s && typeof s.id === 'string').map(s => ({
        id: s.id.slice(0, 100), title: String(s.title || 'Hội thoại mới').slice(0, 60),
        level: Number.isInteger(s.level) && s.level >= 1 && s.level <= 5 ? s.level : 1,
        mode: MODES.has(s.mode) ? s.mode : 'tutor',
        messages: (Array.isArray(s.messages) ? s.messages : []).filter(m => m && ['user', 'assistant'].includes(m.role) && typeof m.text === 'string').slice(-40).map(m => ({
            id: typeof m.id === 'string' ? m.id.slice(0, 100) : id(),
            role: m.role === 'user' ? 'user' : 'assistant', text: String(m.text || '').slice(0, 12000),
            status: m.status === 'complete' ? 'complete' : 'interrupted',
            requestId: typeof m.requestId === 'string' ? m.requestId.slice(0, 100) : null,
            truncated: Boolean(m.truncated),
        })),
    }));
}

export function createTutorController({ reactive = x => x, apiFactory, storage,
    baseUrl = 'http://127.0.0.1:8000', confirmDelete = () => true } = {}) {
    let saved = null;
    let storageWarning = '';
    try {
        const raw = storage?.getItem(STORAGE_KEY);
        if (raw && raw.length <= 1500000) saved = JSON.parse(raw);
    } catch { storageWarning = 'Không đọc được lịch sử đã lưu. Bạn vẫn có thể bắt đầu hội thoại mới.'; }
    const state = reactive({
        sessions: saved?.version === 1 && saved.remember === true ? cleanSessions(saved.sessions) : [],
        selectedId: saved?.selectedId || '', remember: saved?.remember === true,
        draft: '', pending: false, phase: 'idle', error: '', errorCode: '', requestId: null,
        health: 'unknown', healthLabel: 'Chưa kiểm tra kết nối', healthChecking: false,
        baseUrl, apiKey: '', connectionUrl: baseUrl, connectionKey: '',
        maxChars: 1600, contextNotice: '', storageWarning,
        scrollVersion: 0, follow: true, copiedId: '',
    });
    let api = apiFactory({ baseUrl });
    let controller = null;
    let healthController = null;
    let healthVersion = 0;
    const session = () => state.sessions.find(s => s.id === state.selectedId);

    function save() {
        try {
            if (!state.remember) { storage?.removeItem(STORAGE_KEY); return; }
            storage?.setItem(STORAGE_KEY, JSON.stringify({ version: 1, remember: true,
                selectedId: state.selectedId, sessions: cleanSessions(state.sessions) }));
            state.storageWarning = '';
        } catch { state.storageWarning = 'Thiết bị không cho lưu thêm lịch sử. Hội thoại vẫn còn trong phiên này.'; }
    }
    function newSession() {
        if (state.pending) return;
        const entry = { id: id(), title: 'Hội thoại mới', level: session()?.level || 1,
            mode: 'tutor', messages: [] };
        state.sessions.unshift(entry);
        state.sessions = state.sessions.slice(0, 10);
        state.selectedId = entry.id;
        state.draft = ''; state.error = ''; state.contextNotice = ''; state.follow = true;
        state.scrollVersion++;
        save();
    }
    if (!session()) newSession();
    function selectSession(sessionId) {
        if (state.pending || !state.sessions.some(s => s.id === sessionId)) return;
        state.selectedId = sessionId; state.draft = ''; state.error = ''; state.contextNotice = '';
        state.follow = true; state.scrollVersion++; save();
    }
    function deleteSession(sessionId) {
        if (state.pending || !confirmDelete('Xóa hội thoại này khỏi thiết bị?')) return;
        state.sessions = state.sessions.filter(s => s.id !== sessionId);
        if (!session()) {
            state.selectedId = state.sessions[0]?.id || '';
            if (!session()) newSession();
        }
        state.error = ''; state.contextNotice = ''; state.draft = ''; save();
    }
    function setRemember(value) { state.remember = Boolean(value); save(); }

    async function checkHealth() {
        const version = ++healthVersion;
        healthController?.abort();
        healthController = new AbortController();
        state.healthChecking = true;
        try {
            let data;
            try { data = (await api.aiHealth({ signal: healthController.signal })).data; }
            catch (error) { if (error.health) data = error.health; else throw error; }
            if (version !== healthVersion) return;
            if (data.text_ready && data.queue_accepting !== false && !data.recovery_required) {
                state.health = 'ready'; state.healthLabel = 'Tutor sẵn sàng';
            } else {
                state.health = 'offline';
                state.healthLabel = data.recovery_required ? 'AI cần được khởi động lại' : 'Model hội thoại chưa sẵn sàng';
            }
            if (Number.isInteger(data.limits?.max_text_chars)) state.maxChars = Math.min(4000, data.limits.max_text_chars);
        } catch (error) {
            if (version !== healthVersion) return;
            state.health = 'offline';
            state.healthLabel = error.code === 'UNAUTHORIZED' ? 'Cần API key để kết nối' : 'Chưa kết nối được Tutor';
        } finally { if (version === healthVersion) state.healthChecking = false; }
    }
    async function applyConnection() {
        if (state.pending) return;
        try {
            const url = new URL(state.connectionUrl.trim());
            if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password
                || url.search || url.hash || !['', '/'].includes(url.pathname)) throw new Error();
            state.baseUrl = url.origin; state.connectionUrl = url.origin;
            state.apiKey = state.connectionKey.trim();
            api = apiFactory({ baseUrl: state.baseUrl, apiKey: state.apiKey });
            state.error = '';
            await checkHealth();
        } catch { state.error = 'Nhập địa chỉ backend dạng http://127.0.0.1:8000, không kèm đường dẫn.'; }
    }
    async function send({ retryLast = false } = {}) {
        const current = session();
        const last = current.messages.at(-1);
        const user = current.messages.at(-2);
        if (retryLast && (last?.role !== 'assistant' || user?.role !== 'user' || last.status === 'complete')) return;
        const text = (retryLast ? user.text : state.draft).trim();
        if (state.pending || !text) return;
        if (count(text) > state.maxChars) { state.error = `Hãy chia câu hỏi thành đoạn tối đa ${state.maxChars} ký tự.`; return; }
        // Validate before removing a failed turn. Preserve a separately typed draft on retry.
        const draft = retryLast ? state.draft : '';
        if (retryLast) current.messages.splice(-2);
        const history = buildHistory(current.messages, text, state.maxChars);
        state.contextNotice = current.messages.length > history.length
            ? 'Tutor đang dùng phần hội thoại gần đây vừa giới hạn. Nhắc lại thông tin quan trọng nếu cần.' : '';
        current.messages.push({ id: id(), role: 'user', text, status: 'complete' });
        const answerId = id();
        current.messages.push({ id: answerId, role: 'assistant', text: '', status: 'streaming', requestId: null });
        current.messages = current.messages.slice(-40);
        if (current.title === 'Hội thoại mới') current.title = text.slice(0, 45);
        const answer = () => current.messages.find(m => m.id === answerId);
        state.draft = draft; state.error = ''; state.errorCode = ''; state.requestId = null;
        state.pending = true; state.phase = 'queued'; state.follow = true; state.scrollVersion++;
        controller = new AbortController();
        save();
        try {
            await api.chatStream({ message: text, hsk_level: current.level, mode: current.mode, history }, {
                signal: controller.signal,
                onEvent(event) {
                    state.requestId = event.request_id;
                    answer().requestId = event.request_id;
                    if (event.event === 'status') state.phase = event.state;
                    if (event.event === 'delta') { state.phase = 'running'; answer().text += event.text; }
                    if (event.event === 'done') {
                        answer().text = event.data.text; answer().status = 'complete';
                        answer().truncated = Boolean(event.meta?.truncated);
                    }
                    state.scrollVersion++;
                },
            });
            if (answer().status !== 'complete') throw new Error('incomplete');
            state.health = 'ready'; state.healthLabel = 'Tutor sẵn sàng';
        } catch (error) {
            answer().status = 'interrupted';
            state.errorCode = error.code || 'INCOMPLETE_STREAM';
            state.requestId = error.requestId || state.requestId;
            state.error = error.code === 'CANCELLED' ? '' : error.message || 'Câu trả lời bị gián đoạn. Hãy thử lại.';
            if (error.status === 404) {
                state.error = 'Backend đang chạy chưa có chức năng chat mới. Hãy khởi động lại backend rồi thử lại.';
                state.health = 'offline'; state.healthLabel = 'Cần khởi động lại backend';
            } else if (['AI_RECOVERY_REQUIRED', 'INFERENCE_TIMEOUT', 'PROVIDER_TIMEOUT', 'PROVIDER_CONNECTION_LOST'].includes(error.code)) {
                state.health = 'offline'; state.healthLabel = 'AI cần được khởi động lại';
            } else if (['INCOMPLETE_STREAM', 'CLIENT_TIMEOUT'].includes(error.code)) {
                state.health = 'unknown'; state.healthLabel = 'Kiểm tra lại kết nối Tutor';
            } else if (['NETWORK_ERROR', 'OLLAMA_UNAVAILABLE', 'MODEL_NOT_READY', 'MODEL_NOT_FOUND', 'UNAUTHORIZED'].includes(error.code)) {
                state.health = 'offline'; state.healthLabel = 'Chưa kết nối được Tutor';
            }
        } finally {
            state.pending = false; state.phase = 'idle'; controller = null;
            state.scrollVersion++; save();
        }
    }
    function stop() { controller?.abort(); }
    async function retry() { await send({ retryLast: true }); }
    function handleEnter(event) {
        if (event.shiftKey || event.isComposing || event.keyCode === 229) return;
        event.preventDefault(); void send();
    }
    function useStarter(text, mode = 'tutor') {
        if (state.pending) return;
        session().mode = mode; state.draft = text;
    }
    function dispose() { stop(); healthVersion++; healthController?.abort(); }
    return { state, session, newSession, selectSession, deleteSession, setRemember, save,
        checkHealth, applyConnection, send, stop, retry, handleEnter, useStarter, dispose };
}
