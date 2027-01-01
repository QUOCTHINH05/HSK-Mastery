import topicLesson from './topic-lesson.js';

export default `
<main class="study-dashboard fade-in" :class="{ 'study-narrow': lesson.topic || page === 'setup' }">
    <button v-if="page !== 'levels'" class="study-back" type="button" @click="back">
        <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
        {{ lesson.topic ? 'Danh sách chủ đề' : mode ? 'Chọn kiểu học' : 'Tất cả cấp độ' }}
    </button>

    <template v-if="page === 'levels'">
        <h2 class="study-title" ref="heading" tabindex="-1">Chọn cấp độ HSK</h2>
        <div class="study-levels">
            <button v-for="item in catalog" :key="item.level" class="study-tile" type="button"
                @click="chooseLevel(item.level)" :disabled="!item.total">
                <img :src="'assets/illustrations/' + item.image + '.svg'" alt="">
                <span class="tile-copy">
                    <span class="tile-title">HSK {{ item.level }}<i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
                    <span class="tile-meta">{{ item.total.toLocaleString('vi-VN') }} từ vựng</span>
                    <span class="study-meter"><span :style="{ width: completed(item) / item.topics.length * 100 + '%' }"></span></span>
                    <span class="tile-meta">{{ completed(item) }}/{{ item.topics.length }} chủ đề<span class="tile-progress-label"> hoàn thành</span></span>
                </span>
            </button>
        </div>
    </template>

    <template v-else-if="page === 'modes'">
        <h2 class="study-title" ref="heading" tabindex="-1">Chọn kiểu học <small>HSK {{ level }}</small></h2>
        <div class="study-modes">
            <button v-for="item in modes" :key="item.id" type="button" class="study-tile" @click="mode = item">
                <img :src="'assets/illustrations/study-' + item.id + '.svg'" alt="">
                <span class="tile-copy">
                    <strong class="tile-title">{{ item.title }}</strong>
                    <span class="tile-meta">{{ item.description }}</span>
                    <span class="tile-link" v-if="item.id === 'topics'">
                        {{ current.total.toLocaleString('vi-VN') }} từ vựng · {{ current.topics.length }} chủ đề
                        <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                    </span>
                    <span class="tile-link" v-else>Thiết lập bài <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
                </span>
            </button>
        </div>
    </template>

    <form v-else-if="page === 'setup'" class="study-panel" @submit.prevent="start">
        <h2 class="study-title" ref="heading" tabindex="-1">{{ mode.title }} <small>HSK {{ level }}</small></h2>
        <fieldset>
            <legend>Chiều luyện tập</legend>
            <div class="study-picks">
                <label v-for="m in quizModes" :key="m.id">
                    <input type="radio" name="direction" :value="m.id" v-model="direction"><span>{{ m.label }}</span>
                </label>
            </div>
        </fieldset>
        <fieldset>
            <legend>Số từ</legend>
            <div class="study-picks">
                <label v-for="n in wordCountOptions" :key="n">
                    <input type="radio" name="count" :value="n" v-model="count"><span>{{ n }} từ</span>
                </label>
            </div>
        </fieldset>
        <div class="study-actions">
            <p class="study-note" id="study-hint">{{ mode.id === 'quiz' ? 'Chọn đáp án đúng cho mỗi từ.' :
                direction === 'cn-vi' ? 'Nhập nghĩa tiếng Việt có dấu.' : 'Nhập chữ Hán theo nghĩa tiếng Việt.' }}</p>
            <button class="study-start-button" type="submit" aria-describedby="study-hint"
                :disabled="current.total < (mode.id === 'quiz' ? 4 : 1)">Bắt đầu học <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
        </div>
    </form>

    <template v-else-if="page === 'topics'">
        <h2 class="study-title" ref="heading" tabindex="-1">Học theo chủ đề <small>HSK {{ level }}</small></h2>
        <p class="study-note">{{ completed(current) }}/{{ current.topics.length }} chủ đề đã hoàn thành · Trả lời đúng trên 80% để hoàn thành từng chủ đề.</p>
        <div class="topic-filters">
            <label><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                <input v-model="query" type="search" aria-label="Tìm chủ đề hoặc chữ Hán" placeholder="Tìm chủ đề hoặc chữ Hán">
            </label>
            <select v-model="filter" aria-label="Lọc theo trạng thái">
                <option value="">Tất cả trạng thái</option>
                <option v-for="(label, id) in statusLabels" :key="id" :value="id">{{ label }}</option>
            </select>
        </div>
        <div v-if="visible.length" class="topic-grid">
            <button v-for="t in visible" :key="t.key" class="study-tile topic-tile" type="button"
                :id="'topic-' + t.key" @click="session.open(t)">
                <span class="topic-meta">Chủ đề {{ t.number }}
                    <span class="topic-status" :class="progress[t.key] || 'new'">{{ statusLabels[progress[t.key] || 'new'] }}</span>
                </span>
                <strong>{{ t.title }}</strong>
                <span class="topic-meta">{{ t.words.length }} từ vựng <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
            </button>
        </div>
        <p v-else class="study-note" role="status">Không có chủ đề phù hợp.
            <button type="button" class="study-link" @click="query = filter = ''">Xóa bộ lọc</button>
        </p>
    </template>

    <template v-else>${topicLesson}</template>
</main>
`;
