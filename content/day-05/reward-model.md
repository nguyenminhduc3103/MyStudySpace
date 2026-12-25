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

## Công thức và từng tham số

$$\mathcal{L}_{\text{RM}}=-\log\sigma(r_w-r_l)$$

| Ký hiệu | Nghĩa |
|---|---|
| $r_w$ | Điểm model chấm cho câu chosen (w là winner, câu thắng) |
| $r_l$ | Điểm cho câu rejected (l là loser, câu thua) |
| $\sigma$ | Hàm sigmoid, đổi khoảng cách điểm thành xác suất từ 0 đến 1 |
| $-\log$ | Đổi xác suất thành mức phạt, giống SFT |

| $r_w-r_l$ | Xác suất chosen thắng | Loss | Ý nghĩa |
|---|---|---|---|
| −2 | 0,12 | 2,13 | Chấm ngược, phạt nặng |
| 0 | 0,50 | 0,69 | Đoán mò |
| 1 | 0,73 | 0,31 | Hơi nghiêng đúng |
| 3 | 0,95 | 0,05 | Rất chắc, gần như hết phạt |

**Vì sao cần sigmoid?** Dữ liệu chỉ nói "A thắng B", không nói thắng bao nhiêu điểm. Sigmoid nối hai thứ đó: khoảng cách điểm càng lớn thì model càng tin A thắng. Từ đó mới so được với lựa chọn của người.

**Vì sao không bắt chosen phải hơn đúng 1 điểm?** Vì có cặp chênh nhau rất rõ, có cặp chỉ nhỉnh hơn một chút. Để model tự học khoảng cách thì hợp lý hơn. Loss cũng tự giảm lực khi cặp đó đã chấm đúng và chắc, dồn sức cho những cặp còn sai.

:::widget rm-loss
:::

Kéo thử để thấy: khi hai điểm bằng nhau, model đang đoán mò và loss khoảng 0,69. Khoảng cách càng rộng theo hướng đúng thì loss càng gần 0.

## Chỉ khoảng cách mới có nghĩa

Điểm của Reward Model không giống điểm thi. Cặp (1 và 0) với cặp (101 và 100) là **như nhau**, vì đều hơn nhau 1. Một câu được 5 điểm không nói lên điều gì cho tới khi bạn biết câu khác được bao nhiêu.

Hệ quả là không nên so điểm của hai câu trả lời cho **hai câu hỏi khác nhau**. Model chỉ được học so trong cùng một câu hỏi. Điểm 3 ở câu hỏi này và điểm 5 ở câu hỏi kia không nói lên câu nào tốt hơn.

## Làm sao biết Reward Model tốt?

Để riêng một số cặp không cho nó học, rồi xem nó chọn giống người bao nhiêu phần trăm. Chọn bừa cũng đúng 50%. Đừng mong 100%, vì chính người chấm cũng thường xuyên không đồng ý với nhau, và nhãn mâu thuẫn thì không model nào học trọn được.

Con số này chưa đủ. Nên thử thêm vài cặp bẫy: câu ngắn mà đúng so với câu dài mà sai, câu thẳng thắn so với câu nịnh. Nếu nó chọn sai ở đây, policy sẽ tìm ra và khai thác đúng chỗ đó.

## Cạm bẫy: reward hacking

Reward Model chỉ là **bản mô phỏng gần đúng** gu của người. Bản mô phỏng nào cũng có lỗ hổng, và khi model bị ép phải lấy điểm cao, nó sẽ tìm ra lỗ hổng đó.

Ví dụ người chấm hay chọn câu dài vì trông kỹ lưỡng. Reward Model học được "dài là tốt". Kết quả là model viết lê thê, điểm vẫn tăng mà người đọc thì chán. Giống học sinh học tủ để qua bài thi chứ không hiểu bài.

Cách giảm bớt: thêm dữ liệu trong đó câu ngắn mà đúng thắng câu dài lan man, thỉnh thoảng tự đọc output thay vì chỉ nhìn điểm, và giữ model không đi quá xa bản gốc. Cách cuối chính là KL penalty ở CP3.

:::deep Code PyTorch
```python
r_w = reward_model(chosen_ids)     # [B], đọc scalar ở token cuối
r_l = reward_model(rejected_ids)   # [B]
loss = -F.logsigmoid(r_w - r_l).mean()
```
:::
