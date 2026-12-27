export default `
<main class="fade-in space-y-6">
    <div class="glass rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm">
        <div class="flex items-center justify-between gap-4 mb-6">
            <div>
                <h2 class="text-2xl font-bold text-slate-900">Collections ôn tập</h2>
                <p class="text-sm text-slate-500">Danh sách từ theo từng cấp độ HSK.</p>
            </div>
            <button v-if="notebookTotal" type="button" @click="clearAllCollections"
                class="text-sm text-rose-600 hover:text-rose-800 font-medium underline">Xóa tất cả</button>
        </div>

        <div v-if="!notebookTotal" class="text-center py-16 text-slate-400">
            <div class="text-5xl mb-4 opacity-60">📚</div>
            <p>Chưa có từ nào trong collections.</p>
        </div>

        <div v-else class="space-y-6">
            <section v-for="level in HSK_LEVELS" :key="\`collection-\${level}\`"
                class="rounded-2xl border border-slate-200 bg-white p-4 md:p-5">
                <div class="flex items-center justify-between gap-3 mb-3">
                    <h3 class="font-bold text-slate-900">HSK {{ level }} <span
                            class="text-sm text-slate-500 font-medium">({{ collections[level].length }}
                            từ)</span></h3>
                    <div class="flex items-center gap-3">
                        <button v-if="collections[level].length" @click="startReview(level)"
                            class="text-sm text-blue-600 hover:text-blue-800 font-medium">Ôn tập</button>
                        <button v-if="collections[level].length" @click="clearCollection(level)"
                            class="text-xs text-rose-600 hover:text-rose-800 underline">Xóa cấp này</button>
                    </div>
                </div>
                <div v-if="!collections[level].length" class="text-sm text-slate-400 py-3">Chưa có từ trong
                    cấp này.</div>
                <ul v-else class="divide-y divide-slate-100">
                    <li v-for="(w, index) in collections[level]" :key="notebookKey(w, index)"
                        class="py-3 flex flex-col md:flex-row md:items-center gap-3">
                        <div class="flex-1 min-w-0">
                            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1"><span
                                    class="cn-font text-2xl font-bold text-slate-900">{{ w.word
                                    }}</span><span class="text-blue-700 font-medium">{{ w.pinyin
                                    }}</span><span class="text-xs text-slate-500">{{ w.partOfSpeech || '—'
                                    }}</span></div>
                            <p class="text-slate-600 text-sm">{{ w.meaning }}</p>
                        </div>
                        <div class="flex items-center gap-2 shrink-0">
                            <button type="button" @click="speak(w.word)"
                                class="p-3 rounded-xl text-slate-500 hover:bg-blue-50 hover:text-blue-700"><i
                                    class="fa-solid fa-volume-high"></i></button>
                            <button type="button" @click="removeFromCollection(level, index)"
                                class="p-3 rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"><i
                                    class="fa-solid fa-trash"></i></button>
                        </div>
                    </li>
                </ul>
            </section>
        </div>
    </div>
</main>
`;
