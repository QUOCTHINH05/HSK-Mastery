export function showToast(message, elementId = 'toast') {
    const toast = document.getElementById(elementId);
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2600);
}
