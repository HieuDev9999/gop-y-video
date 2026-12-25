# Góp ý video

Xem video ngay trên máy, ghi chú đúng từng khung hình, rồi đưa ghi chú đó thành marker trong phần mềm dựng. Video không gửi đi đâu.

![Màn hình Góp ý video với video mẫu](docs/man-hinh.jpg)

Trên điện thoại:

<img src="docs/dien-thoai.jpg" width="300" alt="Trên điện thoại">

## Làm được gì

- Khách mở video, bấm N (hoặc nút đỏ) tại chỗ cần nói. Video dừng, khách viết vài chữ hoặc vẽ thẳng lên hình.
- Mỗi ghi chú có timecode, đoạn từ đâu đến đâu, và mức độ: sửa gấp, nên sửa, khen.
- Khách lưu một file `.json` nhỏ, gửi lại qua Zalo hoặc mail. Không phải gửi lại video.
- Người dựng mở file của một hay nhiều người cùng lúc. Ghi chú được gộp, mỗi người một màu chì, tick khi làm xong. Người góp ý gửi bản sửa thì ghi chú cũ được cập nhật, không bị nhân đôi.
- Xuất ra: Premiere Pro (`.xml`), DaVinci Resolve (`.edl`), CapCut và app khác (`.srt`), Excel (`.csv`), danh sách chữ để dán vào chat.
- Tốc độ khung: 23,976, 24, 25, 29,97 DF, 29,97 NDF, 30, 50, 59,94 DF, 59,94 NDF, 60. Với MP4 và MOV, trang đọc fps từ chính file. File khác thì đo khi phát, hoặc bạn tự chọn.
- File góp ý viết cho video có độ dài khác sẽ bị giữ lại và cảnh báo trước khi gộp.
- Giao diện tiếng Việt, có nút chuyển sang tiếng Anh cho khách nước ngoài.

## Dùng ngay

1. Tải file `dist/gop-y-video.html`.
2. Mở bằng Chrome, Edge, Safari hoặc Firefox bản mới. Trang hiện một đoạn phim mẫu để bấm thử.
3. Bấm "Mở video", hoặc thả video vào trang.

Người dựng gửi cho khách hai thứ: file video và file `gop-y-video.html`. Nên gửi video dạng MP4, codec H.264.

Phím tắt: cách để phát hoặc dừng, J K L để chạy lùi, dừng, chạy tới, mũi tên để đi từng khung, Shift và mũi tên để đi một giây, N để ghi chú, O để đặt điểm cuối, 1 2 3 để chọn mức độ.

## Ví dụ

Video 29,97 DF, dài 60 giây. Lan ghi một chỗ sửa gấp ở giây thứ 10 và một lời khen ở giây 12. Minh ghi một đoạn từ giây 12 đến giây 14. Danh sách chữ xuất ra:

```
Góp ý: Phim mẫu.mp4 (29,97 DF fps, 3 ghi chú)

[ ] 00:00:09;29 [Sửa gấp] Lan: Sai số nhà, đúng là 27
[ ] 00:00:11;29 đến 00:00:13;29 [Nên sửa] Minh: Nhạc hơi to
[ ] 00:00:11;29 [Khen] Lan: Đẹp
```

Cùng dữ liệu đó, file cho DaVinci Resolve với timeline bắt đầu ở 01:00:00:00:

```
001  001      V     C        01:00:09;29 01:00:10;00 01:00:09;29 01:00:10;00  
Sai số nhà, đúng là 27 |C:ResolveColorRed |M:Sửa gấp - Lan |D:1
```

Giây thứ 10 hiện là `09;29` chứ không phải `10;00`. Đó là do video chạy 29,97 khung mỗi giây, không phải 30.

## Đưa marker vào phần mềm dựng

- **Premiere Pro**: File > Import, chọn file `.xml`. Bạn sẽ có một sequence chứa video và marker. Khi Premiere hỏi media, trỏ tới video trong máy. Muốn đưa marker sang sequence của bạn, bật Markers > Copy Paste Includes Sequence Markers rồi chép clip và dán.
- **DaVinci Resolve**: trong Media Pool, bấm chuột phải vào timeline, chọn Timelines > Import > Timeline Markers from EDL. Timecode đầu trong ô xuất phải trùng với timeline.
- **CapCut**: nhập file `.srt` như phụ đề. Nhớ xoá lớp phụ đề này trước khi xuất video.

## Giới hạn

- File `.xml` đã được đọc thử bằng thư viện OpenTimelineIO, file `.srt` bằng ffprobe. Chưa thử trực tiếp trong Premiere Pro, DaVinci Resolve và CapCut. Tên menu có thể khác theo phiên bản.
- Trình duyệt chỉ phát được những codec nó hỗ trợ. ProRes, DNxHR thường không phát được. HEVC tuỳ máy. Khi không mở được, trang viết sẵn câu để bạn nhờ người dựng xuất lại.
- Video quay điện thoại hay có tốc độ khung thay đổi. Trang sẽ nhắc, và bạn cần chọn fps của sequence.
- 29,97 và 59,94 được hiểu là drop-frame, trừ khi file MOV ghi rõ là không. Nếu sequence của bạn là NDF, hãy chọn lại.
- Timecode đếm từ đầu file video. Timecode gốc của máy quay không được dùng.
- Resolve giữ một marker mỗi khung. Ghi chú trùng khung được dời sang khung kế tiếp và có báo.
- Hình vẽ chỉ xem được trong trang này, không đi theo marker.
- Nếu người góp ý xoá một ghi chú rồi gửi lại file, ghi chú cũ vẫn còn bên người dựng.
- Premiere không nhập trực tiếp file `.csv`. File đó để theo dõi việc.

## Dữ liệu và riêng tư

Trang không gọi mạng, không có tài khoản, không đếm lượt dùng. Video được đọc thẳng từ máy bạn. Ghi chú đang làm được nhớ trong trình duyệt để lỡ tay đóng thì mở lại còn. File góp ý chứa tên bạn điền, tên và độ dài video, nội dung ghi chú. File này không mã hoá, ai có file đều đọc được.

## Cho người viết code

```
index.html   khung trang
style.css    giao diện
strings.js   toàn bộ chữ, tiếng Việt và tiếng Anh
core.js      timecode, đọc MP4, gộp file, xuất marker, nét chì (không đụng DOM)
scene.js     đoạn phim mẫu 24 giây vẽ bằng SVG
app.js       giao diện và máy phát
lib/         motion.js
test/        kiểm thử, kèm vài file MP4 rất nhỏ tạo bằng ffmpeg
dist/        bản một file để dùng
```

```
npm install
npm test
npm run build
```

Trang không cần thư viện nào khi chạy. `jsdom` chỉ dùng để kiểm thử. Sửa code xong nhớ chạy `npm run build` trước khi chạy test, vì có một test kiểm tra bản `dist`.

## Cách dự án này có thể kiếm tiền

Không có gì bảo đảm sẽ có thu nhập. Giấy phép MIT cho phép người khác sao chép và bán lại. Vài hướng có thể thử:

- Làm bản riêng cho studio: gắn logo, màu, danh sách mức độ và mẫu câu theo quy trình của họ.
- Nhận cài đặt và hướng dẫn quy trình duyệt video cho ê kíp dựng, trường dạy dựng phim.
- Bán một phần bổ sung riêng, ví dụ plugin Premiere hoặc Resolve nhập thẳng file góp ý kèm hình vẽ.
- Nhận viết thêm định dạng xuất cho phần mềm khác theo yêu cầu.

## Giấy phép

Mã nguồn: MIT. Phông chữ Space Grotesk và JetBrains Mono: SIL Open Font License, xem trong thư mục `fonts/`. Đoạn phim mẫu và hình vẽ trong trang được vẽ bằng code, cùng giấy phép MIT.

---

## English

Local video review with frame-accurate notes. The client opens the video in this one HTML page, presses N, types or draws on the frame, and sends back a small `.json` file. The editor merges files from several reviewers and exports markers for Premiere Pro (FCP7 XML), DaVinci Resolve (marker EDL), subtitles (`.srt`), CSV or plain text.

Download `dist/gop-y-video.html` and open it in a current browser. Nothing is uploaded and the page makes no network requests. Use the "English" button for the English interface.

Frame rates: 23.976, 24, 25, 29.97 DF and NDF, 30, 50, 59.94 DF and NDF, 60. For MP4 and MOV the rate is read from the file itself.

Known limits: the XML was checked with OpenTimelineIO and the SRT with ffprobe, but the exports have not been tried inside Premiere Pro, Resolve or CapCut. Playback depends on the codecs your browser supports. Drawings stay in this page and are not part of the exported markers.

MIT licence. Fonts under the SIL Open Font License.
