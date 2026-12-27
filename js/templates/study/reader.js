export default `
<main class="fade-in">
    <div class="glass rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm space-y-6">
        <div>
            <h2 class="text-2xl font-bold text-slate-900">Đọc văn bản tiếng Trung</h2>
            <p class="text-sm text-slate-500 mt-2">Dán hoặc nhập đoạn chữ Hán để nghe bằng giọng của thiết bị.</p>
            <label class="inline-flex items-center gap-3 mt-4 text-sm font-semibold">Giọng đọc
                <select v-model="selectedVoiceId" class="rounded-xl border border-slate-200 px-3 py-2 bg-white text-slate-800">
                    <option v-for="voice in voiceOptions" :key="voice.id" :value="voice.id">{{ voice.label }}</option>
                </select>
            </label>
        </div>
        <textarea v-model="readerText" rows="10"
            class="cn-font w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-lg leading-relaxed text-slate-900 shadow-inner focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
            placeholder="在此输入中文……"></textarea>
        <div class="flex flex-wrap items-center gap-3">
            <button type="button" @click="speakReader" :disabled="readerSpeaking"
                class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 text-white font-bold shadow-lg hover:bg-blue-700 disabled:opacity-50"><i
                    class="fa-solid fa-volume-high"></i>{{ readerSpeaking ? 'Đang đọc…' : 'Đọc' }}</button>
            <button type="button" @click="stopReader" :disabled="!readerSpeaking"
                class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl border-2 border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"><i
                    class="fa-solid fa-stop"></i>Dừng</button>
        </div>
    </div>
</main>
`;
