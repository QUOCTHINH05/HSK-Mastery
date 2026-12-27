export default `
<main class="readings" aria-label="Thư viện bài đọc">
    <div v-if="loading || error || !groups.length" class="rd-message" role="status">
        <p>{{ loading ? 'Đang tải bài đọc…' : error || 'Chưa có bài đọc.' }}</p>
        <button v-if="error" type="button" class="rd-link" @click="load">Thử lại</button>
    </div>

    <template v-else-if="!group">
        <h2 ref="heading" tabindex="-1" class="rd-title">Chọn loại bài đọc</h2>
        <div class="rd-types">
            <button v-for="category in groups" :key="category.type" type="button" class="rd-type"
                :class="{ 'rd-passage': category.type === 'passage' }" @click="chooseGroup(category)">
                <img :src="category.type === 'passage' ? 'assets/illustrations/passage.svg' : 'assets/illustrations/lesson.svg'" alt="">
                <span class="rd-type-info">
                    <span class="rd-meta"><span class="rd-level">{{ category.levels }}</span>
                        <span>{{ category.items.length }} bài</span></span>
                    <strong>{{ category.title }}</strong>
                    <span class="rd-desc">{{ category.description }}</span>
                    <span class="rd-link">Xem bài đọc <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
                </span>
            </button>
        </div>
    </template>

    <template v-else>
        <button class="rd-back" type="button" @click="back"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
            {{ reading ? group.title : 'Tất cả bài đọc' }}</button>
        <template v-if="!reading">
            <h2 ref="heading" tabindex="-1" class="rd-title">{{ group.title }} <small>{{ group.items.length }} bài</small></h2>
            <div class="rd-list" :class="{ 'rd-passage': group.type === 'passage' }">
                <button v-for="item in group.items" :key="item.id" :id="'reading-' + item.id" type="button"
                    class="rd-card" @click="chooseReading(item, $event.currentTarget)">
                    <span class="rd-meta">
                        <span class="rd-level">HSK {{ item.level }}</span>{{ item.name }}
                        <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                    </span>
                    <strong>{{ item.title }}</strong>
                </button>
            </div>
        </template>

        <article v-else class="rd-detail">
            <div class="rd-meta"><span class="rd-level">HSK {{ reading.level }}</span>{{ reading.name }}</div>
            <h2 ref="heading" tabindex="-1" class="rd-title">{{ reading.title }}</h2>
            <div ref="dock" class="rd-dock">
                <div class="rd-controls">
                    <template v-if="media.source === 'mp3' || media.speechAvailable">
                        <button type="button" class="rd-play" @click="player.toggle" :aria-label="playLabel" :title="playLabel">
                            <i :class="active ? 'fa-solid fa-pause' : 'fa-solid fa-play'" aria-hidden="true"></i>
                            <span>{{ playLabel }}</span>
                        </button>
                        <button type="button" class="rd-stop" @click="player.stop" aria-label="Dừng và về đầu" title="Dừng và về đầu"
                            :disabled="media.status === 'idle' && !media.elapsed"><i class="fa-solid fa-stop" aria-hidden="true"></i></button>
                    </template>
                    <template v-if="media.source === 'mp3'">
                        <div class="rd-progress">
                            <span>{{ clock(media.elapsed) }}</span>
                            <input aria-label="Vị trí phát" type="range" min="0" step="0.1" :max="media.duration"
                                :disabled="!media.duration" :value="media.elapsed" @input="player.seek(Number($event.target.value))">
                            <span>{{ media.duration ? clock(media.duration) : '–:––' }}</span>
                        </div>
                        <select aria-label="Tốc độ phát" :value="media.rate" @change="player.setRate(Number($event.target.value))">
                            <option v-for="rate in [0.5, 0.75, 1, 1.25, 1.5]" :value="rate" :key="rate">{{ rate }}×</option>
                        </select>
                    </template>
                    <span v-else class="rd-fallback" role="status">
                        {{ media.speechAvailable ? 'Chưa tải được bản thu · Giọng thiết bị' : 'Không có bản thu hoặc giọng đọc trên thiết bị.' }}
                        <button v-if="reading.audio" type="button" @click="player.open(reading, blocks)">Thử tải lại</button>
                    </span>
                </div>
                <p v-if="media.error" class="rd-error" role="alert">{{ media.error }}</p>
                <div class="rd-switches" role="group" aria-label="Nội dung hiển thị">
                    <button v-for="lang in languages" :key="lang.key" type="button" class="rd-chip" :aria-pressed="visible[lang.key]"
                        @click="toggleLanguage(lang.key)">
                        <i :class="visible[lang.key] ? 'fa-solid fa-check' : 'fa-solid fa-plus'" aria-hidden="true"></i>
                        {{ lang.label }}
                    </button>
                </div>
            </div>
            <ol ref="transcript" class="rd-text" v-if="hasText">
                <li v-for="(block, i) in blocks" :key="i" :class="{ 'rd-speaking': media.source === 'speech' && media.status !== 'idle' && media.elapsed === i }">
                    <span class="rd-number" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
                    <div>
                        <p v-if="visible.cn" lang="zh-Hans" class="rd-cn">{{ block.cn }}</p>
                        <p v-if="visible.pinyin" lang="zh-Latn" class="rd-pinyin">{{ block.pinyin }}</p>
                        <p v-if="visible.vi" class="rd-vi">{{ block.vi }}</p>
                    </div>
                </li>
            </ol>
            <div v-else class="rd-message" role="status">
                <i class="fa-solid fa-headphones" aria-hidden="true"></i>
                <p>Chế độ chỉ nghe</p><small>Bật lại một ngôn ngữ để xem nội dung.</small>
            </div>
        </article>
    </template>
</main>
`;
