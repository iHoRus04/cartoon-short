---
name: reborn-cartoon-short
description: Dùng khi cần làm video dọc hoạt hình "trùng sinh" (Shorts) bằng three.js, canh theo file giọng đọc, có nhép miệng Rhubarb ở lời thoại, cử động nhân vật, âm thanh phụ đa lớp và phụ đề tiếng Anh. Kèm mã nguồn tập 1.
---

# Video hoạt hình "trùng sinh" bằng code

`project/` là mã nguồn chạy được của tập 1 (Messi) đã nâng cấp đồ họa, nhép miệng, cử động và bộ trộn âm thanh. Tập mới = sửa từ mã này, **KHÔNG viết lại từ đầu**, để giữ đúng phong cách.

## 0. Đầu vào phải có
- Kịch bản và file giọng đọc `project/voice.mp3` (một người đọc, sạch, không nhạc).
- Không có file giọng thì hỏi người dùng, đừng tự bịa mốc thời gian.

## 1. Quy tắc phong cách & Đồ họa (chuẩn nâng cấp từ `Ref-4`)
- **Định dạng**: Khung dọc `1080×1920`, `30 fps`; render gốc `1350×2400` rồi thu nhỏ. Font chữ trên hình và phụ đề: `DejaVu Sans` / `DejaVu Serif` (nạp sẵn `@font-face` trong `web/index.html`).
- **Màu sắc & Tách nền**:
  - Mỗi bối cảnh chọn **1 tông chính dịu + 1 màu nhấn**; giảm độ bão hòa cam, đỏ, xanh ở nền (`sat ≈ 0.94–0.97`).
  - Nền phía sau đầu nhân vật phải thoáng, sáng dịu và ít chi tiết vụn để đầu nhân vật nổi bật rõ.
  - Áo đấu đội bóng giữ đúng màu thật của CLB; **không logo, không nhà tài trợ**, không gắn chữ *"Fictional story"* trên hình (ghi *"what-if story"* ở mô tả khi đăng).
- **Ánh sáng & Bóng đổ**:
  - Bối cảnh 3D dùng dải toon mềm 32 bậc (không bết đen vùng tối) + viền mực thế giới mảnh nhẹ (`px ≈ 1.35`).
  - Có hướng sáng rõ: vệt nắng xiên qua cửa sổ (`sunBeam`), đèn bàn/đèn thả hắt quầng ấm (`warmPool`).
  - Bóng đổ mềm (`PCFSoftShadowMap`), có bóng tiếp xúc (`cshad`) dưới chân nhân vật, ghế, bàn và đạo cụ.
- **Nhân vật (`web/cast.js`)**:
  - Hình phẳng đầu tròn, viền đậm (`#241726`), **có tô khối sáng một bên – tối một bên và viền sáng mỏng (`rim light`)**.
  - Biết tương tác với bối cảnh: ngồi ghế (`sit: 1`), tựa bàn (`lean`), cầm bút ký (`write`), cầm/đặt đồ vật — không chỉ đứng nhìn máy.
- **Nhép miệng (Lip-Sync) & Cử động**:
  - **Chỉ nhép miệng ở lời thoại trực tiếp của nhân vật**; lời kể chuyện (narrator) không nhép, giữ miệng theo biểu cảm.
  - Cắt riêng từng đoạn thoại thành WAV mono `16 kHz`, chạy **Rhubarb Lip Sync 1.14.0** (`rhubarb -f json -d <thoại.txt> -o <lips.json> <thoại.wav>`), cộng mốc bắt đầu đoạn cắt vào `LIPS` trong `build.py` để gán khẩu hình `A–H` vào `FR[f][3]`. Gặp `X` hoặc ngoài đoạn thoại thì dùng miệng theo biểu cảm.
  - Tư thế tay (`down`, `up`, `hold`, `point`, `hip`, `cross`, `chest`, `open`, `wide`, `lean`, `write`, `swing`) đổi theo ý câu nói, chuyển mượt trong `~0,3 giây` (`poseSeq`). Kết hợp gật đầu (`nod`), nghiêng đầu (`tilt`) và nhún người (`bounce`) khi nhấn câu. Không vung tay liên tục; mỗi ý một động tác.
- **Đạo cụ & Góc máy**:
  - Mỗi bối cảnh có **3–5 món đạo cụ kể chuyện** (cúp, khung ảnh, đồng hồ, điện thoại bàn, đèn bàn, tách cà phê, bảng chiến thuật, vali...), dựng có bề dày và cạnh bo (`rboxGeo` / `rbx`), không làm hộp phẳng sắc cạnh.
  - Xen kẽ góc cao, thấp, chéo; đặt vật tiền cảnh hơi mờ (`DoF`) ở rìa khung tạo chiều sâu.
  - Trong cùng bối cảnh dùng `viewPath()` lia/đẩy máy liền mạch, **không cắt** (chỉ cắt khi đổi địa điểm). Không chớp trắng giữa các góc máy.
  - **Khung hình & Phụ đề**: Người đang nói (kể cả khi dang rộng hai tay `wide`) phải nằm trọn trong khung, không bị cắt ở mép. Phụ đề tiếng Anh đặt khoảng 3/4 chiều cao, từ đang đọc tô vàng (`#ffd93b`), tuyệt đối không che miệng hay mặt.
  - **Đoạn hồi ức**: Xám xanh, tối viền, hạt phim, chuyển vào/ra mềm `0,4 giây`.
  - **Câu hỏi kết**: chừa **2–3 giây cuối** cho câu hỏi kết, hiện chữ to rõ (trắng `#ffffff` hoặc vàng `#ffd93b`, viền tối `#241726`) ở vùng dễ đọc — giữa khung, khoảng `35–60%` chiều cao, tránh 20% dưới cùng và mép phải (bị nút/giao diện Shorts che) — để người xem kịp nhìn trước khi hết video. Tính thời lượng này vào tổng số khung trong `build.py`; mốc cắt đen/im lặng của `audio.py` đặt **sau** đoạn câu hỏi kết.

## 1b. Bám sát người thật theo dòng thời gian
Nhân vật là người thật (cầu thủ, HLV, chủ tịch...) phải khớp với **đúng mốc thời gian** của cảnh đang kể.
1. **Mốc thời gian từng cảnh**: mỗi cảnh trong `build.py`/`web/main.js` ghi chú năm hoặc mùa giải (vd. `// 2009-10`). Cảnh hồi ức, hiện tại và tương lai (sau trùng sinh) phải tách mốc rõ.
2. **Hồ sơ nhân vật theo mốc** — kiểm tra từng nhân vật xuất hiện:
   - Tuổi / vóc dáng (trẻ, đỉnh cao, cuối sự nghiệp).
   - Kiểu tóc, màu tóc, râu, kính; màu da giữ nhất quán.
   - CLB / đội tuyển, màu áo và **số áo đúng mùa đó** (vd. Ronaldo ở Real Madrid: số `9` mùa 2009-10, số `7` từ 2010-11).
   - Đồng đội, HLV, chủ tịch có mặt thật ở thời điểm đó; không ghép người chưa đến hoặc đã rời CLB.
3. **Phân biệt thật & hư cấu**: chỉ **chi tiết "what-if" chính của tập** (vd. Messi gia nhập Real Madrid) và hệ quả trực tiếp của nó được phép khác đời thật. Mọi chi tiết còn lại phải đúng thực tế của mốc đó. Ghi rõ các điểm hư cấu ở đầu `web/main.js`.
4. **Biến thể theo năm trong `web/sets.js`**: khi một người xuất hiện ở nhiều giai đoạn, tạo biến thể riêng (`CR_2009`, `CR_2016`, `MESSI_KID`, `MESSI_2015`...) thay vì sửa đè bản dùng chung; cập nhật mục lục dòng 1–25 kèm mốc năm của từng biến thể.
5. **Kiểm tra trước khi dựng**: đối chiếu nguồn công khai (Wikipedia, Transfermarkt) cho tuổi, CLB, số áo, ngoại hình theo mốc. Lập bảng ngắn `nhân vật | mốc | CLB/số áo | ngoại hình | thật/hư cấu` gửi người dùng cùng ảnh thử, **nói thẳng các điểm chưa chắc chắn** thay vì tự đoán.
6. **Giới hạn**: không bôi nhọ, không gán phát ngôn xúc phạm cho người thật; hình hoạt hình cách điệu, không cố vẽ chân dung giống thật; áo đấu vẫn **không logo, không nhà tài trợ**.

## 1c. Quy chuẩn màu sắc
### Nguyên tắc cốt lõi
- **Mặt nhân vật là vùng nổi nhất khung hình**; mọi thứ khác lùi lại.
- **Tối ưu cho màn hình điện thoại**: không đen kịt, không trắng cháy, không chói.
- **Màu kể chuyện**: mỗi màu gắn một cảm xúc, dùng nhất quán qua mọi tập.

### Quy tắc 60-30-10 cho mỗi bối cảnh
- **60%** tông chính dịu (bão hòa dưới ~0,45): tường, sàn, khán đài.
- **30%** tông phụ cùng họ màu, đậm/nhạt hơn: tủ, ghế, cỏ.
- **10%** màu nhấn cho thứ cần chú ý: số trên bảng điểm, cúp, ánh đèn.

### Bảng màu theo loại cảnh & cảm xúc
| Loại cảnh | Cảm xúc | Tông chính | Màu nhấn |
|---|---|---|---|
| Mở đầu, cú sốc | Căng thẳng | Navy `#1c2a4a` | Xanh điện `#8fd3ff` |
| Phòng thay đồ, văn phòng | Bình thường, đối thoại | Xám xanh `#8a97ad` | Vàng kem `#e8cf8a` |
| Sân vận động | Hành động, chiến thắng | Cỏ xanh dịu `#4f9a52`, khán đài mờ/nhạt | Màu áo đấu, vàng `#ffc93b` |
| Phòng tối, phản diện | Đe dọa | Tím navy `#1e1d33` (**không phải đen**) | Viền sáng đỏ `#e0485a` / xanh `#4a7dff` |
| Nhà, quán cà phê, trùng sinh | Ấm áp, hy vọng | Kem ấm `#e9d8bd` | Cam đèn `#ffb35c` |
| Hồi ức | Hoài niệm | Xám xanh, bão hòa ~0,5 | Hạt phim, tối viền |

Đỏ chỉ dùng cho nguy hiểm / phản diện; vàng cho vinh quang và phụ đề. Không dùng lẫn lộn.

### Ngưỡng đo được (tự kiểm bằng `colorqa`)
| Tiêu chí | Ngưỡng |
|---|---|
| Điểm đen (phân vị 1% độ sáng) | `≥ 16/255`, kể cả cảnh tối |
| Trắng cháy (độ sáng > 0,98) | `≤ 4%` diện tích (áo trắng tránh để sát `#ffffff`) |
| Độ sáng trung bình khung | `0,18 – 0,65` (cảnh thường nên `0,35 – 0,60`) |
| Bão hòa nền (40% trên khung) | `≤ 0,55` |
| Độ sáng vùng mặt | `≥ 0,45` |
| Mặt lệch màu so với nền quanh đầu | `≥ 0,15` |

- **Màu da cố định theo nhân vật** ở mọi cảnh; đèn màu chỉ tạo viền sáng, không phủ màu lên cả mặt. Thêm nhân vật có màu da mới thì bổ sung mã màu vào `SKIN_HEX` trong `pipeline.py`.

### Chữ trên hình
- Phụ đề trắng `#ffffff`, từ đang đọc vàng `#ffd93b`, viền tối `#241726` ~6 px kèm bóng đổ.
- Không dùng chữ đỏ hoặc xanh đậm nét mảnh (bị nhòe khi nén `yuv420p`).

### Hoàn thiện màu & xuất
- Toàn bộ xử lý màu nằm trong khung render (để ảnh thử = bản cuối); **không chỉnh màu thêm lúc xuất**.
- `pipeline.py export` tự đổi ma trận màu và gắn nhãn **BT.709** (`colorspace/primaries/trc = bt709`, `range = tv`) để iPhone/Android không lệch màu.

### Tự kiểm tra
- `python pipeline.py stills ...` tự chạy đo màu sau khi chụp, chỉ in các ảnh lỗi (vd. `s07.jpg: den bet 11/255 (<16)`) hoặc `[colorqa] OK`. `python pipeline.py colorqa` đo lại ảnh có sẵn mà không render.
- Sửa hết lỗi `colorqa` trước khi gửi ảnh thử; nếu cố ý giữ (vd. cảnh tối nghệ thuật) thì nói rõ với người dùng.

## 2. Quy tắc Âm thanh & Âm thanh phụ (`audio.py`)
Kho âm thanh chuẩn của dự án nằm tại **`D:\sfx-bank\free-sfx-library`** (7.863 file CC0, danh mục tại `D:\sfx-bank\free-sfx-library\CATALOG.csv`). Luôn tuân thủ các yêu cầu bật/tắt cụ thể của người dùng ở từng tập.

### 2.1. Nguyên tắc cốt lõi
- **Giọng đọc (voice) là trung tâm**: mọi tiếng động và nhạc nền chỉ hỗ trợ cảm xúc và nhịp kể chuyện, **tuyệt đối không lấn át lời thoại**.
- **Tối ưu cho loa điện thoại**: âm thanh sạch, rõ, không rè, độ to đồng đều giữa các tập.

### 2.2. Quy chuẩn 3 lớp âm thanh (44,1 kHz, mono)
| Lớp | Nguồn ưu tiên | Mức âm lượng chuẩn | Ghi chú |
|---|---|---|---|
| `voice` | `voice.mp3` (giọng sạch, không nhạc) | Chuẩn gốc (đo đỉnh `pk`) | Trục thời gian chính của cả video. |
| `fx` | Kho `free-sfx-library` qua `bank_sfx` | `0,10 – 0,35 × pk` | Âm nền thấp hơn giọng `22–26 dB`, mờ vào/ra `0,6–1 giây`. |
| `mus` | `soundkit/music-beds` | Thấp hơn giọng `18 dB` (`grms`) | Đổi nhạc hoặc nhấn nhịp ở các đoạn chuyển cảnh / cao trào. |

### 2.3. Quy tắc chọn & xử lý nguồn âm
- **Ưu tiên âm thanh thu thật**: luôn tra `CATALOG.csv` và gọi `bank_sfx('sounds/...')` cho các tiếng động đời thực (sút bóng, còi, va đập, đóng cửa…).
- **Hạn chế tự tạo bằng `numpy`**: chỉ dùng khi kho không có âm phù hợp (tiếng động siêu thực, hiệu ứng đặc thù). **Cấm dùng nhiễu trắng thô.**
- **Nhạc nền tự nhiên**: dùng `music-beds` làm mặc định; chỉ tự tạo nhạc bằng code khi cần hiệu ứng đặc biệt không có sẵn.
- **Cắt khoảng lặng cuối video**: ép im lặng tuyệt đối cả 3 lớp từ mốc cắt đen (ví dụ `81,84s`) để kết thúc gọn gàng.

### 2.4. Quy tắc xuất file (Export)
- **Chống vỡ tiếng (Limiter)**: cộng 3 lớp và giữ đỉnh dưới `0,99` trước khi ghi ra `mix.wav`.
- **Chuẩn hóa độ to**: ffmpeg 2 lượt với `loudnorm=I=-14:TP=-1`, mã hóa AAC `160 kbps`.

### 2.5. Thư mục tra cứu trong kho
1. **Tiếng động phụ theo hành động trên hình (Foley chi tiết)**:
   - Tra cứu trong `sfx-kit/foley`, `sfx-kit/writing-and-drawing` (bút ký), `sfx-kit/everyday-props`, `sfx-kit/phone`, `sfx-kit/time` (đồng hồ), `jinglescript-sfx/foley` (cửa, bước chân, lật/xé giấy, vỗ tay), `plinkfx/footstep`, `lavender-cc0-sounds/100-cc0-wood-metal-sfx`... ghim khớp đúng khung hình hành động.
2. **Âm thanh bối cảnh / không gian nhẹ (Ambience — khi tập đó cho phép)**:
   - Lấy từ `sfx-kit/celebration` (vỗ tay, pháo giấy), `redeclipse-ambience/ambience`, `barty-motion-graphics/ambience`, `lavender-cc0-sounds/` (nhóm ambience/crowd), fade-in/fade-out mềm `0,6–1,0 giây` khi vào/ra bối cảnh.
3. **Hiệu ứng nhấn kịch tính & chuyển cảnh (Accents & Transitions — khi tập đó cho phép)**:
   - Chuyển địa điểm / nhảy thời gian: `sfx-kit/whooshes`, `sfx-kit/swishes-and-zips`, `barty-motion-graphics/transition`, `soundkit/sfx`.
   - Cú ngoặt / lộ diện nhân vật lớn / căng thẳng: `sfx-kit/cinematic-hits`, `sfx-kit/booms-and-bass`, `sfx-kit/risers-and-fallers`, hoặc nhịp tim (`heartbeat`).
   - Nhạc nền mặc định: 25 bản lặp sạch trong `sounds/soundkit/music-beds/`.
- **Cách tra cứu kho**:
  - Tra cứu nhanh không ghi ra ngoài sandbox bằng Python đọc trực tiếp `D:\sfx-bank\free-sfx-library\CATALOG.csv` (lọc theo `path`, `category`, `duration_s`), sau đó gọi `bank_sfx('sounds/...')` trong `audio.py` (hoặc copy file dùng vào `project/sfx/`). Chỉ dùng hàm tổng hợp `numpy` khi kho không có tiếng phù hợp; **cấm dùng nhiễu trắng thô chưa lọc gây tiếng xè/rè**.

## 3. Cài đặt công cụ
- `pip install sherpa-onnx==1.12.40 numpy soundfile`, `npm i playwright dejavu-fonts-ttf`, Chromium có sẵn hoặc `npx playwright install chromium`, `ffmpeg`.
- Model nhận giọng `project/asr/`: `https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-base.en.tar.bz2`
- **Rhubarb Lip Sync 1.14.0** đặt trong `project/tools/`: `https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v1.14.0/Rhubarb-Lip-Sync-1.14.0-Windows.zip` (hoặc bản theo HĐH).
- Công cụ nào tải hoặc chạy không được thì báo ngay cho người dùng, không tự ý đổi cách làm.

## 3b. Cấu trúc mã & Tiết kiệm token
- `web/engine.js` — lõi render (toon 32 bậc, viền mực, DoF, ánh sáng, `act`/`view`/`viewPath`/`shake`/`setFlash`/`boot`). **Chỉ đọc, không đọc cả file.**
- `web/sets.js` — thư viện `CAST`, `DEFAULT_LIGHT`, các bối cảnh `buildHookRoom/buildLockerRoom/buildStadium/buildDarkBoardroom/buildOffice`. **Chỉ đọc dòng 1–25.** Thêm bối cảnh/nhân vật mới vào đây khi cần, và cập nhật mục lục đầu file.
- `web/main.js` — kịch bản riêng của từng tập (~200 dòng): khai báo `SET`, gọi builder, hàm `state(i,k,d,flag,mth)`, kết thúc bằng `boot(FR, state, {smoothHalfWin:4, flashScenes:[...]})`. Mỗi tập mới chỉ viết lại phần này (lấy tập trước làm mẫu).
- `pipeline.py` — gộp thao tác:
  - `python pipeline.py analyze` → thời lượng, số khung 30fps, các đoạn có tiếng (và chạy `asr.py` nếu có model).
  - `python pipeline.py lipsync <t0> <dur> "<câu thoại>" --out dlg1` → `dlg1.wav` 16 kHz mono + Rhubarb → `dlg1_lips.json`.
  - `python pipeline.py stills 1.5,7.1,...` → `build.py` + ảnh full-HD `stills/sXX.jpg` + **1 tấm lưới `stills/stills_grid.jpg`** để AI tự kiểm tra + **đo màu tự động** (mục 1c).
  - `python pipeline.py colorqa` → đo màu lại `stills/sXX.jpg` có sẵn, chỉ in ảnh lỗi.
  - `python pipeline.py export --workers 4` (chạy nền) → khung hình song song GPU, `audio.py`, ffmpeg 2 lượt, `qa.jpg`, ffprobe.
- Khuyến nghị mở cuộc trò chuyện mới (hoặc `/compact`) cho mỗi tập.

## 4. Quy trình chuẩn (chạy trong `project/`)
1. **Nhận diện giọng (`asr.py`)** → `segs.json`: lấy mốc giây từng câu, sửa lại tên riêng theo kịch bản.
2. **Nhép miệng đoạn thoại**:
   - Tách riêng từng câu thoại nhân vật sang WAV mono 16 kHz: `ffmpeg -y -ss <t0> -t <dur> -i voice.mp3 -ac 1 -ar 16000 -c:a pcm_s16le dlg1.wav`.
   - Chạy `rhubarb -f json -d dlg1.txt -o dlg1_lips.json dlg1.wav`.
3. **Dựng trục thời gian (`build.py`)**:
   - Cập nhật `S` (cảnh & mốc ghim `k`), `C` (phụ đề), `LIPS = [(t0, 'dlg1_lips.json'), ...]`, tổng số khung `round(thời_lượng × 30)`, và các cờ trạng thái (như mốc tháo kính).
   - Chạy `python build.py` → `web/fr.json`, `subs.json`.
4. **Dựng cảnh & diễn xuất (`web/main.js`, `web/cast.js`, `shot.mjs`)**:
   - Lập bảng hồ sơ nhân vật theo mốc thời gian (mục 1b), chọn/tạo đúng biến thể nhân vật trong `web/sets.js`.
   - Cập nhật mốc hồi ức trong `shot.mjs`.
   - Thiết kế bối cảnh, đạo cụ bo cạnh, ánh sáng, góc máy `viewPath()` và cử động `poseSeq()` trong `web/main.js`.
5. **Kiểm tra & Đợi duyệt trước khi xuất full**:
   - Render ảnh thử từng cảnh (`node shot.mjs shots ...`) và render chạy nền **1 đoạn thoại thử ~7 giây** (`node shot.mjs full <f0> <f1> frames_dlg`).
   - Xem kết quả `[colorqa]` và sửa hết lỗi màu trước.
   - Tự xem từng ảnh và bảng khung hình để sửa dứt điểm lỗi: che mặt, phụ đề đè miệng, cắt mép người đang nói, vật thể xuyên nhau. Điểm nào không đạt được như tham chiếu thì nói thẳng.
   - Gửi ảnh thử từng cảnh + clip thoại thử ~7 giây và **đợi người dùng duyệt** rồi mới render toàn bộ video.
6. **Render toàn bộ chạy nền**:
   - Xóa hoặc đổi thư mục `frames` cũ trước khi render cảnh mới (vì `shot.mjs` bỏ qua khung đã tồn tại).
   - Chia tiến trình chạy nền song song (ví dụ 2–4 tiến trình `node shot.mjs full ...`).
7. **Âm thanh (`audio.py`)**:
   - Tra cứu `D:\sfx-bank\free-sfx-library\CATALOG.csv` để chọn các file SFX/BGM thật phù hợp, nạp qua `bank_sfx('sounds/...')` (hoặc copy vào `project/sfx/`), cập nhật số khung và mốc giây theo hành động mới; chạy `python audio.py` → `mix.wav`.
8. **Ghép video 2 lượt (< 30 MB) & Soát lỗi** — ưu tiên `python pipeline.py export` (đã kèm BT.709, mục 1c); lệnh tay dưới đây chỉ để tham khảo:
   - Lượt 1: `ffmpeg -y -framerate 30 -i frames/f%04d.jpg -c:v libx264 -b:v 2550k -pass 1 -pix_fmt yuv420p -an -f null NUL` (trên Linux dùng `/dev/null`).
   - Lượt 2: `ffmpeg -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -c:v libx264 -b:v 2550k -pass 2 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1 -ar 44100 -c:a aac -b:a 160k -shortest out.mp4`
   - Kiểm tra đủ số khung, đúng thời lượng và tạo tấm ảnh tổng `ffmpeg -y -i out.mp4 -vf "fps=1/4,scale=270:-1,tile=5x4" -frames:v 1 qa.jpg` để rà soát lần cuối. Nhắc rõ AI không nghe trực tiếp được và nhờ người dùng nghe kiểm tra lại bản xuất.
