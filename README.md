# HSK Mastery

**Góc học tiếng Trung dành cho người Việt**, từ HSK 1 đến HSK 5. Ứng dụng kết hợp luyện từ vựng, từ điển, Collections, phát âm và các công cụ AI để hỗ trợ tự học.

Frontend chạy trực tiếp trên trình duyệt, không cần bước build. Các chức năng học tập cơ bản hoạt động độc lập; AI Tutor, Scan & Translate và AI Quiz sử dụng backend FastAPI kết nối với Ollama trên máy cá nhân.

[Website](https://quocthinh05.github.io/HSK-Mastery/) · [Mã nguồn](https://github.com/QUOCTHINH05/HSK-Mastery)

## Tính năng hiện tại

| Khu vực | Chức năng |
| --- | --- |
| **Landing page** | Giới thiệu ứng dụng, tính năng và chọn nhanh cấp HSK 1–5 để bắt đầu học. |
| **Tài khoản** | Đăng ký, đăng nhập bằng email hoặc Google, xác minh email, đặt lại mật khẩu và đăng xuất ngay trên trang. Có thể tiếp tục học với tư cách khách. |
| **Góc học tập** | Chọn cấp HSK, chiều **Trung → Việt / Việt → Trung**, số từ **10 / 20 / 50 / 100** và kiểu bài **trắc nghiệm / thử thách nhập đáp án**. |
| **Từ điển HSK** | Tra chữ Trung hoặc nghĩa Việt (có/không dấu) trên HSK 1–5; tự mở đúng cấp/tab và làm nổi bật kết quả. Bộ chọn tab gọn, có nút trước/sau và ôn tab hiện tại. |
| **Collections** | Lưu từ cần ôn theo cấp HSK và luyện tập lại từ danh sách cá nhân. |
| **Đọc văn bản** | Nhập đoạn tiếng Trung, chọn giọng của thiết bị và nghe đọc. |
| **Bài đọc** | Chọn bài học hoặc đoạn văn dài, nghe MP3 và bật tắt riêng chữ Hán, Pinyin, bản dịch tiếng Việt. |
| **Kỷ lục** | Theo dõi thành tích tốt nhất theo chế độ, số từ và cấp HSK. |
| **AI Tutor** | Hỏi đáp theo cấp HSK, luyện hội thoại, nhận gợi ý; trả lời dạng streaming, hỗ trợ dừng và thử lại. |
| **Scan & Translate** | Tải ảnh hoặc chụp ảnh, OCR chữ Trung, kiểm tra/chỉnh sửa văn bản rồi dịch sang tiếng Việt. |
| **AI Quiz** | Tạo bài chọn từ theo nghĩa hoặc điền từ vào câu, chấm điểm, xem giải thích và ôn bằng flashcard; thêm từ vào Collections. |

Giao diện sử dụng **Be Vietnam Pro**, hỗ trợ sáng/tối và màn hình nhỏ. Sidebar có thể đóng/mở bằng nút ba gạch. Footer ở trang giới thiệu và trang học có liên kết đến các tính năng chính.

### Các công cụ AI

- **AI Tutor:** có ba chế độ Tutor, hội thoại và gợi ý. Lịch sử chỉ được lưu lâu dài trên thiết bị khi bật tùy chọn tương ứng.
- **Scan & Translate:** nhận một ảnh JPEG/PNG mỗi lần. Người học chủ động bấm OCR, sửa kết quả nếu cần, rồi bấm dịch. Khả năng mở camera phụ thuộc thiết bị và trình duyệt.
- **AI Quiz:** mỗi đề có 1–3 câu, lấy từ cấp HSK đã chọn hoặc Collections cùng cấp. Backend kiểm tra JSON và đối chiếu từ vựng/đáp án với dữ liệu CSV; câu ví dụ do AI tạo vẫn cần được xem xét về ngôn ngữ.
- **Flashcard:** xuất hiện sau khi nộp bài AI Quiz, có chữ Hán, pinyin, nghĩa và thao tác lưu từ.

## Công nghệ và kiến trúc

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | HTML, JavaScript ES Modules, Vue 3 Composition API qua CDN |
| Giao diện | Tailwind CSS cho trang học, CSS tùy chỉnh, Font Awesome, Be Vietnam Pro |
| Dữ liệu từ vựng | CSV, Papa Parse |
| Tài khoản và lưu trữ | Firebase Authentication, Cloud Firestore và localStorage của trình duyệt |
| Âm thanh | Web Speech API cho từ và văn bản, HTML Audio cho bản thu và hiệu ứng MP3 |
| Backend AI | Python, FastAPI, Pydantic, HTTPX, Pillow |
| Chạy mô hình | Ollama: `qwen3:4b-instruct` và `qwen3-vl:2b-instruct` |

Luồng xử lý:

1. Trình duyệt đọc CSV và xử lý bài học thông thường.
2. Khi dùng tính năng AI, frontend gửi yêu cầu đến FastAPI.
3. Backend kiểm tra đầu vào, xử lý ảnh hoặc dữ liệu bài tập và đưa yêu cầu vào hàng đợi inference.
4. Ollama chạy mô hình Text hoặc Vision; backend trả kết quả về giao diện.

Hiện tại mô hình được **giữ chạy local**, phục vụ nhu cầu sử dụng cá nhân. Backend dùng một worker inference và hàng đợi giới hạn để điều phối các yêu cầu.

## Bắt đầu trên máy cá nhân

Các lệnh dưới đây dùng **Windows PowerShell**, chạy từ thư mục gốc repository.

### 1. Chuẩn bị mã nguồn và Python

Cần Python **3.12 hoặc 3.13**; khuyến nghị 3.12 theo cấu hình phát triển hiện tại.

```powershell
git clone https://github.com/QUOCTHINH05/HSK-Mastery.git
Set-Location HSK-Mastery
py -3.12 -m venv backend\.venv
.\backend\.venv\Scripts\python.exe -m pip install -e ./backend
```

Các thư viện frontend và font được tải qua CDN nên cần kết nối mạng khi chưa có tài nguyên trong bộ nhớ đệm. Không cần cài npm để chạy giao diện.

### 2. Chạy giao diện

```powershell
.\backend\.venv\Scripts\python.exe backend\scripts\serve_frontend.py
```

Mở:

- Trang giới thiệu: <http://127.0.0.1:5500/index.html>
- Trang học: <http://127.0.0.1:5500/app.html>

Ở bước này có thể dùng các chức năng học tập thông thường mà chưa cần chạy FastAPI hoặc Ollama. Script phục vụ frontend chỉ cho phép truy cập các trang và tài nguyên giao diện; không phục vụ thư mục backend.

Để bật đăng nhập, làm theo [hướng dẫn Firebase cho localhost và GitHub Pages](docs/firebase.md). Cấu hình web nằm ở `.env` tại thư mục gốc. Nếu chưa cấu hình, bạn vẫn học được với tư cách khách. Có thể thử toàn bộ luồng bằng Firebase Emulator.

Dùng HTTP server thay vì mở HTML bằng `file://` để các ES Module và file CSV được nạp đúng.

### 3. Chuẩn bị Ollama và mô hình

Để dùng AI, cài Ollama từ [ollama.com](https://ollama.com/), sau đó tải hai mô hình:

```powershell
ollama pull qwen3:4b-instruct
ollama pull qwen3-vl:2b-instruct
ollama list
```

Tên mô hình trong cấu hình backend phải khớp với `ollama list`. Backend không tự tải trọng số.

Nếu Ollama đang chạy ở khay hệ thống, thoát phiên đó trước khi khởi động lại trong terminal riêng với cấu hình giới hạn tải:

```powershell
$env:OLLAMA_HOST = '127.0.0.1:11434'
$env:OLLAMA_MAX_LOADED_MODELS = '1'
$env:OLLAMA_NUM_PARALLEL = '1'
$env:OLLAMA_MAX_QUEUE = '4'
ollama serve
```

Tốc độ và khả năng chạy phụ thuộc RAM/VRAM, phần cứng và cấu hình mô hình. Lần gọi đầu tiên hoặc khi chuyển giữa Text/Vision có thể mất thêm thời gian để nạp mô hình.

### 4. Cấu hình và chạy backend AI

Tại một terminal khác, từ thư mục gốc dự án:

```powershell
.\backend\.venv\Scripts\python.exe backend\run.py
```

Backend chạy được với giá trị mặc định mà không cần file môi trường. Nếu cần tùy chỉnh, tự tạo `backend/.env` trên máy và khai báo các biến bên dưới; file này không được đưa lên GitHub.

| Cấu hình | Giá trị mặc định / vai trò |
| --- | --- |
| `HSK_OLLAMA_BASE_URL` | `http://127.0.0.1:11434` |
| `HSK_TEXT_MODEL` | `qwen3:4b-instruct`: Tutor, dịch và tạo bài tập |
| `HSK_VISION_MODEL` | `qwen3-vl:2b-instruct`: OCR |
| `HSK_ALLOWED_ORIGINS` | Cho phép `http://127.0.0.1:5500` và `http://localhost:5500` |
| `HSK_API_KEY` | Khóa tùy chọn; mặc định để trống cho sử dụng local |
| `HSK_QUEUE_CAPACITY` | Số yêu cầu được chờ trong hàng đợi; mặc định 3 |

Xem giá trị mặc định và giới hạn đầu vào tại [backend/app/core/config.py](backend/app/core/config.py). Cấu hình URL backend mặc định của frontend nằm trong [js/config.js](js/config.js), tại `AI_CONFIG`.

- API: <http://127.0.0.1:8000>
- Swagger: <http://127.0.0.1:8000/docs>
- Backend health: <http://127.0.0.1:8000/api/health>
- Trạng thái AI: <http://127.0.0.1:8000/api/ai/health>

Giữ ba tiến trình hoạt động khi dùng AI: **frontend server, FastAPI và Ollama**. Chạy backend bằng `run.py` với một process; khởi động lại sau khi sửa mã backend hoặc `.env`.

### 5. Dùng thử

1. Vào **Góc học tập**, chọn HSK, chiều luyện tập, số từ và kiểu bài rồi bắt đầu.
2. Mở **Từ điển**, tra một từ, xem âm Hán Việt, nghe phát âm và chọn **Ôn tab này** để luyện tập.
3. Mở **AI Tutor**, kiểm tra kết nối và gửi một câu hỏi ngắn.
4. Trong **Scan & Translate**, chọn ảnh chữ Trung rõ nét, bấm OCR, rà lại văn bản rồi dịch.
5. Trong **AI Quiz**, chọn cấp và nguồn từ, tạo đề, nộp bài và ôn lại bằng flashcard.

## API chính

| Phương thức | Endpoint | Chức năng |
| --- | --- | --- |
| GET | `/api/health` | Kiểm tra backend đang hoạt động |
| GET | `/api/ai/health` | Kiểm tra Ollama và khả năng sử dụng mô hình |
| GET | `/api/ai/status` | Trạng thái hàng đợi và inference |
| POST | `/api/ai/chat` | Hỏi đáp, nhận kết quả JSON |
| POST | `/api/ai/chat/stream` | Hỏi đáp dạng SSE streaming |
| POST | `/api/ai/translate` | Dịch văn bản Trung → Việt |
| POST | `/api/ai/ocr` | OCR ảnh JPEG/PNG qua multipart `file` |
| POST | `/api/ai/generate-quiz` | Tạo bài tập có cấu trúc và kiểm tra đáp án |

Xem request/response cụ thể trong Swagger khi backend đang chạy.

## Dữ liệu và lưu trữ

Giao diện và AI Quiz cùng đọc [data/vocabulary.csv](data/vocabulary.csv) (UTF-8). Mỗi dòng có 7 cột `id`, `hanzi`, `pinyin`, `part_of_speech`, `sino_vietnamese`, `meaning_vi` và `level`. Mỗi bản ghi có một `id` riêng, giữ nguyên khi sắp xếp lại file. Cột `level` xác định cấp HSK 1–5 theo bộ dữ liệu của dự án.

Trong mỗi cấp HSK, mỗi chữ Hán hoặc cụm từ chỉ có một bản ghi. Nếu có nhiều từ loại, ghi các từ loại cách nhau bằng dấu phẩy và các nhóm nghĩa tương ứng theo cùng thứ tự, cách nhau bằng dấu chấm phẩy. Ví dụ, `表演` có từ loại `Danh từ, Động từ` và nghĩa `buổi diễn, màn trình diễn; biểu diễn, trình diễn`.

Cùng một từ có thể xuất hiện ở nhiều cấp HSK với các ID riêng. Khi gộp các bản ghi trùng, giữ ID của bản ghi được chọn và không đánh lại số để lấp khoảng trống.

| Loại dữ liệu | Cách lưu hiện tại |
| --- | --- |
| Collections và kỷ lục của khách | localStorage trên trình duyệt, giữ nguyên khi đăng nhập rồi đăng xuất |
| Collections và kỷ lục của tài khoản | Firestore và bản sao cục bộ riêng theo UID. Không tự nhập dữ liệu khách. |
| Tùy chọn giao diện và giọng đọc | localStorage trên trình duyệt |
| Hội thoại Tutor | Mặc định trong phiên; lưu localStorage khi bật “Lưu trên thiết bị này” |
| Ảnh OCR, văn bản và bản dịch hiện tại | Không được lưu thành lịch sử lâu dài trong ứng dụng |
| Đề và kết quả AI Quiz | Trong phiên; từ thêm vào Collections được lưu riêng |
| Phiên đăng nhập | Firebase Authentication quản lý trên trình duyệt |

Xóa dữ liệu trình duyệt có thể làm mất dữ liệu cá nhân đã lưu. Các địa chỉ `localhost`, `127.0.0.1` và các cổng khác nhau có vùng lưu trữ riêng.

### Thêm bài đọc

Mở [Bài đọc](app.html#readings) để chọn chủ đề. Khi nghe bản thu, bạn có thể tạm dừng, phát tiếp, tua, đổi tốc độ hoặc dừng để về đầu bài. Tắt cả ba phần văn bản để chỉ nghe. Nếu chưa tải được MP3, bạn vẫn có thể đọc bài và dùng giọng tiếng Trung của thiết bị nếu trình duyệt hỗ trợ.

Thêm một đối tượng vào [data/readings.json](data/readings.json) với `id` duy nhất, `type` (`lesson` hoặc `passage`), `level`, `topic`, `topicVi`, `audio` và `content`. Giữ chủ đề gốc trong `topic`. Thẻ bài đọc ưu tiên tiêu đề tiếng Việt trong `topicVi`.

- Đặt bản thu tại `assets/audio/voices/<id>.mp3` và ghi đúng đường dẫn tương đối trong `audio`. Giữ nguyên chữ hoa, chữ thường và các số 0 trong ID. Trình phát tải bản thu từ đường dẫn này khi mở bài.
- Các trường `content.cn`, `content.pinyin` và `content.vi` chứa toàn văn. Ứng dụng ghép câu theo thứ tự. Nếu bản dịch chia câu khác bản gốc, dùng trường tùy chọn `join` ở cấp bài đọc. Ví dụ, `"join": {"vi":[4,5]}` nối câu tiếng Việt thứ 4 và 5 vào câu thứ 3. `join.cn` áp dụng cho cả chữ Hán và Pinyin trừ khi có `join.pinyin` riêng.
- Hiệu ứng trả lời đúng và sai dùng `assets/audio/effects/right.mp3` và `assets/audio/effects/wrong.mp3`.

## Kiểm tra hoạt động

Sau khi khởi động frontend, FastAPI và Ollama:

1. Mở `/api/health` để kiểm tra backend và `/api/ai/health` để kiểm tra hai mô hình.
2. Trong Swagger, gửi thử chat, dịch một đoạn tiếng Trung và OCR một ảnh JPEG/PNG.
3. Trên giao diện, hoàn thành một phiên học ở mỗi chiều Trung–Việt, thử lưu từ vào Collections và tải lại trang.
4. Tạo đề AI Quiz, nộp bài, xem flashcard và kiểm tra khả năng lưu từ.
5. Thử đóng/mở sidebar, đổi sáng/tối và tạm dừng/tiếp tục mẫu âm thanh.

Xem [kiểm thử tài khoản và đồng bộ](docs/firebase.md#kiem-thu). Kết quả OCR, dịch và câu ví dụ cần được kiểm tra về chất lượng ngôn ngữ, bên cạnh trạng thái thành công của API.

## Xử lý một số lỗi thường gặp

| Hiện tượng | Cách kiểm tra |
| --- | --- |
| Không nạp được giao diện hoặc CSV | Mở bằng địa chỉ HTTP; kiểm tra frontend server và kết nối tới CDN. |
| AI báo không kết nối được | Kiểm tra FastAPI ở cổng 8000, Ollama ở cổng 11434 và URL trong `AI_CONFIG`. |
| Backend sống nhưng AI chưa sẵn sàng | Xem `/api/ai/health`; kiểm tra tên mô hình và `ollama list`. |
| API trả 403 | Kiểm tra origin thực tế trong `HSK_ALLOWED_ORIGINS`; nếu có khóa API, kiểm tra khóa nhập trong phần kết nối AI Tutor. |
| Đề AI không hợp lệ hoặc không tạo được | Xem thông báo trên giao diện; thử tạo lại đề hoặc chọn ít câu hơn. |
| Không nghe được tiếng Trung | Kiểm tra âm lượng, quyền phát âm thanh và giọng tiếng Trung của trình duyệt/hệ điều hành. |
| Giao diện chưa cập nhật | Nhấn **Ctrl + F5**; nếu sửa backend, dừng và chạy lại backend. |

Nếu backend khóa hàng đợi sau một inference bị timeout hoặc mất kết nối không rõ trạng thái, dừng rồi khởi động lại Ollama, sau đó khởi động lại backend.

## Cấu trúc dự án

| Đường dẫn | Nội dung |
| --- | --- |
| [index.html](index.html), [app.html](app.html) | Điểm vào của trang giới thiệu và trang học |
| [js/templates/landing/](js/templates/landing/) | Các phần giới thiệu tính năng, cấp độ HSK và hướng dẫn bắt đầu |
| [js/templates/study-page.js](js/templates/study-page.js), [js/templates/study/](js/templates/study/) | Khung trang học và mẫu Vue theo từng màn hình |
| [js/templates/site-footer.js](js/templates/site-footer.js) | Mẫu chân trang dùng chung cho hai trang |
| [css/](css/) | Giao diện landing, sidebar, bài học, AI và footer |
| [js/app.js](js/app.js) | Khởi tạo Vue và kết nối các controller |
| [js/auth/](js/auth/) | Giao diện tài khoản, phiên Firebase và đồng bộ dữ liệu học |
| [js/config.js](js/config.js) | Cấp/chế độ học, giọng đọc và cấu hình frontend AI |
| [js/api/](js/api/) | HTTP client và xử lý SSE |
| [js/tutor/](js/tutor/) | Trạng thái Tutor, OCR/dịch và AI Quiz |
| [js/ui/](js/ui/) | Điều hướng, sidebar, theme và thông báo |
| [data/vocabulary.csv](data/vocabulary.csv) | Từ vựng HSK 1–5 |
| [data/readings.json](data/readings.json) | Chủ đề, cấp độ, nội dung và đường dẫn bản thu |
| [js/readings/](js/readings/) | Thư viện bài đọc, ghép đoạn và trình phát |
| [assets/audio/](assets/audio/) | Bản thu bài đọc và hiệu ứng đúng, sai |
| [assets/illustrations/](assets/illustrations/) | Tranh minh họa cho các loại bài đọc |
| [backend/app/](backend/app/) | API, schema, provider Ollama, xử lý ảnh, bài tập và hàng đợi |
| [backend/scripts/](backend/scripts/) | Script chạy frontend server cục bộ |

## Phạm vi hiện tại và hướng phát triển

Ứng dụng hiện phù hợp cho việc tự học và thử nghiệm AI trên máy cá nhân. Frontend có thể phục vụ dưới dạng trang tĩnh; các chức năng AI cần backend/Ollama riêng. Bản frontend trên GitHub Pages không tự cung cấp mô hình AI cho người truy cập.

Các hướng phát triển tiếp theo có thể gồm ôn tập ngắt quãng và lộ trình cá nhân hóa.

## Đóng góp và liên hệ

Phát triển bởi **Quoc Thinh**. Có thể báo lỗi, đề xuất tính năng hoặc đóng góp chỉnh sửa từ vựng qua [GitHub Issues](https://github.com/QUOCTHINH05/HSK-Mastery/issues) và Pull Request.

Thông tin liên hệ minh họa đang hiển thị trên website:

- Email: [hskmasterysupport@gmail.com](mailto:hskmasterysupport@gmail.com)
- Facebook và TikTok: liên kết giữ chỗ `#`, chưa có trang chính thức được cấu hình.
