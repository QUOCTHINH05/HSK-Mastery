export function createReaderController({ readerText, readerSpeaking, selectedVoiceId, speakChinese, stopSpeaking, showToast }) {
    const speakReader = () => {
        const text = readerText.value.trim();
        if (!text) {
            showToast('Nhập đoạn văn tiếng Trung cần đọc.');
            return;
        }
        readerSpeaking.value = true;
        speakChinese(text, selectedVoiceId.value, {
            onEnd: () => {
                readerSpeaking.value = false;
            },
        });
    };

    const stopReader = () => {
        stopSpeaking();
        readerSpeaking.value = false;
    };

    return { speakReader, stopReader };
}
