export default `
<main class="fade-in space-y-5">
    <section class="glass rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm">
        <div class="flex items-center gap-3 mb-2">
            <span
                class="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <i class="fa-solid fa-trophy"></i>
            </span>
            <div>
                <h2 class="text-2xl font-bold text-slate-900">Kỷ lục cá nhân</h2>
                <p class="text-sm text-slate-500 mt-1">Kỷ lục tốt nhất theo chế độ, số từ và cấp HSK.</p>
            </div>
        </div>
        <div class="mt-5 grid sm:grid-cols-2 gap-3">
            <label class="text-sm text-slate-600">Chiều luyện tập<select v-model="quizMode" class="block w-full mt-2 rounded-xl border border-slate-200 bg-white p-3"><option v-for="mode in quizModes" :key="mode.id" :value="mode.id">{{ mode.label }}</option></select></label>
            <label class="text-sm text-slate-600">Kiểu bài<select v-model="exerciseType" class="block w-full mt-2 rounded-xl border border-slate-200 bg-white p-3"><option value="quiz">Trắc nghiệm</option><option value="challenge">Thử thách</option></select></label>
        </div>
        <div class="mt-6 overflow-x-auto">
            <table class="w-full text-sm">
                <thead>
                    <tr class="text-left text-slate-600 text-xs">
                        <th class="px-3 py-2">Số từ</th>
                        <th class="px-3 py-2">HSK 1</th>
                        <th class="px-3 py-2">HSK 2</th>
                        <th class="px-3 py-2">HSK 3</th>
                        <th class="px-3 py-2">HSK 4</th>
                        <th class="px-3 py-2">HSK 5</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="n in wordCountOptions" :key="\`rec-\${n}\`" class="border-t border-slate-100">
                        <td class="px-3 py-2 font-medium">{{ n }}</td>
                        <td class="px-3 py-2">{{ recordLabel(getBestRecord(selectedRecordMode, n, 1), n) }}</td>
                        <td class="px-3 py-2">{{ recordLabel(getBestRecord(selectedRecordMode, n, 2), n) }}</td>
                        <td class="px-3 py-2">{{ recordLabel(getBestRecord(selectedRecordMode, n, 3), n) }}</td>
                        <td class="px-3 py-2">{{ recordLabel(getBestRecord(selectedRecordMode, n, 4), n) }}</td>
                        <td class="px-3 py-2">{{ recordLabel(getBestRecord(selectedRecordMode, n, 5), n) }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
</main>
`;
