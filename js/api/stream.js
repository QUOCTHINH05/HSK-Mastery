/** SSE over fetch POST. Never treat an interrupted connection as a completed answer. */
export async function readChatStream(response, onEvent, ErrorType) {
    const requestId = response.headers.get('X-Request-ID');
    const invalid = (message, code = 'INVALID_STREAM') => new ErrorType(message, { code, requestId });
    if (!response.headers.get('content-type')?.includes('text/event-stream') || !response.body) {
        throw invalid('Backend không trả luồng hội thoại hợp lệ.');
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let buffer = '';
    let total = 0;
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            total += value.byteLength;
            if (total > 4 * 1024 * 1024) throw invalid('Luồng phản hồi vượt giới hạn.');
            try { buffer += decoder.decode(value, { stream: true }); }
            catch { throw invalid('Luồng hội thoại không phải văn bản UTF-8 hợp lệ.'); }
            let separator;
            while ((separator = /\r?\n\r?\n/.exec(buffer))) {
                const frame = buffer.slice(0, separator.index);
                buffer = buffer.slice(separator.index + separator[0].length);
                let event = 'message';
                const lines = [];
                for (const line of frame.split(/\r?\n/)) {
                    if (line.startsWith('event:')) event = line.slice(6).trim();
                    if (line.startsWith('data:')) lines.push(line.slice(5).replace(/^ /, ''));
                }
                if (!lines.length) continue;
                let data;
                try { data = JSON.parse(lines.join('\n')); }
                catch { throw invalid('Dữ liệu hội thoại không hợp lệ.'); }
                if (!data || typeof data.request_id !== 'string') throw invalid('Thiếu mã yêu cầu hội thoại.');
                if (requestId && data.request_id !== requestId) throw invalid('Mã yêu cầu hội thoại không khớp.');
                if (event === 'error') {
                    throw new ErrorType(data.error?.message || 'Không hoàn tất được câu trả lời.', {
                        status: data.status || 500, code: data.error?.code || 'STREAM_ERROR',
                        requestId: data.request_id, retryable: data.error?.retryable || false,
                    });
                }
                if (event === 'delta' && typeof data.text !== 'string') throw invalid('Nội dung hội thoại không hợp lệ.');
                if (event === 'status' && !['queued', 'running'].includes(data.state)) throw invalid('Trạng thái hội thoại không hợp lệ.');
                if (event === 'done') {
                    if (typeof data.data?.text !== 'string' || !data.data.text.trim()) throw invalid('Thiếu câu trả lời cuối.');
                    onEvent?.({ ...data, event });
                    return data;
                }
                if (event === 'status' || event === 'delta') onEvent?.({ ...data, event });
            }
            if (buffer.length > 1024 * 1024) throw invalid('Khung hội thoại vượt giới hạn.');
        }
        throw invalid('Kết nối kết thúc khi câu trả lời chưa hoàn tất. Bạn có thể thử lại.', 'INCOMPLETE_STREAM');
    } finally {
        try { await reader.cancel(); } catch { /* already disconnected */ }
        reader.releaseLock();
    }
}
