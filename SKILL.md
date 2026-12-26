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
- **Định dạng (hỗ trợ xuất kép `9:16` + `16:9`, `30 fps`)**:
  - **Bản chính đăng Shorts**: khung dọc `1080×1920` (`9:16`), `30 fps`; render gốc `1350×2400` rồi thu nhỏ (hoặc `1080×1920` trực tiếp ở bộ `puppet25d.js`).
  - **Bản phụ để dành ghép video tổng hợp dài (tùy chọn, không tốn thêm token AI)**: ngay sau khi duyệt xong tập lẻ, chạy thêm 1 lệnh xuất bản ngang `1920×1080` (`16:9`, `30 fps`) dùng chung 100% bối cảnh, nhân vật, nhép miệng và `mix.wav` (có thể cắt bỏ đoạn câu hỏi kết 2–3s ở các tập 1..N-1 để khi nối cả series thành 1 video dài YouTube được liền mạch). Khi dựng bối cảnh phải mở rộng tường/sàn/khán đài đủ rộng sang hai bên để không hở viền ở khung `16:9`.
  - Font chữ trên hình và phụ đề: `DejaVu Sans` / `DejaVu Serif` (nạp sẵn `@font-face` trong `web/index.html`).
- **Màu sắc & Tách nền**:
  - Mỗi bối cảnh chọn **1 tông chính dịu + 1 màu nhấn**; giảm độ bão hòa cam, đỏ, xanh ở nền (`sat ≈ 0.94–0.97`).
  - Nền phía sau đầu nhân vật phải thoáng, sáng dịu và ít chi tiết vụn để đầu nhân vật nổi bật rõ.
  - Áo đấu đội bóng giữ đúng màu thật của CLB; **không logo, không nhà tài trợ**, không gắn chữ *"Fictional story"* trên hình (ghi *"what-if story"* ở mô tả khi đăng).
- **Ánh sáng & Bóng đổ**:
  - Bối cảnh 3D dùng dải toon mềm 32 bậc (không bết đen vùng tối) + viền mực thế giới mảnh nhẹ (`px ≈ 1.35`).
  - Có hướng sáng rõ: vệt nắng xiên qua cửa sổ (`sunBeam`), đèn bàn/đèn thả hắt quầng ấm (`warmPool`).
  - Bóng đổ mềm (`PCFSoftShadowMap`), có bóng tiếp xúc (`cshad`) dưới chân nhân vật, ghế, bàn và đạo cụ.
- **Nhân vật (`web/cast.js` hoặc chuẩn mới `web/puppet25d.js`)**:
  - Giữ tạo hình đầu tròn dễ thương, viền đậm (`#241726`), **có tô khối sáng một bên – tối một bên theo vị trí đèn thật và viền sáng mỏng (`rim light`)**.
  - **Ưu tiên dùng chuẩn 2.5D xương sống (`web/puppet25d.js`) cho cảnh tương tác thật trong không gian 3D**:
    - Khung xương **IK 2 đoạn** cho chân (bàn chân bám sàn cố định, hông di chuyển; khi ngồi thì đùi nằm ngang trên đệm ghế, gối gập dưới gầm bàn) và tay (khuỷu tay mở tự nhiên, tay đặt trên bàn hoặc cầm vật có ngón cái).
    - **Lò xo `240 Hz` tính sẵn theo thời gian `t`** (không phụ thuộc 30fps hay 60fps) cho hông, ngực, đầu, tay, hướng quay thân và hướng quay đầu (đầu luôn dẫn trước thân).
    - **Phép chiếu mặt cầu 360° & thân hình trụ 360°**: mắt, mày, kính, mũi, râu, tóc fade/mái và sọc áo/cà vạt/số áo trượt mượt theo góc xoay `relYaw` (đủ chính diện, 3/4, nghiêng, lưng 3/4), không bật hình hay tràn râu ra sau gáy.
    - **Tách lớp chống đè hình (2 lượt)**: Pass 1 (phòng + ghế + vật đổ bóng vô hình) → Chân & Mông liền nét → Pass 2 (bàn/đạo cụ tiền cảnh nền trong suốt) → Thân + Tay (vai xa cắt sau thân) + Cổ + Đầu → Ánh sáng/khí quyển.
    - **Đổi mặt 1 khung** giấu dưới cú chớp mắt (`blink`); hỗ trợ đủ biểu cảm và khẩu hình Rhubarb `A–H`.
    - Với các cảnh đơn giản dùng `sets.js`/`engine.js` cũ vẫn giữ nguyên tương thích.
- **Nhép miệng (Lip-Sync) & Cử động**:
  - **Chỉ nhép miệng ở lời thoại trực tiếp của nhân vật**; lời kể chuyện (narrator) không nhép, giữ miệng theo biểu cảm.
  - Cắt riêng từng đoạn thoại thành WAV mono `16 kHz`, chạy **Rhubarb Lip Sync 1.14.0** (`rhubarb -f json -d <thoại.txt> -o <lips.json> <thoại.wav>`), cộng mốc bắt đầu đoạn cắt vào `LIPS` trong `build.py` để gán khẩu hình `A–H` vào `FR[f][3]`. Gặp `X` hoặc ngoài đoạn thoại thì dùng miệng theo biểu cảm.
  - Tư thế tay (`down`, `up`, `hold`, `point`, `hip`, `cross`, `chest`, `open`, `wide`, `lean`, `write`, `swing`) đổi theo ý câu nói, chuyển mượt trong `~0,3 giây` (`poseSeq`). Kết hợp gật đầu (`nod`), nghiêng đầu (`tilt`) và nhún người (`bounce`) khi nhấn câu. Không vung tay liên tục; mỗi ý một động tác.
- **Đạo cụ & Bối cảnh 3 lớp (tránh phòng trống đơn điệu)**:
  - Mỗi bối cảnh có **3–5 món đạo cụ kể chuyện chính** (cúp, khung ảnh, đồng hồ, điện thoại bàn, đèn bàn, tách cà phê, bảng chiến thuật, vali...), dựng có bề dày và cạnh bo (`rboxGeo` / `rbx`), không làm hộp phẳng sắc cạnh.
  - **Trang trí môi trường rìa khung (`set dressing`)**: Không lặp lại cùng 1 kiểu tường hộp phẳng giữa các cảnh. Luôn bố trí thêm **3–5 món đồ môi trường đặc trưng theo địa điểm dạt sang 2 bên rìa và hậu cảnh xa** (cửa sổ đón nắng xiên, đèn thả trần, chậu cây, trụ trưng bày/kệ tủ hai bên, cột dây nhung, vòm khán đài mờ...) cộng **1–2 chi tiết tiền cảnh mờ nhẹ (`DoF`) ở góc rìa** để khung `16:9` đầy đặn có chiều sâu mà **vùng nền sau đầu nhân vật ở giữa khung vẫn hoàn toàn thoáng sạch**. Ưu tiên gom các món dùng lại nhiều tập vào `project/web/assets/common/`.
  - **Đồ vật và bối cảnh 3D** Ưu tiên Blender cho phần lớn đồ vật, dụng cụ và cấu trúc bối cảnh nhìn rõ trên hình khi hình khối Three.js lệch phong cách hoặc thiếu chi tiết. Giữ nhân vật 2.5D hiện có. Tận dụng GLB phù hợp đã có và dùng Three.js cho hình đơn giản, hiệu ứng hoặc chữ cần cập nhật.
  - **Phối hợp Claude Code + Blender (kiểm tra có sẵn trước khi tạo)** Trước khi viết prompt gửi Claude Code dựng đồ `[HERO PROP 3D]`, **bắt buộc quét toàn bộ thư mục `project/web/assets/`** (`common/`, `sets/`, các thư mục tập cũ). **Báo cáo rõ 2 danh sách** cho người dùng: (1) vật thể **đã có sẵn** (ghi rõ đường dẫn `.glb` để tái sử dụng, **tuyệt đối không dựng lại**), và (2) vật thể **chưa có** thực sự cần dựng mới. Chỉ lập prompt Blender (kích thước, trục, vị trí, vật liệu, phần chuyển động, đường dẫn xuất) cho nhóm chưa có; nếu tất cả đã có sẵn thì báo cáo rồi dựng cảnh luôn. Dùng Claude qua công cụ hoặc CLI nếu có và được phép; nếu chưa có kết nối, đưa prompt cho người dùng. Chỉ gửi dữ liệu dự án ra ngoài trong phạm vi được cho phép.
  - Lưu nguồn và script dựng trong `project/blender/`, GLB và `manifest.json` trong thư mục tài nguyên riêng của tập dưới `project/web/assets/`. Ghi vị trí, kích thước theo trục Three.js, pivot, tên node, vật thể cũ cần ẩn và các mặt chữ. Ưu tiên mỗi GLB dưới 2 MB, gốc ở tâm đáy khi phù hợp, không logo hoặc nhà tài trợ.
  - Khi tích hợp, nạp bằng `GLTFLoader` cùng phiên bản Three.js. Giữ màu, texture, độ trong suốt và cường độ phát sáng của vật liệu. Với kính trong suốt, kiểm tra `transparent`, `opacity`, `depthWrite=false` và bỏ viền mực trên kính. Ẩn hình thay thế cũ để tránh trùng vật thể.
  - Xen kẽ góc cao, thấp, chéo; đặt vật tiền cảnh hơi mờ (`DoF`) ở rìa khung tạo chiều sâu.
  - Trong cùng bối cảnh dùng `viewPath()` hoặc đường cong **Catmull-Rom (`CAM_KEYS`)** lia/vòng máy chậm, liền mạch, **không cắt** (chỉ cắt khi đổi địa điểm). Không chớp trắng giữa các góc máy. **Không rung máy liên tục** — chỉ thêm 1 cú rung nhẹ ngắn lúc có va chạm vật lý (ngồi phịch, đập bàn, sút bóng).
  - **Khung hình & Phụ đề**: Người đang nói (kể cả khi dang rộng hai tay `wide`) phải nằm trọn trong khung, không bị cắt ở mép và hai nhân vật không đè/che khuất nhau khi máy quay vòng. Phụ đề tiếng Anh đặt theo tỷ lệ chiều cao **`72–76% × H`** (tránh vùng `20%` dưới cùng bị giao diện Shorts che, khớp cả `9:16` lẫn `16:9`), từ đang đọc tô vàng (`#ffd93b`), tuyệt đối không che miệng hay mặt.
  - **Đoạn hồi ức**: Xám xanh, tối viền, hạt phim, chuyển vào/ra mềm `0,4 giây`.
  - **Câu hỏi kết & Hoạt ảnh bấm Like / Subscribe (`project/web/endcard.js`)**: chừa **2–3 giây cuối** (mặc định `2,5 giây`) đặt câu hỏi kết (`YES/NO` hoặc `A/B` tô vàng `#ffd93b`, viền tối `#241726`) kèm **hoạt ảnh bàn tay hoạt hình lướt bấm nút `LIKE` rồi bấm `SUBSCRIBE` + chuông vàng rung lắc** và dòng tập tiếp theo **đè lên cảnh cuối (làm tối nhẹ nền cảnh, giữ nhạc nền)**, nằm gọn trong vùng an toàn `36–63%` chiều cao (tránh `20%` dưới cùng và mép phải bị giao diện Shorts che). Chỉ dùng nền đen `#000000` + im lặng khi kịch bản từng tập yêu cầu riêng. Tính thời lượng này vào tổng số khung trong `build.py`.

## 1b. Bám sát người thật theo dòng thời gian & Phân cấp tạo hình
- **Phân cấp nhân vật để tiết kiệm token và giữ trọng tâm:**
  - **Nhân vật chính / nổi tiếng** (Messi, Ronaldo, HLV, chủ tịch lớn...): chăm chút tạo hình nhận diện giống ngoài đời theo đúng mốc thời gian (kiểu tóc đặc trưng, râu, kính, màu da, số áo, vóc dáng).
  - **Nhân vật phụ / quần chúng** (tuyển trạch viên, phóng viên, đồng đội nền, khán giả, trọng tài...): **dùng chung 1 khung chuẩn** trong `web/puppet25d.js` (hoặc `cast.js`), chỉ đổi nhẹ `scale` (chiều cao/kích thước), màu áo và kiểu tóc cơ bản cho khác nhau — không mất công thiết kế riêng từng người.
Nhân vật chính là người thật (cầu thủ, HLV, chủ tịch...) phải khớp với **đúng mốc thời gian** của cảnh đang kể.
1. **Mốc thời gian từng cảnh**: mỗi cảnh trong `build.py`/`web/main.js` ghi chú năm hoặc mùa giải (vd. `// 2009-10`). Cảnh hồi ức, hiện tại và tương lai (sau trùng sinh) phải tách mốc rõ.
2. **Hồ sơ nhân vật theo mốc** — kiểm tra từng nhân vật xuất hiện:
   - Tuổi / vóc dáng (trẻ, đỉnh cao, cuối sự nghiệp).
   - Kiểu tóc, màu tóc, râu, kính; màu da giữ nhất quán.
   - CLB / đội tuyển, màu áo, **danh sách đội trong bảng xếp hạng** và **số áo đúng mùa đó** (vd. Ronaldo ở Real Madrid: số `9` mùa 2009-10, số `7` từ 2010-11).
   - Đồng đội, HLV, chủ tịch có mặt thật ở thời điểm đó; không ghép người chưa đến hoặc đã rời CLB.
3. **Phân biệt thật & hư cấu**: chỉ **chi tiết "what-if" chính của tập** (vd. Messi gia nhập Real Madrid) và hệ quả trực tiếp của nó được phép khác đời thật. Mọi chi tiết còn lại phải đúng thực tế của mốc đó. Ghi rõ các điểm hư cấu ở đầu `web/main.js`.
4. **Biến thể theo năm trong `web/sets.js`**: khi một người xuất hiện ở nhiều giai đoạn, tạo biến thể riêng (`CR_2009`, `CR_2016`, `MESSI_KID`, `MESSI_2015`...) thay vì sửa đè bản dùng chung; cập nhật mục lục dòng 1–25 kèm mốc năm của từng biến thể.
5. **Kiểm tra trước khi dựng**: đối chiếu nguồn công khai (Wikipedia, Transfermarkt) cho tuổi, CLB, số áo, ngoại hình theo mốc. Lập bảng ngắn `nhân vật | mốc | CLB/số áo | ngoại hình | thật/hư cấu` gửi người dùng cùng ảnh thử, **nói thẳng các điểm chưa chắc chắn** thay vì tự đoán.
6. **Giới hạn**: không bôi nhọ, không gán phát ngôn xúc phạm cho người thật; hình hoạt hình cách điệu, không cố vẽ chân dung giống thật; áo đấu vẫn **không logo, không nhà tài trợ**.

## 1c. Quy chuẩn màu sắc
### Nguyên tắc cốt lõi & Ánh sáng môi trường hắt thật (`light_presets.js` + `puppet25d.js`)
- **Mặt nhân vật là vùng nổi nhất khung hình**; mọi thứ khác lùi lại.
- **Dùng bộ 5 preset chuẩn `colorqa` trong `project/web/light_presets.js`**: `WARM_OFFICE` (`mean Y ≈ 0,50`), `MODERN_BRIGHT` (`0,52`), `SUNNY_PITCH` (`0,55`), `GOLD_TRIUMPH` (`0,54`) cho **70–80% thời lượng tập**; chỉ dùng **`DARK_CLIMAX`** (`mean Y ≈ 0,30`, `p1 ≥ 22/255`) cho **tối đa 1 cảnh buồn, cú sốc hoặc phản diện**.
- **Ánh sáng môi trường hắt thật lên nhân vật 2.5D (`envLight`)**: Bắt buộc truyền `envLight` (`ENV_LIGHTS.*`) cho nhân vật trong `puppet25d.js` để đầu, thân và tay nhận đủ 4 lớp sáng thật: vùng sáng theo vị trí đèn 3D (`keyPos`/`keyCol`), mảng tối cel-shaded (`shadInt ≈ 0,16–0,22`), viền sáng động xoay theo góc đèn (`directional rim light`), và ánh hắt màu từ đạo cụ xung quanh (`bounceLights`: nắng cửa sổ, ánh màn hình, đèn pha, ánh chia phe trái–phải).
- **Ánh sáng biết diễn & chiều sâu 3 lớp**: Mỗi cảnh có ít nhất 1 chuyển biến ánh sáng khớp bước ngoặt (`pulseLight` chớp đỏ cảnh báo, `surgeLight` bừng nắng khi vỡ kính/lật kèo, chia màu 2 phe), kèm nguồn sáng thấy được (`sunBeam` / `warmPool`) + `fog` hậu cảnh + chi tiết tiền cảnh mờ góc (`DoF`).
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

## 1d. Chuyển động, xuất hiện khớp giọng đọc & biểu cảm sinh động

- **Xuất hiện vật thể & nhân vật khớp đúng từ khóa giọng đọc (`subs.json`)**:
  - **Không bày sẵn toàn bộ nhân vật và đạo cụ đứng im từ đầu cảnh.** Khi giọng đọc nhắc tới tên cầu thủ, con số kỷ lục, cúp, bóng hay đạo cụ nào thì cho đối tượng đó **xuất hiện/biến đổi đúng mốc giây của từ khóa** (ví dụ: rơi đáp từ trên xuống kèm lò xo `240 Hz` squash-stretch + vòng sáng dưới chân, xếp chồng/dâng sóng từ đáy lên đỉnh, cuộn số odometer trên bảng, bật sáng viền bậc thang theo bước chân, hay nổ vỡ/lộ bảng mới).
  - Mỗi cú xuất hiện hoặc tương tác chính ghim kèm 1 âm thanh foley nhẹ từ kho `D:\sfx-bank\free-sfx-library` cho đồng bộ hình–tiếng.
- **Biểu cảm & ngôn ngữ cơ thể đổi liên tục theo ý câu nói**:
  - **Không để nhân vật đứng 1 tư thế chống nạnh cùng 1 nét mặt `line` suốt cả cảnh.** Đổi biểu cảm đúng tâm trạng từng câu (`smirk`, `smile`, `cheer`, `frown`, `grit`, `surprise` + `wide: true`, `sweat: true`, nhướng 1 bên mày `browL`/`browR`) và **giấu mọi cú đổi mặt dưới chớp mắt 1 khung (`periodicBlink` tại mốc đổi)**.
  - Kết hợp cử chỉ tay IK (`handL`, `handR`) và trọng tâm lò xo `240 Hz` (`hipDy`, `lean`, `yaw`, `hyaw`) theo hành động thật: chỉ vào màn hình/đạo cụ đang nói, khoanh tay thách thức, bung tay ăn mừng, giật mình nghiêng người khi có cú ngoặt.
- **Chuyển động tay chân 3 pha ăn khớp thân & 4 quy tắc chống chồng chéo (`roster.js` + `puppet25d.js`)**:
  - Không dùng `lerp` thẳng làm tay bị đơ hay quẹt xuyên vật thể; dùng **`arcReach(from, to, u, liftY)`** và **`slamMotion(...)`** (lấy đà ngược → vung theo cung → nhún hông `hipDy` + đổ thân `lean` + xoay vai `yaw` ăn nhịp theo tay).
  - **4 quy tắc Zero-Overlap bắt buộc**: (1) tầm với IK thật `0,24–0,42m` (`≤ 88%` chiều dài tay `0,48m`) để chạm đúng điểm cầm vật 3D; (2) tay giơ cao luôn đặt ngoài vành đầu tối thiểu `≥ 0,40m` tính từ tâm đầu (`headR ≈ 0,26m`) để đầu không che tay; (3) đặt lệch trục `±0,22–0,30m` với đạo cụ 3D cao trên bàn để thân áo 2D không đè lên vật 3D; (4) tách 3 lớp chiều sâu (`backArms → Thân → midArms → Đầu → fgArms`) và giãn cách giữa 2 nhân vật `≥ 0,72m`.
- **Vật thể sống động — Độ nảy, Hiệu ứng tiếp xúc & Phản ứng dây chuyền (`project/web/prop_fx.js`)**:
  - Không bật `visible` đột ngột hay dừng cứng: dùng **`applyPopSquash`** / **`dropBounce`** (`240 Hz` nén–giãn `squash & stretch` lúc chạm bề mặt).
  - Gắn **Contact FX** đúng chất liệu: bóng tiếp xúc động co giãn theo độ cao (`updateContactShadow`), vòng sóng tiếp xúc (`makeContactRing`), bụi giấy/tia mực/mảnh kính/bụi cỏ, và **phản ứng dây chuyền (`secondaryRecoil`)** làm các đồ nhỏ cạnh đó trên bàn nảy rung nhẹ 1 nhịp khi có va chạm mạnh.
- Rà các đoạn đứng hình khoảng 1–2 giây trở lên; **chạy bước đo tự động** (`ffmpeg -vf freezedetect=n=-60dB:d=1.2` hoặc so sánh khung) và xem kết quả trước khi xuất. Nếu cảnh chưa có lý do để giữ hình, thêm chuyển động theo ý câu chuyện như nhìn, chớp mắt, chuyển trọng tâm, cầm hoặc đặt đồ, đèn quay, nước nhỏ giọt hay biểu đồ hiện dần.

## 1e. Giữ chân người xem (Camera có lực, Hiệu ứng nhấn giọng & Micro-Beat)
- **Diễn xuất phản ứng & Micro-Beat mỗi `2–3 giây`**: Nhân vật không chỉ đứng nhìn giữa hai hành động lớn; luôn có phản ứng nhỏ khớp vế câu (liếc mắt, đổi biểu cảm dưới chớp mắt, siết tay, thẻ bật lò xo) và cứ `10–15 giây` có 1 khoảnh khắc/gag thị giác rõ rệt.
- **Đa dạng 3 cỡ cảnh & Camera có lực (`snapZoom` trong `roster.js`)**: Xoay vòng Toàn → Trung → **Cận mặt/đạo cụ mỗi `8–10 giây`**. Dùng **đẩy máy nhanh `0,25–0,45 giây` + đổi `FOV` (`44° → 32°`)** rồi **dừng máy gọn `0,4–0,8 giây`** để cú nhấn có lực; kết hợp góc thấp, góc cao, góc qua vai và nghiêng nhẹ `3–5°` ở cú sốc.
- **Hiệu ứng nhấn khớp lời đọc (`project/web/fx_overlay.js`)**: Khai báo gọn mảng mốc giây để gọi `drawImpactBurst` (tia tốc độ truyện tranh `0,30–0,45s` + chớp viền sáng 1 nhịp `alpha ≤ 0,18`) đúng từ chốt, và `drawTensionVignette` (co tối 4 góc) ở câu thì thầm `[whispers]` / đe dọa.
- Phối hợp chuyển động chính với phản ứng và điểm dừng. Dùng `viewPath()` khi máy quay giúp dẫn mắt, giữ chữ và biểu đồ đủ lâu để đọc. Tránh lặp cùng một động tác, rung máy hoặc lia máy liên tục chỉ để lấp thời gian. Khoảng giữ hình có chủ đích và thẻ kết được phép.
- Kiểm tra chân bám sàn, đầu gối và bàn giày khi đi/ngồi. Đặt ghế và dụng cụ đúng chiều sâu, chừa lối đi. Với nhân vật vẽ lớp 2.5D, kiểm tra thứ tự che khuất giữa chân, ghế, bàn và đồ tiền cảnh ở góc máy thực tế.
- Xem lưới ảnh ở cả tỷ lệ cần xuất, mở khung riêng khi nghi có lỗi. Kiểm tra thêm vài khung liên tiếp tại lúc ngồi, bước đi, quay người, cầm đồ và va chạm. Nếu có clip thử, xem chuyển động để phát hiện trượt chân, nhảy tư thế, xuyên vật thể hoặc phụ đề che mặt.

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

### 2.3. Quy tắc chọn & xử lý nguồn âm (`project/sfx_presets.py`)
- **Dùng combo đóng gói sẵn `AudioMixer` trong `project/sfx_presets.py`**: Gom sẵn các tổ hợp CC0 đã kiểm chứng (`hit_stamp`, `hit_table_slam`, `hit_metal_banish`, `hit_glass_shatter`, `hit_betrayal`, `whisper_heartbeat`, `rule_snap`, `set_music_acts`) để mỗi tập chỉ cần ~30–40 dòng `audio.py`, tiết kiệm token tra cứu.
- **Cấu trúc 3 nhịp cho mỗi câu chốt (`Setup → Breath → Hit`)**: tiếng dẫn (`riser`/vung áo/rạn kính `0,6–1,2s` trước) → ngắt nhạc ngắn `0,15–0,35s` → chồng 2–3 lớp CC0 thật (`foley` sắc nét + lực trầm `impact`/`boom`/`braam`, mức `0,20–0,35 × pk`).
- **Mật độ Micro-Foley dày (`1,5–2,5s` có 1 chi tiết sống)**: lật giấy, kéo ghế, sột soạt áo, nhịp tim dưới câu thì thầm, bước chân. Hạn chế tự tạo bằng `numpy`; **cấm dùng nhiễu trắng thô**.
- **Cung nhạc 3–4 hồi theo cảm xúc**: Đổi bản/tông nhạc trong `music-beds` theo cao trào (mở đầu căng → đối đầu → bùng nổ/phản diện → chốt) thay vì chạy đều 1 bài suốt tập; luôn giữ thấp hơn giọng `≥ 18 dB` và tuân thủ yêu cầu bật/tắt của từng tập.
- **Kết thúc video gọn gàng**: giữ nhạc nền ở đoạn thẻ kết đè cảnh cuối, chỉ fade-out / tắt âm ở **vài khung cuối cùng** (chỉ cắt im lặng sớm hơn khi tập đó yêu cầu thẻ kết nền đen im lặng riêng).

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

### 2.6. Kiểm tra âm thanh trong bản xuất

- Ghim tiếng động theo hành động nhìn thấy, chọn mức âm đủ rõ trên loa điện thoại. Với tiếng nhẹ như đồng xu, nước, giấy và bước chân, kiểm tra riêng đoạn có lời đọc để tránh bị lấn.
- Sau khi sửa cảnh hoặc âm thanh, tạo lại bản trộn phù hợp và xác nhận đường dẫn, thời điểm cập nhật, thời lượng trước khi xuất. Khi dùng lại bản trộn, kiểm tra nó chứa đúng hiệu ứng và đúng phiên bản.
- Kiểm tra luồng âm thanh của MP4 bằng `ffprobe`, đo mức âm và đối chiếu các mốc hiệu ứng với hình. Sau khi tạo `mix.wav`, **AI dùng `read_file` nghe nhanh 2–3 đoạn điểm nóng (5–8 giây) hoặc 1 lượt `mix.wav`** để kiểm duyệt cảm xúc, nhịp lặng và độ rõ giọng (tiết kiệm token, không nghe từng file SFX lẻ), rồi gửi người dùng nghe kiểm lại trên loa điện thoại.
- Giữ giọng đọc rõ, tránh tiếng vỡ và đỉnh quá lớn. Xuất cả hai tỷ lệ từ cùng bản trộn đã kiểm tra khi xuất bản ngang.

## 3. Cài đặt công cụ
- `pip install sherpa-onnx==1.12.40 numpy soundfile`, `npm i playwright dejavu-fonts-ttf`, Chromium có sẵn hoặc `npx playwright install chromium`, `ffmpeg`.
- Model nhận giọng `project/asr/`: `https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-base.en.tar.bz2`
- **Rhubarb Lip Sync 1.14.0** đặt trong `project/tools/`: `https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v1.14.0/Rhubarb-Lip-Sync-1.14.0-Windows.zip` (hoặc bản theo HĐH).
- Công cụ nào tải hoặc chạy không được thì báo ngay cho người dùng, không tự ý đổi cách làm.

## 3b. Cấu trúc mã dùng chung & Tiết kiệm token (xem chi tiết `project/STRUCTURE.md`)
- **Khu lõi & nhân vật dùng chung (`project/web/`)**:
  - `web/engine.js`, `web/toon.js`, `web/paint.js`, `web/lib/` — chỉ giữ **1 bản duy nhất** ở `project/web/` (không copy sang từng tập). **Không đọc cả file `engine.js`.**
  - `web/puppet25d.js` + `web/characters/hair_and_faces.js` + `web/characters/roster.js` — bộ nhân vật 2.5D xương sống dùng chung (`ROSTER.*`, `buildStandingPuppet`, `buildSeatedPuppet`, `arcReach`, `slamMotion`, `snapZoom`, `periodicBlink`, ánh sáng môi trường `envLight`). Nhân vật đã có sẵn chỉ cần `import` lại; thêm nhân vật/tóc/áo đấu mới thì bổ sung thẳng vào `project/web/characters/` để các tập sau tái sử dụng.
  - `web/light_presets.js`, `web/fx_overlay.js`, `web/prop_fx.js`, `project/sfx_presets.py` — 4 file lõi dùng chung cho preset ánh sáng `colorqa`, hiệu ứng nhấn giọng & thẻ kết đè cảnh, độ nảy/tiếp xúc vật thể 3D và combo âm thanh CC0 (không copy vào thư mục tập).
  - `web/sets.js` — thư viện bối cảnh cũ. **Chỉ đọc dòng 1–25.**
- **Khu đồ vật 3D dùng chung (`project/web/assets/`)**:
  - `web/assets/common/`: đồ `.glb` tái sử dụng nhiều tập (`world_cup_trophy.glb`, `counter_podium.glb`, `coin.glb`, `champagne_bottle.glb`...).
  - `web/assets/<ten_tap>/`: chỉ lưu `.glb` + `manifest.json` của riêng tập đó (không giữ ảnh preview `.png` hay `.blend1` thừa).
- **Khu từng tập siêu gọn (`project/episodes/<ten_tap>/`, ~1 MB mã nguồn + `voice.mp3`)**:
  - Chỉ chứa file riêng của tập: `voice.mp3`, `<ten_tap>_config.json`, `build.py`, `audio.py`, `shot.mjs` (HTTP server tự fallback từ `episodes/<ten_tap>/web/` về `project/web/`), `web/main.js`, `web/fr.json`. Không nhân bản `asr/`, `web/lib/`, `engine.js`, `assets/` vào thư mục tập.
- **Pipeline dùng chung (`project/pipeline.py`, tự động xóa `frames/` sau khi xuất xong `.mp4`)**:
  - `python project/pipeline.py --ep <ten_tap> analyze` → thời lượng, số khung 30fps, các đoạn có tiếng (dùng chung `project/asr/`).
  - `python project/pipeline.py --ep <ten_tap> lipsync <t0> <dur> "<câu thoại>" --out dlg1` → `dlg1.wav` + Rhubarb từ `project/tools/`.
  - `python project/pipeline.py --ep <ten_tap> stills 1.5,7.1,...` → `build.py` + ảnh full-HD `stills/sXX.jpg` + `stills/stills_grid.jpg` + `colorqa`.
  - `python project/pipeline.py --ep <ten_tap> export --workers 4` (và `--aspect 16:9`) → render song song GPU, `audio.py`, ffmpeg 2 lượt BT.709, **tự động xóa `frames/` tạm**, tạo `qa.jpg` + `ffprobe`.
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
   - Thiết kế bối cảnh, đạo cụ, ánh sáng, góc máy `viewPath()` và cử động `poseSeq()` trong `web/main.js`. Áp dụng mục 1d và quy trình Blender khi phù hợp.
5. **Kiểm tra & Đợi duyệt trước khi xuất full**:
   - Render ảnh thử từng cảnh (`node shot.mjs shots ...`). Clip chuyển động hoặc thoại thử khoảng 7 giây là tùy chọn khi người dùng yêu cầu hoặc cần kiểm tra lỗi.
   - Xem kết quả `[colorqa]` và sửa hết lỗi màu trước.
   - Tự xem từng ảnh và bảng khung hình để sửa dứt điểm lỗi: che mặt, phụ đề đè miệng, cắt mép người đang nói, vật thể xuyên nhau. Điểm nào không đạt được như tham chiếu thì nói thẳng.
   - Kiểm tra chuyển động và thứ tự che khuất theo mục 1d. Gửi ảnh thử từng cảnh và **đợi người dùng duyệt ảnh** rồi render toàn bộ video. Không cần người dùng duyệt clip chuyển động trước khi render.
6. **Render toàn bộ chạy nền**:
   - Xóa hoặc đổi thư mục `frames` cũ trước khi render cảnh mới (vì `shot.mjs` bỏ qua khung đã tồn tại).
   - Chia tiến trình chạy nền song song (ví dụ 2–4 tiến trình `node shot.mjs full ...`).
7. **Âm thanh (`audio.py`)**:
   - Tra cứu `D:\sfx-bank\free-sfx-library\CATALOG.csv` để chọn các file SFX/BGM thật phù hợp, nạp qua `bank_sfx('sounds/...')` hoặc copy vào `project/sfx/`. Cập nhật mốc theo hành động mới, tạo bản trộn và kiểm tra theo mục 2.6 trước khi xuất.
8. **Ghép video 2 lượt (< 30 MB) & Soát lỗi** — ưu tiên `python pipeline.py export` (đã kèm BT.709, mục 1c); lệnh tay dưới đây chỉ để tham khảo:
   - Lượt 1: `ffmpeg -y -framerate 30 -i frames/f%04d.jpg -c:v libx264 -b:v 2550k -pass 1 -pix_fmt yuv420p -an -f null NUL` (trên Linux dùng `/dev/null`).
   - Lượt 2: `ffmpeg -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -c:v libx264 -b:v 2550k -pass 2 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1 -ar 44100 -c:a aac -b:a 160k -shortest out.mp4`
   - Kiểm tra đủ số khung, đúng thời lượng, chạy `freezedetect` (`ffmpeg -i out.mp4 -vf "freezedetect=n=0.003:d=1.2" -f null -`) và tạo tấm ảnh tổng `ffmpeg -y -i out.mp4 -vf "fps=1/4,scale=270:-1,tile=5x4" -frames:v 1 qa.jpg` để rà soát lần cuối. Kiểm tra âm thanh theo mục 2.6 và nhờ người dùng nghe lại khi cần.

## 5. Soát trước khi xuất full (Checklist bắt buộc)
1. **Hình ảnh & Bố cục (`stills_grid.jpg` 9:16 + 16:9)**: `colorqa` đạt `0` lỗi; không che mặt, không cắt mép người đang nói, không xuyên vật thể, không bị đầu che tay; phụ đề ở `72–76% × H` không đè miệng hay lấn `20%` đáy.
2. **Nhịp giữ chân & Vật thể sống động**: Có cận cảnh mỗi `~8–10s`, hiệu ứng nhấn khớp từ khóa, ánh sáng môi trường hắt rõ lên nhân vật (`envLight`), vật thể có độ nảy & hiệu ứng tiếp xúc, không đứng hình bất thường quá `1,2s` (đo bằng `freezedetect`).
3. **Thẻ kết**: Nằm trong vùng `36–63% × H`, mặc định đè lên cảnh cuối làm tối nhẹ và giữ nhạc nền (trừ khi kịch bản yêu cầu nền đen riêng).
4. **Âm thanh (`mix.wav`)**: Nhạc nền đổi theo cung cảm xúc thấp hơn giọng `≥ 18 dB`, đủ micro-foley và nhịp lặng trước câu chốt; AI đã tự nghe kiểm các đoạn điểm nóng.
5. **Gửi duyệt & Clip thử tiết kiệm token**: Gửi bộ ảnh thử full-HD + **bảng đối chiếu số liệu** (mốc thời gian, `mean Y`, `p1`, `colorqa`, mức `dB` nhạc/giọng) kèm **1 clip thử có tiếng `8–10 giây` (`preview_10s.mp4`, đoạn cao trào nhất)** để người dùng tự mở xem–nghe trực tiếp (**AI không đọc lại file `.mp4` này để tiết kiệm token**), đợi duyệt rồi mới render full.
