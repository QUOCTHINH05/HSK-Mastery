import { readChatStream } from './stream.js?v=20261130-2';

/** API client: JSON and SSE, no dependency on Vue and no automatic inference retries. */
export class BackendError extends Error {
    constructor(message, { status = 0, code = 'NETWORK_ERROR', requestId = null, retryable = false } = {}) {
        super(message);
        this.name = 'BackendError';
        Object.assign(this, { status, code, requestId, retryable });
    }
}

export function createApiClient({ baseUrl = 'http://127.0.0.1:8000', apiKey = '', timeoutMs = 220000 } = {}) {
    const base = baseUrl.replace(/\/$/, '');

    async function request(path, { method = 'GET', body, signal, onEvent } = {}) {
        const controller = new AbortController();
        let timedOut = false;
        const abort = () => controller.abort(signal?.reason);
        if (signal?.aborted) abort();
        else signal?.addEventListener('abort', abort, { once: true });
        const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
        const headers = {};
        if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
        const multipart = body instanceof FormData;
        if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json';
        try {
            const response = await fetch(`${base}${path}`, {
                method, headers, signal: controller.signal, credentials: 'omit',
                body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
            });
            if (response.ok && onEvent) return await readChatStream(response, onEvent, BackendError);
            let payload;
            try { payload = await response.json(); }
            catch (error) {
                if (controller.signal.aborted) throw error;
                throw new BackendError('Backend trả dữ liệu không hợp lệ.', {
                    status: response.status, code: 'INVALID_RESPONSE',
                    requestId: response.headers.get('X-Request-ID'),
                });
            }
            if (!payload || typeof payload !== 'object' || typeof payload.request_id !== 'string') {
                throw new BackendError('Backend trả dữ liệu không đúng cấu trúc.', {
                    status: response.status, code: 'INVALID_RESPONSE',
                    requestId: response.headers.get('X-Request-ID'),
                });
            }
            if (!response.ok) {
                // AI health uses a degraded health object even with HTTP 503.
                const error = new BackendError(payload.error?.message || 'AI service chưa sẵn sàng.', {
                    status: response.status, code: payload.error?.code || 'AI_NOT_READY',
                    requestId: payload.request_id, retryable: payload.error?.retryable || false,
                });
                error.health = payload.data;
                throw error;
            }
            return payload;
        } catch (error) {
            if (error instanceof BackendError) throw error;
            if (controller.signal.aborted) {
                throw new BackendError(timedOut ? 'Hết thời gian chờ backend.' : 'Đã hủy yêu cầu.', {
                    code: timedOut ? 'CLIENT_TIMEOUT' : 'CANCELLED', retryable: false,
                });
            }
            throw new BackendError('Không kết nối được backend. Kiểm tra server và CORS.', { retryable: true });
        } finally {
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
        }
    }

    return {
        health: (options) => request('/api/health', options),
        aiHealth: (options) => request('/api/ai/health', options),
        status: (options) => request('/api/ai/status', options),
        chat: (body, { signal } = {}) => request('/api/ai/chat', { method: 'POST', body, signal }),
        chatStream: (body, { signal, onEvent = () => {} } = {}) => request('/api/ai/chat/stream', {
            method: 'POST', body, signal, onEvent,
        }),
        translate: (text, { signal } = {}) => request('/api/ai/translate', {
            method: 'POST', body: { text, source_language: 'zh', target_language: 'vi' }, signal,
        }),
        generateQuiz: (body, { signal } = {}) => request('/api/ai/generate-quiz', {
            method: 'POST', body, signal,
        }),
        ocr: (file, { signal } = {}) => {
            const body = new FormData();
            body.append('file', file);
            return request('/api/ai/ocr', { method: 'POST', body, signal });
        },
    };
}
