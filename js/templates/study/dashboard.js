export default `
<main class="study-dashboard fade-in" :class="{ 'study-narrow': page === 'setup' }">
    <button v-if="page !== 'levels'" class="study-back" type="button" @click="back">
        <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
        {{ mode ? 'Chọn kiểu học' : 'Tất cả cấp độ' }}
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
                    <span class="tile-link">Thiết lập bài <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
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
</main>
`;
