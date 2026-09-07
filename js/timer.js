export function formatTime(seconds) {
    const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
    const remainder = String(seconds % 60).padStart(2, '0');
    return `${minutes}:${remainder}`;
}

export function createTimer(timerSeconds, timerRunning) {
    let timerInterval = null;

    const stop = () => {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
        timerRunning.value = false;
    };

    const start = () => {
        stop();
        timerSeconds.value = 0;
        timerRunning.value = true;
        timerInterval = setInterval(() => timerSeconds.value += 1, 1000);
    };

    return { start, stop };
}
