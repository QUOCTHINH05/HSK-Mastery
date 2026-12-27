export default `
<main class="dictionary-view fade-in space-y-5">
    <section class="dictionary-toolbar" aria-labelledby="dictionary-title">
        <div class="dictionary-heading">
            <div><h2 id="dictionary-title">Từ điển HSK</h2><p>Tra từ, nghe phát âm và lưu những điều cần nhớ.</p></div>
            <div class="dictionary-levels" role="group" aria-label="Cấp độ từ điển">
                <button v-for="lvl in HSK_LEVELS" :key="\`dict-level-\${lvl}\`" type="button"
                    @click="selectDictLevel(lvl)" :class="{ 'is-active': dictLevel === lvl }"
                    :aria-pressed="dictLevel === lvl">HSK {{ lvl }} <span>{{ getWordCount(lvl) }} từ</span></button>
            </div>
        </div>
        <form class="dictionary-search" role="search" @submit.prevent="jumpDictionaryResult()">
            <label for="dictionary-query">Tìm từ tiếng Trung hoặc tiếng Việt</label>
            <div class="dictionary-search-field">
                <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                <input id="dictionary-query" v-model="dictQuery" type="search" maxlength="120"
                    autocomplete="off" spellcheck="false" placeholder="Ví dụ: 学习, học tập, dien thoai…"
                    aria-describedby="dictionary-search-help" @keydown.esc="clearDictionarySearch()">
                <button v-if="dictQuery" type="button" class="dictionary-clear" @click="clearDictionarySearch()" aria-label="Xóa tìm kiếm"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
            </div>
            <p id="dictionary-search-help" class="dictionary-search-help">Tìm trên cả HSK 1–5, có hoặc không dấu. Tự mở cấp và tab của kết quả phù hợp nhất.</p>
        </form>
        <template v-if="dictQuery.trim()">
            <div class="dictionary-search-status">
                <p role="status" aria-live="polite">{{ dictSearchResults.length ? \`Tìm thấy \${dictSearchResults.length} từ phù hợp.\` : 'Không tìm thấy từ phù hợp. Thử từ khóa khác nhé.' }}<span v-if="dictActiveResult"> Đã chọn {{ dictActiveResult.word }} · HSK {{ dictActiveResult.level }} · Tab {{ dictActiveResult.page }}.</span></p>
                <button v-if="dictActiveResult" type="button" class="dictionary-text-button" @click="jumpDictionaryResult()">Đến từ trong bảng <i class="fa-solid fa-arrow-down" aria-hidden="true"></i></button>
            </div>
            <ul v-if="dictSearchResults.length" class="dictionary-results" aria-label="Kết quả tìm kiếm từ vựng">
                <li v-for="result in dictSearchPreview" :key="result.key">
                    <button type="button" class="dictionary-result" :class="{ 'is-active': dictActiveResult?.key === result.key }"
                        :aria-pressed="dictActiveResult?.key === result.key" @click="revealDictionaryResult(result, true)">
                        <span class="dictionary-result-copy"><strong>{{ result.word }} <small>{{ result.pinyin }}</small></strong><small>{{ result.meaning }}</small></span>
                        <span class="dictionary-result-location">HSK {{ result.level }} · Tab {{ result.page }}<br>Từ #{{ result.position }}</span>
                    </button>
                </li>
            </ul>
            <button v-if="dictSearchResults.length > dictSearchLimit" type="button" class="dictionary-text-button dictionary-more" @click="dictSearchLimit += 8">Xem thêm kết quả ({{ dictSearchPreview.length }}/{{ dictSearchResults.length }})</button>
        </template>
        <nav class="dictionary-pagination" aria-label="Chọn tab từ điển">
            <div class="dictionary-page-controls">
                <label for="dictionary-page">Tab</label>
                <button type="button" class="dictionary-page-arrow" @click="selectDictPage(dictPage - 1)" :disabled="dictPage <= 1" aria-label="Tab trước"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
                <select id="dictionary-page" :value="dictPage" @change="selectDictPage($event.target.value)">
                    <option v-for="page in dictTabPages" :key="page" :value="page">{{ page }}/{{ dictPageCount }} · Từ {{ (page - 1) * DICT_PAGE_SIZE + 1 }}–{{ Math.min(page * DICT_PAGE_SIZE, getWordCount(dictLevel)) }}</option>
                </select>
                <button type="button" class="dictionary-page-arrow" @click="selectDictPage(dictPage + 1)" :disabled="dictPage >= dictPageCount" aria-label="Tab tiếp theo"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
            </div>
            <div class="dictionary-page-meta"><span>{{ dictPageStart }}–{{ dictPageEnd }} / {{ getWordCount(dictLevel) }} từ</span><button type="button" class="dictionary-review" @click="startDictionaryReview()" :disabled="!dictVisibleWords.length"><i class="fa-solid fa-play" aria-hidden="true"></i>Ôn tab này</button></div>
        </nav>
    </section>

    <section class="glass rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
            <table class="dictionary-table w-full min-w-[960px]">
                <thead class="bg-slate-50 border-b border-slate-200">
                    <tr class="text-left text-sm text-slate-700">
                        <th class="px-3 py-3">#</th>
                        <th class="px-3 py-3">Hán tự</th>
                        <th class="px-3 py-3">Pinyin</th>
                        <th class="px-3 py-3">Từ loại</th>
                        <th class="px-3 py-3">Nghĩa từ</th>
                        <th class="px-3 py-3 text-center">Nghe</th>
                        <th class="px-3 py-3 text-center">Collections</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="(w, idx) in dictVisibleWords" :key="\`dict-\${w.level}-\${w.word}-\${idx}\`"
                        :id="\`dict-word-\${w.level}-\${(dictPage - 1) * DICT_PAGE_SIZE + idx + 1}\`"
                        :class="{ 'dict-match': isDictionaryMatch(w), 'dict-active': isDictionaryActive(w) }"
                        class="border-b border-slate-100 hover:bg-blue-50/40 text-sm">
                        <td class="px-3 py-3 text-slate-500">{{ (dictPage - 1) * DICT_PAGE_SIZE + idx + 1 }}</td>
                        <td class="px-3 py-3 cn-font text-xl font-bold text-slate-900">{{ w.word }}</td>
                        <td class="px-3 py-3 text-slate-700">{{ w.pinyin }}</td>
                        <td class="px-3 py-3 text-slate-600">{{ w.partOfSpeech || '—' }}</td>
                        <td class="px-3 py-3 text-slate-700">{{ w.meaning }}</td>
                        <td class="px-3 py-3 text-center"><button @click="speak(w.word)"
                                class="p-2 rounded-lg hover:bg-blue-100 text-blue-700"><i
                                    class="fa-solid fa-volume-high"></i></button></td>
                        <td class="px-3 py-3 text-center"><button @click="addToCollection(w)"
                                class="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold"><i
                                    class="fa-solid fa-bookmark mr-1"></i>Thêm</button></td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
</main>
`;
