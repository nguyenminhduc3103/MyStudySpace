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

## Vì sao cần baseline?

Giả sử ba câu được 6, 7 và 8 điểm. Nếu dùng thẳng điểm số, cả ba đều dương nên cả ba đều được đẩy lên, kể cả câu kém nhất. Model nhận thông điệp mơ hồ: "câu nào cũng tốt, chỉ là tốt hơn kém nhau một chút".

Giờ trừ đi mức trung bình là 7. Ba con số thành −1, 0 và +1. Thông điệp rõ hẳn: câu đầu bớt lại, câu giữa để yên, câu cuối làm nhiều hơn.

Con số đem trừ gọi là **baseline**, tức mức điểm bạn kỳ vọng. Được 8 điểm là tin vui nếu bạn thường được 5, và là tin buồn nếu bạn thường được 10. Điểm chỉ có nghĩa khi đặt cạnh kỳ vọng.

:::widget baseline
:::

## Baseline có làm sai hướng học không?

Không, miễn là nó **không phụ thuộc vào nước đi vừa chọn**. Trừ cùng một số cho mọi lựa chọn thì thứ tự hơn kém vẫn y nguyên, chỉ bớt nhiễu.

Nếu baseline thay đổi theo từng lựa chọn thì khác. Nó sẽ cộng trừ thiên vị cho vài lựa chọn, giống trọng tài đặt mốc riêng cho từng đội, và kết quả học bị lệch.

## Điều còn thiếu

Tới đây mọi token trong câu vẫn nhận **chung một tín hiệu**. Một câu hay có lỡ một từ dở thì từ dở đó cũng được khen theo.

Cách sửa là có kỳ vọng riêng cho từng vị trí trong câu. Việc này cần một model chuyên đi đoán, đó là **Value model** ở CP4.

:::deep Công thức, nếu bạn muốn xem
$$\nabla_\theta J=\mathbb{E}\Big[\sum_t \nabla_\theta\log\pi_\theta(y_t\mid s_t)\cdot (R-b)\Big]$$

$R$ là phần thưởng của câu, $b$ là baseline. Phần $\nabla\log\pi$ là hướng làm token đó dễ xuất hiện hơn, còn $(R-b)$ quyết định đi theo hướng đó, đi ngược lại, và đi mạnh cỡ nào.
:::
