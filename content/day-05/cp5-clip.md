:::key
Viết câu trả lời mới rất đắt nên ta muốn học nhiều lần trên cùng một batch. Clipping **ngừng thưởng** khi policy đã đi đủ xa so với lúc viết batch đó.
:::

## Ta đang đứng ở đâu?

Sau CP4, mỗi token đã có một advantage: dương thì nên tăng xác suất, âm thì nên giảm. Hướng đi đã rõ. CP5 trả lời câu hỏi còn lại: **mỗi lần nên đi bao xa?**

Câu này quan trọng hơn vẻ ngoài của nó. Trong SFT, bước quá đà thì bước sau dữ liệu vẫn tốt, model còn sửa được. Trong RL, dữ liệu do **chính policy viết ra**. Policy hỏng một lần thì batch sau toàn câu dở, học từ câu dở lại càng hỏng thêm. Rơi xuống hố rồi rất khó tự leo lên.

## Vì sao muốn dùng lại dữ liệu?

Mỗi vòng PPO, policy phải viết hàng loạt câu trả lời, từng token một, rồi Reward Model chấm. Đây là phần đắt nhất.

Policy gradient thuần (CP2) dùng mỗi batch cho **một** lần cập nhật rồi bỏ. Bài báo PPO năm 2017 đặt mục tiêu ngược lại: học **nhiều lượt** trên cùng batch để tận dụng dữ liệu. Mỗi lượt đi hết batch gọi là một **epoch**.

## Dùng lại thì hỏng ở đâu?

Advantage được tính cho **policy cũ**, người đã viết ra batch. Nó nói: "với cách chơi lúc đó, token này tốt hơn kỳ vọng 2 điểm". Policy càng đổi thì câu đó càng hết đúng.

:::example Ví dụ đời thường
Huấn luyện viên xem video trận tuần trước và bảo "dâng cao hơn chút". Bạn chỉnh theo, tốt. Nhưng xem lại đúng video đó mười lần rồi lần nào cũng dâng thêm, bạn sẽ bỏ trống cả sân nhà. Lời khuyên chỉ đúng với vị trí của bạn **trong video**.
:::

Policy gradient không biết điều này. Thấy advantage dương là nó đẩy, lượt nào cũng đẩy, không có điểm dừng. Vậy cần hai thứ: một **thước đo** xem đã đổi bao nhiêu, và một **quy tắc dừng**.

## Thước đo: ratio

$$\rho_t=\frac{\pi_\theta(y_t\mid s_t)}{\pi_{\text{old}}(y_t\mid s_t)}$$

| Ký hiệu | Nghĩa |
|---|---|
| $y_t$ | Token đã được chọn ở vị trí t |
| $s_t$ | Câu hỏi cộng các token đứng trước nó |
| $\pi_\theta$ | Policy **hiện tại**, đang được chỉnh |
| $\pi_{\text{old}}$ | Policy **lúc viết batch**, con số được lưu lại và giữ cố định |
| $\rho_t$ | Token này giờ dễ được chọn gấp mấy lần lúc đó |

:::example
Lúc viết batch, token "nắng" có xác suất 0,20. Sau vài lần cập nhật nó thành 0,30. Ratio = 0,30 / 0,20 = **1,5**, tức dễ được chọn gấp rưỡi. Nếu nó tụt còn 0,16 thì ratio = **0,8**.
:::

Ở lần cập nhật đầu tiên trên một batch, hai policy là một nên mọi ratio đều bằng 1.

**Vì sao chia mà không trừ?** Từ 0,01 lên 0,03 và từ 0,50 lên 0,52 đều tăng 0,02. Nhưng trường hợp đầu là gấp ba, hành vi đổi hẳn, còn trường hợp sau gần như không đổi. Phép chia thấy được khác biệt đó.

## Ratio còn sửa lại độ lệch của dữ liệu

Ratio không chỉ để đo. Nhân nó với advantage, ta được mục tiêu cơ bản:

$$\mathcal{L}=\rho_t\,A_t$$

Batch được viết theo thói quen cũ, nên token mà policy mới hay dùng lại xuất hiện **quá ít** trong đó. Nhân với ratio là cách bù: token giờ hay dùng gấp rưỡi thì được tính nặng gấp rưỡi. Kỹ thuật này tên là **importance sampling**.

:::example Ví dụ đời thường
Bạn khảo sát 100 người, có 80 sinh viên và 20 người đi làm, trong khi thực tế là nửa nọ nửa kia. Không cần khảo sát lại, chỉ cần cho mỗi phiếu người đi làm nặng hơn, mỗi phiếu sinh viên nhẹ đi. Nhưng nếu mẫu lệch quá xa thực tế, vài phiếu sẽ gánh trọng số khổng lồ và kết quả hết đáng tin.
:::

Câu cuối chính là vấn đề của PPO: bù bằng ratio chỉ đáng tin khi hai policy **còn gần nhau**. Mà mục tiêu $\rho_t A_t$ lại thưởng vô hạn cho việc đẩy ratio lên. Vì vậy cần quy tắc dừng.

## Quy tắc dừng: clipping

$$\mathcal{L}^{\text{CLIP}}_t=\min\big(\rho_t A_t,\ \ \text{clip}(\rho_t,\,1-\epsilon,\,1+\epsilon)\,A_t\big)$$

| Ký hiệu | Nghĩa |
|---|---|
| $A_t$ | Advantage của token, lấy từ GAE ở CP4 |
| $\epsilon$ | Độ rộng vùng an toàn, hay dùng 0,2 |
| $1-\epsilon,\ 1+\epsilon$ | Hai mép vùng, tức 0,8 và 1,2 khi ε = 0,2 |
| clip(ρ, …) | Ép ratio vào vùng: 1,5 thành 1,2; 0,6 thành 0,8; 1,1 giữ nguyên |
| min | Lấy số nhỏ hơn trong hai số |

Ta muốn mục tiêu này **càng lớn càng tốt**. Trong code, loss là số đối của nó, vì optimizer chỉ biết làm loss nhỏ đi.

Điểm mấu chốt: khi con số đã bị ép về 1,2 thì đẩy ratio lên thêm **không làm mục tiêu tăng nữa**. Đường đi thành phẳng, gradient bằng 0, token đó hết lý do để kéo policy đi tiếp.

## Đi qua từng trường hợp

| Advantage | Ratio | Chuyện gì xảy ra | Vì sao |
|---|---|---|---|
| Dương | Trên 1,2 | **Bị chặn**, gradient 0 | Token tốt, đã tăng đủ |
| Dương | Từ 0,8 đến 1,2 | Đẩy lên bình thường | Còn trong vùng an toàn |
| Dương | Dưới 0,8 | Đẩy lên bình thường | Token tốt mà lại bị giảm, cần sửa |
| Âm | Dưới 0,8 | **Bị chặn**, gradient 0 | Token xấu, đã giảm đủ |
| Âm | Từ 0,8 đến 1,2 | Kéo xuống bình thường | Còn trong vùng an toàn |
| Âm | Trên 1,2 | Kéo xuống bình thường | Token xấu mà lại tăng, cần sửa |

Gom lại thành một câu: **chỉ chặn khi đã đi quá mép theo đúng hướng mong muốn**. Đi sai hướng thì không bao giờ chặn.

:::example
**Token tốt, A = +2, ρ = 1,5:** không chặn được 3, có chặn được 1,2 × 2 = 2,4. min chọn **2,4**. Nằm ở nhánh phẳng nên dừng đẩy.

**Token xấu, A = −2, ρ = 1,5:** không chặn được −3, có chặn được −2,4. min chọn **−3**. Nằm ở nhánh còn dốc nên vẫn bị kéo xuống.

**Token xấu, A = −2, ρ = 0,6:** không chặn được −1,2, có chặn được 0,8 × (−2) = −1,6. min chọn **−1,6**. Phẳng, đã giảm đủ.
:::

Kéo thử để thấy đoạn dốc và đoạn phẳng:

:::widget ppo-clip
:::

## Vì sao phải có min? Chỉ clip thôi không được sao?

Thử bỏ min, chỉ giữ phần đã clip. Lấy token xấu có ratio 1,5, tức policy đã lỡ tăng nhầm nó. Clip ép về 1,2, con số đứng yên, gradient bằng 0. Token xấu **kẹt luôn** ở mức cao, không có lực nào kéo về.

min sửa đúng chỗ này. Nó luôn chọn con số **bi quan hơn**: lời thì chỉ tính tới một mức, lỗ thì tính hết. Nhờ vậy policy không được thưởng vì liều, nhưng vẫn luôn bị nhắc khi đi sai.

## Clipping không phải bức tường

Rất dễ hiểu nhầm rằng ratio không thể vượt 1,2. Thật ra **vẫn vượt được**, vì hai lý do:

- Một bước cập nhật có thể nhảy từ 1,1 thẳng lên 1,4. Clip chỉ tắt lực đẩy **sau khi** đã qua mép, không kéo về.
- Các token dùng chung trọng số. Token A đã bị chặn vẫn có thể bị xê dịch khi model học token B.

Vì vậy nhiều bản cài đặt thêm một lớp bảo vệ: đo KL giữa policy mới và policy cũ, vượt ngưỡng thì **dừng sớm**, bỏ các lượt còn lại và đi viết batch mới.

## Loss đầy đủ của PPO

Clipping chỉ lo cho policy. Khi train còn hai phần nữa:

$$\mathcal{L}=-\mathcal{L}^{\text{CLIP}}+c_v\,(V-G)^2-c_e\,H$$

| Phần | Nghĩa | Vì sao cần |
|---|---|---|
| $-\mathcal{L}^{\text{CLIP}}$ | Chỉnh policy | Phần chính ở trên, đổi dấu để thành loss |
| $(V-G)^2$ | Dự đoán $V$ lệch bao nhiêu so với tổng điểm $G$ thu được | Policy thay đổi thì Value model phải học lại cách đoán, nếu không advantage sẽ sai |
| $H$ | Entropy, mức đa dạng khi chọn token | Giữ cho policy còn thử lựa chọn khác, không sớm chỉ nói một kiểu |
| $c_v,\ c_e$ | Trọng số của hai phần phụ | $c_v$ hay để khoảng 0,5; $c_e$ thường rất nhỏ hoặc bằng 0 |

Trước khi đưa vào loss, advantage thường được **chuẩn hóa**: trừ trung bình rồi chia độ lệch chuẩn. Lý do là điểm thưởng có thể to nhỏ tùy Reward Model. Chuẩn hóa giúp cỡ bước không phụ thuộc vào thang điểm đó.

## Một vòng PPO từ đầu tới cuối

1. Policy viết câu trả lời cho một loạt prompt. **Lưu lại** xác suất của từng token, đây chính là $\pi_{\text{old}}$.
2. Reward Model chấm từng câu, trừ KL penalty theo từng token (CP3).
3. Value model đoán kỳ vọng, GAE tính advantage (CP4).
4. Chia batch thành các phần nhỏ. Với mỗi phần: tính ratio, clip, cập nhật policy và Value model.
5. Lặp bước 4 vài lượt. Nếu policy đã đi quá xa thì dừng sớm.
6. Bỏ batch, quay lại bước 1 với policy mới.

Advantage và $\pi_{\text{old}}$ được tính **một lần** rồi giữ cố định suốt bước 4 và 5. Chỉ $\pi_\theta$ thay đổi.

## Các núm chỉnh

| Núm | Hay dùng | Quá nhỏ | Quá lớn |
|---|---|---|---|
| ε | 0,1 đến 0,2 | Nhích chút đã bị chặn, học chậm | Gần như không chặn, dễ mất ổn định |
| Số epoch mỗi batch | 1 đến 4 với LLM | Phí dữ liệu vừa viết | Học quá kỹ một batch đã cũ |
| Learning rate | Nhỏ hơn SFT | Học chậm | Nhảy qua mép trước khi clip kịp tác dụng |

ε, số epoch và learning rate **ảnh hưởng lẫn nhau**. Cả ba cùng lớn thì policy đi xa rất nhanh, nên khi training rung lắc, giảm learning rate hoặc số epoch thường hiệu quả hơn là chỉ giảm ε.

Hai con số nên nhìn trong log: **clip fraction** là tỉ lệ token đang bị chặn, **approx KL** là khoảng cách giữa policy mới và cũ trong batch. Cả hai tăng vọt nghĩa là bước đang quá dài.

## Khác gì KL penalty?

| | KL penalty (CP3) | Clipping |
|---|---|---|
| So với ai | Model SFT gốc, đóng băng suốt quá trình | Policy vừa viết ra batch này, đổi mỗi vòng |
| Kiểm soát | Tổng quãng đường **từ đầu tới giờ** | Độ dài **mỗi bước** |
| Nằm ở đâu | Trong reward, trước khi tính advantage | Trong loss, lúc cập nhật |
| Bảo vệ khỏi | Reward hacking, quên cách nói tự nhiên | Cập nhật quá tay trên dữ liệu cũ |

Cần cả hai. Chỉ có clipping: bước nào cũng ngắn, nhưng một nghìn bước ngắn cùng hướng vẫn đưa bạn đi rất xa nhà. Chỉ có KL penalty: không lạc xa về lâu dài, nhưng một bước quá đà vẫn đủ làm ngã.

:::deep Code PyTorch
```python
ratio = torch.exp(logp_new - logp_old)                # [B, T]
pg1 = ratio * adv
pg2 = torch.clamp(ratio, 1 - eps, 1 + eps) * adv
policy_loss = -(torch.min(pg1, pg2) * mask).sum() / mask.sum()
value_loss = ((v_new - returns) ** 2 * mask).sum() / mask.sum()
loss = policy_loss + 0.5 * value_loss
```
:::

Ratio được tính bằng `exp(logp_new - logp_old)` thay vì chia trực tiếp, vì xác suất của token có thể rất nhỏ, dùng log thì máy tính ít bị sai số.

:::deep Nguồn tham khảo
- Schulman và cộng sự, 2017, [Proximal Policy Optimization Algorithms](https://arxiv.org/abs/1707.06347)
- Nathan Lambert, [RLHF Book, chương Policy Gradient](https://rlhfbook.com/c/06-policy-gradients): bảng sáu trường hợp của clipping
- OpenAI, [Spinning Up: PPO](https://spinningup.openai.com/en/latest/algorithms/ppo.html): dừng sớm theo KL
- [The 37 Implementation Details of PPO](https://iclr-blog-track.github.io/2022/03/25/ppo-implementation-details): loss đầy đủ, chuẩn hóa advantage, các chỉ số nên theo dõi
:::
