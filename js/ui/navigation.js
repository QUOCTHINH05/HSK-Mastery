export function createNavigationController(currentView, readerSpeaking, stopSpeaking) {
    const showView = (view) => {
        if (currentView.value === 'reader' && view !== 'reader') {
            stopSpeaking();
            readerSpeaking.value = false;
        }
        currentView.value = view;
    };

    return { showView };
}
