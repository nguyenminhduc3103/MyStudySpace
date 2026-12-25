:::key
Đã có dữ liệu "câu A hay hơn câu B" thì dạy **thẳng** policy từ đó, bỏ qua Reward Model và cả vòng RL.
:::

## Đi đường tắt

RLHF kiểu PPO đi đường vòng: dùng cặp so sánh để train trọng tài, rồi cho policy viết bài, trọng tài chấm, policy sửa. DPO hỏi: sao không cho policy xem luôn cặp so sánh?

:::example Ví dụ đời thường
Muốn học viết email tốt. Cách một: thuê giám khảo, viết hàng trăm email, chờ chấm từng cái. Cách hai: xem một xấp ví dụ gồm hai email cho cùng tình huống, một cái được khen, một cái bị chê, rồi tập viết giống cái được khen và tránh cái bị chê. DPO là cách hai.
:::

Mỗi mẫu dữ liệu có ba phần: **prompt**, câu **chosen** và câu **rejected**.

## Nó học thế nào?

DPO nhìn policy đã **thay đổi so với model gốc** ra sao trên hai câu:

- Câu chosen: giờ policy có dễ viết ra nó hơn model gốc không?
- Câu rejected: giờ policy có khó viết ra nó hơn không?

Mục tiêu là nới rộng **khoảng cách** giữa hai thay đổi đó. Lúc mới bắt đầu, policy chính là model gốc nên khoảng cách bằng 0 và loss khoảng 0,69, y như Reward Model đang đoán mò.

:::example
Log-xác suất là số âm, càng gần 0 thì câu càng dễ xuất hiện.

Câu chosen từ −13 lên −12: tăng 1. Câu rejected từ −14,5 xuống −15: giảm 0,5. Khoảng cách là 1 − (−0,5) = **1,5**. Nhân với β = 0,1 được 0,15, và loss là 0,621, đã thấp hơn 0,69 lúc đầu.
:::

:::widget dpo
:::

## Vì sao bỏ được trọng tài?

Có một nhận xét rất đẹp phía sau. Nếu policy được train tới mức tốt nhất theo một trọng tài, thì câu nào trọng tài thích sẽ được policy nói nhiều hơn so với model gốc, câu nào bị ghét sẽ nói ít đi. Nói cách khác, **nhìn thay đổi của policy là đoán ngược ra được điểm của trọng tài**.

Vậy bản thân policy đã chứa sẵn trọng tài bên trong, không cần train riêng một model nữa. Có một phần rất khó tính trong phép đoán ngược này, nhưng khi so hai câu của cùng một prompt thì nó giống nhau ở cả hai và tự triệt tiêu.

## Một điểm cần để ý

DPO chỉ quan tâm khoảng cách. Nên có lúc loss vẫn giảm trong khi **cả hai câu đều khó xuất hiện hơn**, chỉ là câu rejected giảm nhanh hơn. Vì vậy đừng chỉ nhìn loss, hãy đọc thử output.

## Khi nào dùng?

**Hợp** khi muốn chỉnh giọng văn, độ ngắn gọn, độ an toàn, đã có sẵn cặp so sánh và ít GPU. Chỉ cần policy và reference. Nếu dùng LoRA thì còn nhẹ hơn: phần train nằm trong một adapter nhỏ, **tắt adapter đi là có lại model gốc** để làm reference.

**Không hợp** với toán hay code, nơi cần thử nhiều lời giải. DPO chỉ học từ các cặp có sẵn, giống học từ sách bài giải chứ không tự làm bài mới. Việc đó dành cho GRPO.

:::deep Công thức, nếu bạn muốn xem
$$\mathcal{L}_{\text{DPO}}=-\log\sigma\Big(\beta\,\big[\Delta_w-\Delta_l\big]\Big),\qquad \Delta=\log\frac{\pi_\theta(y\mid x)}{\pi_{\text{ref}}(y\mid x)}$$

$\Delta_w$ là thay đổi trên câu chosen, $\Delta_l$ là thay đổi trên câu rejected. Dạng này giống hệt loss của Reward Model, chỉ thay điểm số bằng $\beta\Delta$.
:::

:::deep Vì sao bỏ được Reward Model
Mục tiêu “reward trừ β·KL” có nghiệm tối ưu dạng đóng:

$$\pi^*(y\mid x)=\frac{1}{Z(x)}\,\pi_{\text{ref}}(y\mid x)\,e^{r(x,y)/\beta}$$

Đảo lại để lấy reward:

$$r(x,y)=\beta\log\frac{\pi^*(y\mid x)}{\pi_{\text{ref}}(y\mid x)}+\beta\log Z(x)$$

Thay vào loss của Reward Model, vốn chỉ cần **hiệu** hai điểm, thì $Z(x)$ triệt tiêu.
:::

:::deep Code PyTorch
```python
def dpo_loss(pw, pl, rw, rl, beta=0.1):
    # pw, pl: log π_θ(y|x) cộng trên các token response (chosen / rejected)
    # rw, rl: tương tự nhưng của reference model (no_grad)
    logits = beta * ((pw - rw) - (pl - rl))
    return -F.logsigmoid(logits).mean()
```
TRL có `DPOTrainer`, nhận dataset có cột `prompt`, `chosen`, `rejected`.
:::
