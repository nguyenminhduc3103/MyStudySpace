:::key
Người khó chấm "câu này 7,3 điểm" nhưng dễ nói "A hay hơn B". Reward Model học từ các cặp so sánh đó để **chấm điểm thay người**.
:::

## Vì sao cần một model chấm điểm?

SFT chỉ dạy bắt chước. Muốn model tiến bộ tiếp, phải có ai đó đọc bài nó viết và nói bài nào tốt. Nhưng trong lúc train, model viết ra vô số câu, không người nào đọc kịp.

Giải pháp: nhờ người đánh giá một số lượng vừa phải, rồi train một model **học gu của họ**. Từ đó model này chấm thay.

## Vì sao so sánh mà không cho điểm?

Nhờ ba người chấm một câu trả lời theo thang 10, bạn có thể nhận về 6, 8 và 9. Họ không hẳn bất đồng, chỉ là mỗi người có thang điểm riêng. Nhưng đưa hai câu và hỏi "câu nào hay hơn?" thì họ dễ đồng ý hơn nhiều.

:::example Ví dụ đời thường
Hỏi "bát phở này mấy điểm?" thì ai cũng ngập ngừng. Hỏi "quán này hay quán kia ngon hơn?" thì trả lời được ngay. Gom đủ nhiều câu so sánh, bạn xếp hạng được cả khu phố.
:::

## Nó học thế nào?

Lấy model SFT, bỏ phần đầu ra chọn từ, thay bằng một đầu ra là **một con số**. Phần thân giữ nguyên nên nó vẫn hiểu ngôn ngữ như cũ.

Mỗi mẫu dữ liệu có hai câu trả lời cho cùng một câu hỏi: câu được chọn (**chosen**) và câu bị loại (**rejected**). Luật rất đơn giản: chấm chosen cao hơn rejected thì phạt nhẹ, chấm ngược lại thì phạt nặng.

:::widget rm-loss
:::

Kéo thử để thấy: khi hai điểm bằng nhau, model đang đoán mò và loss khoảng 0,69. Khoảng cách càng rộng theo hướng đúng thì loss càng gần 0.

## Chỉ khoảng cách mới có nghĩa

Điểm của Reward Model không giống điểm thi. Cặp (1 và 0) với cặp (101 và 100) là **như nhau**, vì đều hơn nhau 1. Một câu được 5 điểm không nói lên điều gì cho tới khi bạn biết câu khác được bao nhiêu.

## Cạm bẫy: reward hacking

Reward Model chỉ là **bản mô phỏng gần đúng** gu của người. Bản mô phỏng nào cũng có lỗ hổng, và khi model bị ép phải lấy điểm cao, nó sẽ tìm ra lỗ hổng đó.

Ví dụ người chấm hay chọn câu dài vì trông kỹ lưỡng. Reward Model học được "dài là tốt". Kết quả là model viết lê thê, điểm vẫn tăng mà người đọc thì chán. Giống học sinh học tủ để qua bài thi chứ không hiểu bài.

Cách giảm bớt: thêm dữ liệu trong đó câu ngắn mà đúng thắng câu dài lan man, thỉnh thoảng tự đọc output thay vì chỉ nhìn điểm, và giữ model không đi quá xa bản gốc. Cách cuối chính là KL penalty ở CP3.

:::deep Công thức, nếu bạn muốn xem
$$\mathcal{L}_{\text{RM}}=-\log\sigma(r_w-r_l)$$

$r_w$ là điểm câu chosen, $r_l$ là điểm câu rejected. Hàm $\sigma$ đổi khoảng cách điểm thành xác suất chosen thắng. Ví dụ $r_w=1{,}2$ và $r_l=-0{,}3$ thì khoảng cách là $1{,}5$, xác suất thắng $0{,}818$, loss $0{,}201$.
:::

:::deep Code PyTorch
```python
r_w = reward_model(chosen_ids)     # [B], đọc scalar ở token cuối
r_l = reward_model(rejected_ids)   # [B]
loss = -F.logsigmoid(r_w - r_l).mean()
```
:::
