// Keep browser media objects outside Vue's reactive state.
export function createReadingPlayer(reactive, browser = window) {
    const synth = browser.speechSynthesis;
    const state = reactive({
        source: '', status: 'idle', elapsed: 0, duration: 0, rate: 1, error: '',
        speechAvailable: Boolean(synth && browser.SpeechSynthesisUtterance),
    });
    let audio = null;
    let utterance = null;
    let segments = [];

    function stop() {
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
        if (utterance) {
            utterance = null;
            synth.cancel();
            if (synth.paused) synth.resume();
        }
        state.status = 'idle';
        state.elapsed = 0;
    }

    function dispose() {
        stop();
        const previous = audio;
        audio = null;
        if (previous) {
            previous.removeAttribute('src');
            previous.load();
        }
        Object.assign(state, { source: '', duration: 0, error: '' });
        segments = [];
    }

    function open(item, blocks) {
        dispose();
        segments = blocks;
        const element = new browser.Audio();
        audio = element;
        const listen = (name, handler) => element.addEventListener(name, () => {
            if (audio === element) handler();
        });
        const unavailable = () => {
            audio = null;
            element.pause();
            Object.assign(state, { status: 'idle', source: 'speech', elapsed: 0, duration: 0, error: '' });
        };
        listen('error', unavailable);
        listen('loadedmetadata', () => {
            element.playbackRate = state.rate;
            if (Number.isFinite(element.duration)) state.duration = element.duration;
        });
        listen('durationchange', () => {
            if (Number.isFinite(element.duration)) state.duration = element.duration;
        });
        listen('timeupdate', () => { state.elapsed = element.currentTime; });
        listen('playing', () => { if (!element.paused) state.status = 'playing'; });
        listen('waiting', () => { if (!element.paused) state.status = 'buffering'; });
        listen('pause', () => {
            if (!element.ended && element.paused && state.status !== 'idle') state.status = 'paused';
        });
        listen('ended', stop);
        if (!item.audio) { unavailable(); return; }
        state.source = 'mp3';
        element.preload = 'metadata';
        element.src = item.audio;
    }

    function speakSegment() {
        const current = new browser.SpeechSynthesisUtterance(segments[state.elapsed].cn);
        utterance = current;
        current.lang = 'zh-CN';
        const voice = synth.getVoices().find(v => /^(zh-CN|zh-Hans|cmn)/i.test(v.lang));
        if (voice) current.voice = voice;
        current.rate = 0.9;
        current.onend = () => {
            if (utterance !== current) return;
            utterance = null;
            if (++state.elapsed === segments.length) stop();
            else speakSegment();
        };
        current.onerror = () => {
            if (utterance !== current) return;
            stop();
            state.error = 'Thiết bị không đọc được tiếng Trung. Bạn vẫn có thể xem nội dung bên dưới.';
        };
        state.status = 'playing';
        synth.speak(current);
    }

    async function toggle() {
        state.error = '';
        if (state.status === 'playing' || state.status === 'buffering') {
            if (audio) audio.pause();
            else synth.pause();
            state.status = 'paused';
            return;
        }
        if (state.source === 'speech') {
            if (!state.speechAvailable) return;
            if (utterance) {
                synth.resume();
                state.status = 'playing';
            } else speakSegment();
            return;
        }
        const active = audio;
        if (!active) return;
        state.status = 'buffering';
        try {
            await active.play();
        } catch (error) {
            if (audio !== active || error.name === 'AbortError') return;
            state.status = 'paused';
            state.error = 'Không phát được bản thu. Hãy nhấn phát để thử lại.';
        }
    }

    function seek(time) {
        if (!audio || !state.duration) return;
        audio.currentTime = Math.max(0, Math.min(state.duration, time));
        state.elapsed = audio.currentTime;
    }

    function setRate(rate) {
        state.rate = rate;
        if (audio) audio.playbackRate = rate;
    }

    return { state, open, toggle, stop, seek, setRate, dispose };
}
