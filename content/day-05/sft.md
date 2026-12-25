:::key
Base model chỉ biết **viết tiếp văn bản**. SFT cho nó xem hàng nghìn cặp câu hỏi và câu trả lời mẫu để học cách làm một trợ lý.
:::

## Base model biết gì, thiếu gì?

Sau pre-training, model đã đọc một lượng chữ khổng lồ nên kiến thức không thiếu. Cái nó thiếu là **vai trò**. Nó chỉ được dạy một việc: nhìn đoạn chữ phía trước, đoán chữ tiếp theo.

Bạn hỏi "Thủ đô của Pháp là gì?", nó có thể viết tiếp "Thủ đô của Đức là gì? Thủ đô của Ý là gì?". Với nó, đoạn này trông giống một đề trắc nghiệm trên mạng, và đề thì thường có nhiều câu hỏi liền nhau. Nó không dốt, nó chỉ không biết là bạn đang chờ câu trả lời.

:::example Ví dụ đời thường
Một người đọc hết cả thư viện nhưng chưa đi làm ngày nào. Ngày đầu trực tổng đài, họ biết rất nhiều mà không biết phải chào, trả lời đúng ý rồi dừng. SFT giống tuần đào tạo: ngồi nghe vài nghìn cuộc gọi mẫu rồi làm theo.
:::

## SFT dạy như thế nào?

Cách học không đổi: vẫn đoán token tiếp theo. Chỉ có **tài liệu học** thay đổi, từ văn bản trên mạng sang các cặp câu hỏi và câu trả lời mẫu.

Mỗi token trong câu mẫu là một lần kiểm tra nhỏ. Model gán cho token đúng xác suất cao thì bị phạt ít, gán thấp thì bị phạt nhiều. Mức phạt đó gọi là **loss**. Sau rất nhiều lần chỉnh, model quen với kiểu trả lời trong dữ liệu.

## Công thức và từng tham số

$$\mathcal{L}_{\text{SFT}}=-\frac{1}{|y|}\sum_{t}\log \pi_\theta(y_t\mid x,\,y_{<t})$$

| Ký hiệu | Nghĩa |
|---|---|
| $x$ | Câu hỏi (prompt) |
| $y_t$ | Token đúng ở vị trí t của câu trả lời mẫu |
| $y_{<t}$ | Các token mẫu đứng trước vị trí t |
| $\pi_\theta(\dots)$ | Xác suất model gán cho token đúng. $\theta$ là trọng số đang được chỉnh |
| $\lvert y\rvert$ | Số token của câu trả lời, chia cho nó để lấy trung bình |

Đọc bằng lời: ở mỗi vị trí, xem model tin vào token đúng bao nhiêu, đổi thành mức phạt, rồi lấy trung bình cả câu.

:::example
Câu mẫu có ba token, model gán xác suất 0,9, 0,5 và 0,1. Mức phạt lần lượt là 0,105, 0,693 và 2,303. Loss là trung bình của chúng, khoảng **1,03**. Token mà model gần như không ngờ tới chiếm phần lớn mức phạt.
:::

**Vì sao dùng log?** Vì nó phạt rất nặng khi model chắc chắn mà sai. Xác suất từ 0,9 xuống 0,5 thì phạt tăng 0,6. Từ 0,1 xuống 0,01 thì phạt tăng tới 2,3. Model được thúc sửa chỗ tệ nhất trước.

**Vì sao đưa token mẫu đứng trước, không phải token model tự viết?** Nếu model viết sai từ đầu, mọi vị trí sau sẽ được chấm trên một câu đã hỏng. Dùng câu mẫu thì vị trí nào cũng học được từ ngữ cảnh đúng, và cả câu tính được trong một lượt. Cái giá là model không được tập xử lý khi chính nó lỡ viết sai.

## Vì sao chỉ tính loss trên câu trả lời?

Ta muốn model học **cách trả lời**, không phải học cách đặt câu hỏi thay người dùng. Nên phần câu hỏi được che đi khi chấm: token của nó mang nhãn `-100`, nghĩa là "đừng chấm chỗ này".

Che khi chấm không có nghĩa là giấu đi. Model vẫn **đọc** câu hỏi để biết cần trả lời gì.

:::widget sft-mask
:::

## Dữ liệu ít mà sạch

SFT là bắt chước, nên mẫu xấu cũng được học y như mẫu tốt. Mẫu lan man thì model lan man, mẫu sai thì model nói sai rất tự tin.

Kiến thức nền đã có từ trước, SFT chủ yếu dạy **cách trình bày**. Vì vậy vài nghìn mẫu sạch, nhất quán thường tốt hơn hàng trăm nghìn mẫu lộn xộn.

Cũng đừng cho model học đi học lại quá nhiều lượt. Tập SFT nhỏ, thường chỉ cần khoảng 1 đến 3 lượt. Quá nhiều thì nó **thuộc lòng** câu mẫu: loss trên tập train vẫn giảm, nhưng loss trên phần dữ liệu để riêng bắt đầu tăng. Đó là lúc nên dừng.

## SFT dừng lại ở đâu?

- **Không biết câu nào hay hơn.** Mỗi câu hỏi chỉ có một câu mẫu. Hai câu đều đúng nhưng một câu dễ hiểu hơn thì SFT không có cách nào nói ra điều đó.
- **Không sửa được lỗi của chính mình.** Nó chỉ xem bài của người khác, chưa từng được ai nhận xét bài nó tự viết.

Hai chỗ thiếu này là lý do có các bài tiếp theo.

:::deep Code PyTorch
```python
import torch.nn.functional as F
# logits: [B, T, V]   input_ids: [B, T]
labels = input_ids.clone()
labels[:, :prompt_len] = -100            # bỏ loss trên prompt
shift_logits = logits[:, :-1, :]         # vị trí t dự đoán token t+1
shift_labels = labels[:, 1:]
loss = F.cross_entropy(
    shift_logits.reshape(-1, shift_logits.size(-1)),
    shift_labels.reshape(-1),
    ignore_index=-100)
```
Trong TRL, `SFTTrainer` làm việc này khi bạn dùng chat template và chọn chỉ tính loss trên phần assistant.
:::

Trong code có một chi tiết hay nhầm: đầu ra tại vị trí `t` là dự đoán cho token `t + 1`, nên phải lệch hai dãy đi một vị trí trước khi so.
