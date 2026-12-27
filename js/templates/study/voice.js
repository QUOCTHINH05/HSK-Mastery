export default `
<main class="fade-in space-y-5">
    <section class="glass rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm">
        <div class="flex items-center gap-3 mb-2">
            <span class="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
                <i class="fa-solid fa-microphone"></i>
            </span>
            <div>
                <h2 class="text-2xl font-bold text-slate-900">Giọng đọc tiếng Trung</h2>
                <p class="text-sm text-slate-500 mt-1">Chọn giọng dùng khi nghe từ vựng và đọc văn bản.</p>
            </div>
        </div>
        <div class="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <p class="text-sm text-slate-600" role="status" aria-live="polite">{{ voicePreview.status === 'playing' ? 'Đang nghe: ' + previewVoiceLabel : voicePreview.status === 'paused' ? 'Đã tạm dừng: ' + previewVoiceLabel : voicePreview.status === 'loading' ? 'Đang tải giọng đọc: ' + previewVoiceLabel : 'Chọn biểu tượng tai nghe để nghe thử một giọng.' }}</p>
                <div class="flex flex-wrap gap-2">
                    <button type="button" @click="toggleVoicePreview" :disabled="!['playing', 'paused'].includes(voicePreview.status)"
                        class="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500">
                        <i :class="voicePreview.status === 'paused' ? 'fa-solid fa-play' : 'fa-solid fa-pause'" aria-hidden="true"></i>{{ voicePreview.status === 'paused' ? 'Tiếp tục' : 'Tạm dừng' }}</button>
                    <button type="button" @click="stopVoiceSample()" :disabled="voicePreview.status === 'idle'"
                        class="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"><i class="fa-solid fa-stop" aria-hidden="true"></i>Dừng</button>
                </div>
            </div>
            <p v-if="voicePreview.error" class="mt-2 text-sm text-rose-600" role="alert">{{ voicePreview.error }}</p>
        </div>
        <div class="space-y-3 mt-6">
            <label v-for="v in voiceOptions" :key="v.id"
                class="flex items-center gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all voice-option"
                :class="selectedVoiceId === v.id ? 'border-blue-500 bg-blue-50/80' : 'border-slate-100 bg-white hover:border-slate-200'">
                <input type="radio" class="sr-only" :value="v.id" v-model="selectedVoiceId">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
                    :class="selectedVoiceId === v.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'"><i
                        class="fa-solid fa-microphone"></i></span>
                <span class="flex-1"><span class="block font-semibold text-slate-900">{{ v.label
                        }}</span><span class="text-xs text-slate-500">{{ v.file }}</span></span>
                <button type="button" @click.stop.prevent="previewVoice(v.file)"
                    class="shrink-0 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                    :aria-label="\`Nghe thử \${v.label}\`" :title="\`Nghe thử \${v.label}\`"><i
                        class="fa-solid fa-headphones"></i></button>
            </label>
        </div>
    </section>
</main>
`;
