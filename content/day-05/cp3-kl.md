:::key
KL penalty là một **mỏ neo**: policy đi càng xa model SFT gốc thì càng bị trừ điểm.
:::

## Chuyện gì xảy ra nếu chỉ chạy theo điểm?

Nhớ lại reward hacking: Reward Model có lỗ hổng, và policy rất giỏi tìm lỗ hổng. Để nó tự do, sau một thời gian bạn có thể nhận được những câu điểm rất cao mà đọc không ra gì: lặp từ, nịnh quá đà, câu cú kỳ quặc.

Trong khi đó, model SFT ban đầu nói năng đã khá ổn. Nên ta thêm một luật: **cứ cải thiện, nhưng đừng biến thành người khác**.

:::example Ví dụ đời thường
Dắt chó đi dạo bằng dây co giãn. Nó được chạy quanh khám phá, nhưng càng xa thì dây kéo càng mạnh. Gặp thứ thật sự hấp dẫn, nó vẫn cố kéo tới được. Dây không cấm, chỉ làm việc đi xa tốn sức hơn.
:::

## KL đo cái gì?

KL đo **hai model nói khác nhau bao nhiêu**. Ở mỗi token, so xác suất policy hiện tại gán cho nó với xác suất model gốc gán. Gần bằng nhau thì KL gần 0. Policy bỗng rất thích một từ mà model gốc hầu như không dùng thì KL tăng.

Điểm cuối cùng tính rất đơn giản:

**điểm cuối = điểm Reward Model − β × KL**

β (beta) là độ cứng của sợi dây, do bạn chọn.

:::example
Policy A có reward 10, KL 4. Policy B có reward 7, KL 0,5. Với β = 1: A được 10 − 4 = 6, B được 7 − 0,5 = 6,5. **B thắng** dù reward thô thấp hơn, vì A phải đi quá xa để lấy thêm 3 điểm.
:::

:::widget kl-reward
:::

## β lớn hay nhỏ?

- **β nhỏ:** dây lỏng. Model chạy theo Reward Model, tiến nhanh nhưng dễ hack điểm.
- **β lớn:** dây căng. Model đứng sát bản gốc và học chậm.

Chỗ hay nhầm: β lớn **không cấm** học hành vi mới. Nó chỉ đặt giá cao hơn. Với β = 5, mỗi đơn vị KL tốn 5 điểm, nên hành vi mới phải mang về nhiều hơn chừng đó thì mới đáng.

## Vì sao mốc so sánh phải đứng yên?

Model gốc dùng để so, gọi là **reference**, luôn được đóng băng. Hãy tưởng tượng buộc thuyền vào một chiếc phao cũng đang trôi: khoảng cách tới phao lúc nào cũng nhỏ, nhưng cả hai đã ra tới giữa biển. Nếu reference cập nhật theo policy, KL luôn trông ổn trong khi model đã khác hẳn ban đầu.

## KL không chữa được tận gốc

Lỗi vẫn nằm trong Reward Model. Nếu một mánh hack mang về nhiều điểm hơn tiền phạt KL, policy vẫn chọn nó. KL làm việc hack **đắt hơn**, chứ không làm nó biến mất.

:::deep Công thức, nếu bạn muốn xem
$$r_t=-\beta\,\log\frac{\pi_\theta(y_t\mid s_t)}{\pi_{\text{ref}}(y_t\mid s_t)}\;+\;\underbrace{r_\phi(x,y)}_{\text{chỉ ở token cuối}}$$

Token nào cũng có phần phạt. Điểm của Reward Model chỉ cộng một lần, vào token cuối.
:::

:::deep Code PyTorch
```python
kl = logp_policy - logp_ref        # [T], log-ratio từng token
rewards = -beta * kl
rewards[-1] += rm_score            # điểm RM gắn vào token cuối
```
:::
