# MyStudySpace

Sổ tay tự học LLM và AI Engineering: bài ngắn, mô phỏng kéo thả, quiz chấm điểm ngay. Trang tĩnh, không cần build.

## Mọi thứ nằm ở đâu

| Cần tìm | Ở đâu |
|---|---|
| Lộ trình, tên các ngày và các bài | `content/course.json` |
| Bài học | `content/day-05/<bài>.md` |
| Câu hỏi, **đáp án** và lời giải thích | `content/day-05/<bài>.quiz.json` |
| Mô phỏng tương tác | `assets/js/widgets.js` |
| Bộ màu | `assets/css/palettes.css` |
| Giao diện | `assets/css/` |
| Tiến độ, điểm, câu tự luận và lịch sử làm bài của bạn | Trong trình duyệt (localStorage). Khi đã kết nối GitHub thì ghi thêm vào repo private khai báo ở `sync.repo` trong `content/course.json` |

## Xem trên máy

```bash
python3 -m http.server
```

Rồi mở <http://localhost:8000>. Mở thẳng file `index.html` sẽ không chạy vì trình duyệt chặn đọc file nội dung.

## Thêm một bài

1. Khai báo bài trong `lessons` của ngày tương ứng, ở `content/course.json`:
   ```json
   { "slug": "agent-loop", "title": "Agent loop", "minutes": 8, "summary": "Một câu tóm tắt." }
   ```
2. Viết `content/day-06/agent-loop.md`. Ngoài Markdown thường và công thức `$...$`, `$$...$$`, có 4 khối riêng:
   ```
   :::key
   Ý chính của bài.
   :::

   :::example
   Ví dụ có con số cụ thể.
   :::

   :::deep Tiêu đề phần đào sâu
   Nội dung ẩn, bấm mới mở. Hợp với code và chứng minh.
   :::

   :::widget gae
   :::
   ```
3. Viết `content/day-06/agent-loop.quiz.json`:
   ```json
   {
     "questions": [
       { "type": "choice", "q": "Câu hỏi?", "options": ["A", "B"], "answer": 1, "explain": "Vì sao." },
       { "type": "number", "q": "2 + 0,5 = ?", "answer": 2.5, "tolerance": 0.01, "explain": "Cách tính." },
       { "type": "essay", "q": "Giải thích...", "sample": "Đáp án mẫu." }
     ]
   }
   ```
   `answer` của câu trắc nghiệm là vị trí trong `options`, tính từ 0. Trang tự xáo thứ tự khi hiện.
4. Kiểm tra: `node scripts/check-content.mjs`

Đạt từ 70% điểm quiz thì bài tự được đánh dấu đã học. Câu sai được gom vào mục Ôn câu sai.

## Thư viện đi kèm

KaTeX, marked, highlight.js và các font Lexend, Be Vietnam Pro, JetBrains Mono nằm sẵn trong `assets/vendor/`, kèm giấy phép.

## Lưu lịch sử lên GitHub

Bấm nút đám mây ở góc phải và làm theo hướng dẫn trong đó. Site ghi hai loại file vào repo private:

- `history/2026-12.json`: từng lần làm bài trong tháng, gồm câu hỏi, câu trả lời, đáp án và điểm.
- `progress.json`: bài đã học và câu trả lời gần nhất.

Mã truy cập chỉ nằm trong trình duyệt đã dán, không có trong repo hay file sao lưu. Hai máy cùng dùng thì dữ liệu được gộp, thao tác sau cùng thắng.
