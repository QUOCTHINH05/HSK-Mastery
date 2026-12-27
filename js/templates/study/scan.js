export default `
<div class="learning-grid">
    <section class="learning-panel" aria-labelledby="scan-upload-title">
        <h3 id="scan-upload-title">1. Chọn hoặc chụp ảnh</h3>
        <p class="learning-help">JPEG/PNG, tối đa {{ Math.floor(learn.maxUploadBytes / 1024 / 1024) }} MB. Chụp thẳng, đủ sáng và chia trang dài thành đoạn ngắn.</p>
        <label class="learning-upload">Tải ảnh từ thiết bị<input type="file" accept="image/jpeg,image/png" @change="learning.onFile($event)" :disabled="!!learn.pending"></label>
        <label class="learning-upload">Chụp ảnh bằng camera<input type="file" accept="image/jpeg,image/png" capture="environment" @change="learning.onFile($event)" :disabled="!!learn.pending"></label>
        <p class="learning-help">Camera phụ thuộc thiết bị; máy tính có thể mở bộ chọn file. Với HEIC, hãy xuất JPEG/PNG trước.</p>
        <img v-if="learn.preview" :src="learn.preview" class="learning-preview" alt="Ảnh đã chọn để nhận dạng chữ">
        <p v-if="learn.file" class="learning-help">{{ learn.file.name }} · {{ Math.ceil(learn.file.size / 1024) }} KB</p>
        <p v-if="learn.imageInfo" class="learning-help">Ảnh xử lý: {{ learn.imageInfo.processed_width }} × {{ learn.imageInfo.processed_height }} px{{ learn.imageInfo.resized ? ' (đã thu nhỏ)' : '' }}.</p>
        <div class="learning-actions"><button type="button" class="learning-button primary" @click="learning.ocr()" :disabled="!learn.file || !!learn.pending">Nhận dạng chữ (OCR)</button>
            <button type="button" class="learning-button" @click="learning.clearImage()" :disabled="!learn.file || !!learn.pending">Xóa ảnh</button></div>
        <p class="learning-help">Ảnh chỉ gửi đến backend khi bấm OCR và không lưu vào lịch sử. Không nhận diện được chữ vẫn có thể nhập văn bản bên cạnh.</p>
    </section>
    <section class="learning-panel" aria-labelledby="scan-review-title">
        <h3 id="scan-review-title">2. Kiểm tra và sửa văn bản</h3>
        <label for="scan-text">Văn bản tiếng Trung</label>
        <textarea id="scan-text" :value="learn.text" @input="learning.editText($event.target.value)" :disabled="!!learn.pending" placeholder="Kết quả OCR hiện ở đây. Bạn cũng có thể nhập hoặc dán văn bản." :aria-invalid="countCharacters(learn.text.trim()) > learn.maxChars" aria-describedby="scan-limit"></textarea>
        <p id="scan-limit" class="learning-help">{{ countCharacters(learn.text.trim()) }}/{{ learn.maxChars }} ký tự cho mỗi lần dịch. Kiểm tra các ký tự [???] và chỗ thiếu trước khi tiếp tục.</p>
        <div class="learning-actions"><button type="button" class="learning-button primary" @click="learning.translate()" :disabled="!!learn.pending || !learn.text.trim() || countCharacters(learn.text.trim()) > learn.maxChars">Xác nhận & dịch sang Việt</button></div>
        <div class="learning-actions"><button type="button" class="learning-button" @click="scanToReader()" :disabled="!!learn.pending || !learn.text.trim()">Nghe văn bản</button>
            <button type="button" class="learning-button" @click="scanToTutor()" :disabled="!!learn.pending || !learn.text.trim() || countCharacters(learn.text) + 60 > chat.maxChars">Hỏi Tutor về đoạn này</button></div>
    </section>
</div>
<section class="learning-panel" aria-labelledby="scan-translation-title"><h3 id="scan-translation-title">3. Bản dịch tiếng Việt</h3>
    <p class="learning-result" aria-live="polite">{{ learn.translation || 'Bản dịch xuất hiện sau khi bạn kiểm tra văn bản và bấm dịch. Sửa văn bản sẽ xóa bản dịch cũ.' }}</p>
    <p class="learning-help">OCR và bản dịch có thể sai; hãy đối chiếu tên riêng, số và nội dung quan trọng với ảnh.</p>
</section>
`;
