:::key
Advantage trả lời: nước đi này **tốt hơn kỳ vọng bao nhiêu**? Dương thì tăng xác suất token, âm thì giảm.
:::

## Vấn đề: ai có công, ai có lỗi?

Model viết 200 token rồi nhận một điểm. Token thứ 3 đóng góp bao nhiêu? Khen chê cả câu như nhau thì token dở trong câu hay cũng được khen. Ta cần một tín hiệu **cho từng token**.

:::example Ví dụ đời thường
Xem bóng đá, bạn không cần đợi hết trận mới biết pha nào quan trọng. Đang hòa mà đội nhà được phạt đền, cơ hội thắng nhảy từ 50% lên 75%. Pha vừa rồi có giá trị dù **tỉ số chưa đổi**. Thủ môn bắt bóng rồi làm rơi, cơ hội tụt xuống, đó là pha dở.
:::

Vậy chỉ cần có ai đó liên tục đoán "từ đây kết quả sẽ ra sao", rồi nhìn xem mỗi token làm dự đoán đó tăng hay giảm.

## Value model là người đoán giữa trận

Tại mỗi vị trí, Value model đoán: từ đây tới hết câu, tổng điểm **còn nhận được** khoảng bao nhiêu? Nó không nói token nào đúng, chỉ đưa ra mức kỳ vọng.

Rất hay nhầm nó với Reward Model:

| Reward Model | Value model |
|---|---|
| Trọng tài chấm khi câu **đã xong** | Bình luận viên đoán **giữa chừng** |
| Học từ sở thích của người | Học từ điểm thật thu được khi chạy RL |
| Đóng băng | Được train cùng policy |

Cần cả hai: một bên cho biết kết quả thật, một bên cho biết kỳ vọng. Tín hiệu để học nằm ở **chỗ chênh lệch**.

## TD error: bất ngờ sau một token

Sau mỗi token, so tình hình mới với dự đoán cũ:

**bất ngờ δ = điểm vừa nhận + dự đoán mới − dự đoán cũ**

Dương nghĩa là vừa có chuyện tốt hơn dự kiến, âm nghĩa là tệ hơn.

:::example
Trước token: dự đoán 5. Sau token: nhận ngay 2 điểm và dự đoán còn 6 nữa. Tổng cộng 8 trong khi chỉ chờ 5, nên δ = 2 + 6 − 5 = **+3**.

Một trường hợp khác: không nhận điểm nào, dự đoán tụt từ 0,7 xuống 0,4. δ = 0 + 0,4 − 0,7 = **−0,3**. Chưa có điểm nào bị trừ mà ta đã biết token đó không tốt.
:::

Viết thành công thức:

$$\delta_t=r_t+\gamma V(s_{t+1})-V(s_t)$$

| Ký hiệu | Nghĩa |
|---|---|
| $r_t$ | Điểm nhận ngay tại token t. Thường chỉ là phần phạt KL, riêng token cuối có thêm điểm Reward Model |
| $V(s_t)$ | Dự đoán **trước** khi chọn token |
| $V(s_{t+1})$ | Dự đoán **sau** khi chọn token |
| $\gamma$ | Mức coi trọng điểm đến sau. Bằng 1 là coi như điểm nhận ngay |
| $\delta_t$ | Độ bất ngờ của riêng token này |

Ở token cuối, câu đã hết nên không còn dự đoán phía sau, $V(s_{t+1})=0$.

**Vì sao phải trừ dự đoán cũ?** Nếu bạn vốn đang chờ 5 điểm rồi nhận đúng 5 điểm, token vừa rồi không làm gì hơn kỳ vọng. Phần đáng học là phần **thay đổi**. Đây chính là baseline của CP2, nhưng giờ mỗi vị trí có mốc riêng.

## GAE: nhìn xa hơn một bước

Một token có thể trông bình thường lúc viết ra, nhưng mở đường cho đoạn sau rất hay. Chỉ nhìn δ ngay tại đó thì bỏ lỡ công của nó.

GAE cộng thêm các bất ngờ phía sau, nhưng **càng xa càng tính nhẹ**: bước này tính đủ, bước kế nhân λ, bước kế nữa nhân λ hai lần. Lý do là chuyện xảy ra càng muộn thì càng khó chắc là nhờ token này.

:::example
Ba bất ngờ liên tiếp là 1, 2 và 4, với λ = 0,5. Advantage của token đầu là 1 + 0,5 × 2 + 0,25 × 4 = **3**.
:::

Viết tổng quát, với λ là mức giảm dần do bạn chọn:

$$A_t=\delta_t+(\gamma\lambda)\,\delta_{t+1}+(\gamma\lambda)^2\,\delta_{t+2}+\dots$$

Tính từ cuối ngược lên thì gọn hơn, vì advantage của token sau đã gom sẵn mọi thứ phía sau nó: $A_t=\delta_t+\gamma\lambda A_{t+1}$.

Thử trọn một câu ba token. Câu được 1 điểm ở cuối, Value model đoán lần lượt 0,4, 0,6 và 0,7, với γ = 1:

| Token | Điểm | Dự đoán V | δ | A khi λ = 0 | A khi λ = 0,95 | A khi λ = 1 |
|---|---|---|---|---|---|---|
| 1 | 0 | 0,4 | 0,2 | 0,2 | 0,566 | 0,6 |
| 2 | 0 | 0,6 | 0,1 | 0,1 | 0,385 | 0,4 |
| 3 | 1 | 0,7 | 0,3 | 0,3 | 0,3 | 0,3 |

Cột λ = 0,95 tính từ dưới lên: 0,3, rồi 0,1 + 0,95 × 0,3 = 0,385, rồi 0,2 + 0,95 × 0,385 = 0,566.

Cột λ = 1 có một điều hay: 0,6 đúng bằng 1 − 0,4, tức **điểm thật trừ dự đoán ban đầu**. Các dự đoán ở giữa triệt tiêu hết. Vì vậy λ = 1 không bị dự đoán giữa chừng đánh lừa.

Máy tính từ cuối câu ngược về đầu cho nhanh. Bấm nút chạy để xem từng bước:

:::widget gae
:::

## λ: tin dự đoán hay tin kết quả?

- **λ = 0:** chỉ nhìn một bước, tức là tin hẳn vào Value model. Tín hiệu êm, nhưng Value đoán sai thì học sai theo. Đây là **bias cao**.
- **λ = 1:** nhìn tới hết câu, tức là tin kết quả thật. Không bị Value đánh lừa, nhưng mỗi lần viết một khác nên tín hiệu nhảy lung tung. Đây là **variance cao**.
- **λ ≈ 0,95:** mức hay dùng, nghiêng về kết quả thật nhưng bớt nhiễu.

Còn một núm nữa là γ (gamma), mức coi nhẹ điểm đến muộn. Với câu trả lời của LLM thường để γ = 1, vì điểm cuối câu quan trọng dù đến sau.

## Value model học thế nào?

Nó cũng phải được train, nếu không dự đoán sẽ lạc hậu khi policy giỏi lên. Cách học đơn giản: so dự đoán với tổng điểm ước lượng từ dữ liệu, lệch bao nhiêu phạt bấy nhiêu.

$$G_t=A_t+V(s_t),\qquad \mathcal{L}_V=\big(V(s_t)-G_t\big)^2$$

$G_t$ gọi là **return**, tức tổng điểm còn lại tính từ vị trí t. Ở bảng trên, token 1 có $G=0{,}566+0{,}4=0{,}966$, nên lần sau Value model sẽ đoán cao hơn 0,4 ở những chỗ tương tự.

**Vì sao bình phương?** Lệch nhiều bị phạt nặng hơn hẳn lệch ít, và đoán dư hay đoán thiếu đều bị phạt như nhau.

**Nếu đoán đúng hoàn hảo thì sao?** Khi kết quả luôn đúng như dự đoán, advantage gần 0 và policy gần như đứng yên. Điều đó hợp lý: không còn gì bất ngờ thì không còn gì để học.

Với một nước đi cụ thể, advantage còn được viết là $A=Q-V$: kết quả ước lượng của nước đi đó ($Q$) trừ kỳ vọng tại vị trí đó ($V$). Cùng một ý, khác ký hiệu.

:::deep Code PyTorch
```python
def gae(rewards, values, gamma=1.0, lam=0.95):
    T = len(rewards); adv = torch.zeros(T); last = 0.0
    for t in reversed(range(T)):                 # đi ngược từ cuối câu
        next_v = values[t + 1] if t + 1 < T else 0.0
        delta = rewards[t] + gamma * next_v - values[t]
        last = delta + gamma * lam * last        # A_t = δ_t + γλ A_{t+1}
        adv[t] = last
    returns = adv + values                       # target cho value model
    return adv, returns
```
Trước khi đưa vào loss, người ta thường chuẩn hóa advantage trong batch: trừ mean, chia std.
:::
