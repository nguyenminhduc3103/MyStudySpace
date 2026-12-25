:::key
Câu tốt hơn kỳ vọng thì **tăng** xác suất các token của nó, kém hơn thì **giảm**.
:::

## Ý tưởng chỉ có vậy

Cho model viết vài câu trả lời, chấm điểm từng câu. Câu nào điểm tốt thì chỉnh để lần sau **dễ viết ra câu như thế hơn**. Câu nào kém thì chỉnh ngược lại. Lặp lại nhiều lần, thói quen tốt dần chiếm chỗ.

:::example Ví dụ đời thường
Bạn thử ba đường đi làm. Đường nào nhanh thì tuần sau đi nhiều hơn, đường nào kẹt thì bớt đi. Không ai chỉ cho bạn đường tối ưu, bạn chỉ dồn dần về cái hiệu quả.
:::

## Giống SFT tới bất ngờ

SFT nói: "đây là câu mẫu, hãy tăng xác suất của nó". Policy gradient cũng tăng xác suất như vậy, nhưng khác hai chỗ:

- Câu đó do **chính model viết ra**, không phải người viết.
- Mức tăng được **nhân với phần thưởng**. Thưởng lớn thì tăng mạnh, thưởng âm thì thành giảm.

Có thể coi SFT là trường hợp mọi câu mẫu đều được thưởng 1 điểm.

## Công thức và từng tham số

$$\nabla_\theta J=\mathbb{E}\Big[\sum_t \nabla_\theta\log\pi_\theta(y_t\mid s_t)\cdot (R-b)\Big]$$

| Ký hiệu | Nghĩa |
|---|---|
| $\nabla_\theta J$ | Hướng chỉnh trọng số để điểm trung bình tăng |
| $\nabla_\theta\log\pi_\theta(y_t\mid s_t)$ | Hướng làm token $y_t$ **dễ xuất hiện hơn** |
| $R$ | Điểm của cả câu |
| $b$ | Baseline, mức điểm kỳ vọng |
| $R-b$ | Đi theo hướng đó hay đi ngược lại, và mạnh cỡ nào |

Phần đầu là **tay lái**, phần $(R-b)$ là **chân ga**, và âm thì thành số lùi.

:::example
Có ba token để chọn với xác suất 0,5, 0,3 và 0,2. Policy chọn token thứ hai.

Nếu $R-b=+1$, sau một bước (cỡ bước 1), xác suất thành khoảng **0,28, 0,56, 0,15**. Token được chọn tăng mạnh, hai token kia nhường chỗ.

Nếu $R-b=-1$, xác suất thành khoảng **0,68, 0,12, 0,20**. Token được chọn tụt xuống.
:::

**Vì sao các token khác cũng đổi?** Tổng xác suất luôn bằng 1. Một token tăng thì những token còn lại phải giảm.

**Vì sao không tính gradient thẳng qua điểm số?** Vì giữa model và điểm số có một bước **chọn token**. Chọn là chọn, không có "chọn nhích thêm 0,01 về phía token khác", nên gradient không đi xuyên qua được. Policy gradient đi vòng: không hỏi "đổi câu chữ thì điểm đổi ra sao", mà hỏi "đổi **xác suất viết ra câu này** thì điểm trung bình đổi ra sao". Vì thế Reward Model có thể là hộp đen, kể cả một bộ unit test.

## Vì sao cần baseline?

Giả sử ba câu được 6, 7 và 8 điểm. Nếu dùng thẳng điểm số, cả ba đều dương nên cả ba đều được đẩy lên, kể cả câu kém nhất. Model nhận thông điệp mơ hồ: "câu nào cũng tốt, chỉ là tốt hơn kém nhau một chút".

Giờ trừ đi mức trung bình là 7. Ba con số thành −1, 0 và +1. Thông điệp rõ hẳn: câu đầu bớt lại, câu giữa để yên, câu cuối làm nhiều hơn.

Con số đem trừ gọi là **baseline**, tức mức điểm bạn kỳ vọng. Được 8 điểm là tin vui nếu bạn thường được 5, và là tin buồn nếu bạn thường được 10. Điểm chỉ có nghĩa khi đặt cạnh kỳ vọng.

:::widget baseline
:::

**Vì sao điều này giúp học ổn định hơn?** Mỗi lần ta chỉ viết được vài câu, không phải mọi câu có thể. Nếu tín hiệu lúc nào cũng dương và lớn, câu nào tình cờ được viết ra cũng được đẩy mạnh, nên hướng đi phụ thuộc nhiều vào may rủi. Trừ kỳ vọng đi thì tín hiệu nhỏ lại, và phần còn lại đúng là phần đáng học. Độ dao động do may rủi này gọi là **variance**.

## Baseline có làm sai hướng học không?

Không, miễn là nó **không phụ thuộc vào nước đi vừa chọn**. Trừ cùng một số cho mọi lựa chọn thì thứ tự hơn kém vẫn y nguyên, chỉ bớt nhiễu.

Nếu baseline thay đổi theo từng lựa chọn thì khác. Nó sẽ cộng trừ thiên vị cho vài lựa chọn, giống trọng tài đặt mốc riêng cho từng đội, và kết quả học bị lệch.

## Điều còn thiếu

Tới đây mọi token trong câu vẫn nhận **chung một tín hiệu**. Một câu hay có lỡ một từ dở thì từ dở đó cũng được khen theo.

Cách sửa là có kỳ vọng riêng cho từng vị trí trong câu. Việc này cần một model chuyên đi đoán, đó là **Value model** ở CP4.
