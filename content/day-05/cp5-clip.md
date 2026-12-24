:::key
Sinh dữ liệu rất đắt nên muốn cập nhật nhiều lần trên cùng batch. Clipping **chặn policy đi quá xa** so với lúc sinh ra batch đó.
:::

## Ratio

$$\rho_t=\frac{\pi_\theta(y_t\mid s_t)}{\pi_{\text{old}}(y_t\mid s_t)}$$

Bằng 1 khi policy chưa đổi, bằng 1,5 khi token này giờ dễ được chọn gấp rưỡi.

## Công thức

$$\mathcal{L}^{\text{CLIP}}=\min\big(\rho_t A_t,\ \text{clip}(\rho_t,\,1-\epsilon,\,1+\epsilon)\,A_t\big)$$

$\epsilon=0{,}2$ là giá trị phổ biến. Lấy **min** nghĩa là luôn chọn bản bi quan hơn.

:::example
$A=+2,\ \rho=1{,}5$: $\min(3;\ 2{,}4)=2{,}4$. Bị chặn, không đẩy thêm.

$A=-2,\ \rho=1{,}5$: $\min(-3;\ -2{,}4)=-3$. **Không** chặn: token xấu mà lại tăng xác suất thì vẫn bị phạt đủ.
:::

## Kéo ε, đổi dấu advantage

:::widget ppo-clip
:::

## Khác gì KL penalty?

| | KL penalty (CP3) | Clipping |
|---|---|---|
| So với ai | Model SFT gốc, đóng băng | Policy cũ vừa sinh ra batch |
| Kiểm soát | Độ lệch **tổng cộng** | Độ lớn của **mỗi lần** cập nhật |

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
