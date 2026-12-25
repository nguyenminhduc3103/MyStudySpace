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

## Công thức và từng tham số

Dạng gọn ở trên là tính cho cả câu. Khi train, phần phạt được tính ở **từng token**:

$$r_t=-\beta\,\log\frac{\pi_\theta(y_t\mid s_t)}{\pi_{\text{ref}}(y_t\mid s_t)}\;+\;\underbrace{r_\phi(x,y)}_{\text{chỉ ở token cuối}}$$

| Ký hiệu | Nghĩa |
|---|---|
| $r_t$ | Điểm cuối cùng mà token t nhận được |
| $\pi_\theta$ | Xác suất policy hiện tại gán cho token đó |
| $\pi_{\text{ref}}$ | Xác suất model gốc đóng băng gán cho token đó |
| $\log(\dots)$ | Bằng 0 khi hai bên như nhau, dương khi policy thích token này hơn bản gốc |
| $\beta$ | Mỗi đơn vị khác biệt bị trừ bao nhiêu điểm |
| $r_\phi(x,y)$ | Điểm Reward Model chấm cho cả câu |

:::example
Một token được policy gán 0,6, bản gốc gán 0,2. Tỉ lệ là 3, log của 3 khoảng 1,10. Với β = 0,1, token này bị trừ **0,11** điểm.

Token khác được cả hai gán 0,5: tỉ lệ 1, log bằng 0, không bị trừ gì.
:::

**Vì sao phạt từng token mà không phạt một lần ở cuối?** Vì ta biết chính xác chỗ nào lệch. Token nào lệch token đó chịu, GAE ở CP4 sẽ dễ tìm đúng nơi cần sửa. Điểm của Reward Model thì không chia được như vậy vì nó chấm cả câu.

**Có token được cộng điểm không?** Có. Policy thích một token **ít hơn** bản gốc thì log âm, trừ số âm thành cộng. Một token lẻ có thể như vậy, nhưng tính trung bình thì KL không bao giờ âm: khác bản gốc theo hướng nào rốt cuộc cũng bị trừ.

## β lớn hay nhỏ?

- **β nhỏ:** dây lỏng. Model chạy theo Reward Model, tiến nhanh nhưng dễ hack điểm.
- **β lớn:** dây căng. Model đứng sát bản gốc và học chậm.

Chỗ hay nhầm: β lớn **không cấm** học hành vi mới. Nó chỉ đặt giá cao hơn. Với β = 5, mỗi đơn vị KL tốn 5 điểm, nên hành vi mới phải mang về nhiều hơn chừng đó thì mới đáng.

**Chọn β thế nào?** Không có con số đúng cho mọi trường hợp, vì nó phụ thuộc thang điểm của Reward Model. Reward chạy từ 0 đến 1 mà β bằng 5 thì phần phạt át hết, còn reward chạy tới 100 thì β đó lại nhẹ. Cách thực tế là thử vài giá trị, nhìn KL và reward trong log: KL tăng mãi thì tăng β, reward đứng yên mà KL gần 0 thì giảm β.

## Vì sao mốc so sánh phải đứng yên?

Model gốc dùng để so, gọi là **reference**, luôn được đóng băng. Hãy tưởng tượng buộc thuyền vào một chiếc phao cũng đang trôi: khoảng cách tới phao lúc nào cũng nhỏ, nhưng cả hai đã ra tới giữa biển. Nếu reference cập nhật theo policy, KL luôn trông ổn trong khi model đã khác hẳn ban đầu.

## KL không chữa được tận gốc

Lỗi vẫn nằm trong Reward Model. Nếu một mánh hack mang về nhiều điểm hơn tiền phạt KL, policy vẫn chọn nó. KL làm việc hack **đắt hơn**, chứ không làm nó biến mất.

:::deep Code PyTorch
```python
kl = logp_policy - logp_ref        # [T], log-ratio từng token
rewards = -beta * kl
rewards[-1] += rm_score            # điểm RM gắn vào token cuối
```
:::
