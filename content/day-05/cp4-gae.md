:::key
Advantage trả lời: hành động này **tốt hơn kỳ vọng bao nhiêu**? Dương thì tăng xác suất token, âm thì giảm.
:::

## Vấn đề

Điểm của Reward Model chỉ có ở token cuối. Trong câu 200 token, token thứ 3 đóng góp bao nhiêu? Cần một tín hiệu **cho từng token**.

## Value model dự đoán kỳ vọng

$V(s_t)$ đoán xem từ vị trí này, tổng reward còn lại là bao nhiêu. Đừng nhầm hai model:

| Reward Model | Value model (critic) |
|---|---|
| Chấm câu trả lời **đã xong** | Dự đoán **giữa chừng** |
| Học từ sở thích của người | Học từ return trong lúc chạy RL |
| Đóng băng khi chạy PPO | Được train cùng policy |

## TD error: bất ngờ một bước

$$\delta_t=r_t+\gamma V(s_{t+1})-V(s_t)$$

:::example
$r_t=2$, $V(s_{t+1})=6$, $V(s_t)=5$, $\gamma=1$. Vậy $\delta_t=2+6-5=3$: tốt hơn dự đoán 3 điểm.
:::

## GAE: gộp các bất ngờ phía sau

$$A_t=\delta_t+(\gamma\lambda)\,\delta_{t+1}+(\gamma\lambda)^2\,\delta_{t+2}+\dots$$

Thực tế tính **ngược từ cuối câu**: $A_t=\delta_t+\gamma\lambda A_{t+1}$. Bấm nút chạy để xem từng bước.

:::widget gae
:::

## λ cân bằng điều gì?

- **λ = 0:** chỉ dùng $\delta_t$. Ít dao động (variance thấp), nhưng sai nếu $V$ đoán sai (bias cao).
- **λ = 1:** dùng toàn bộ reward thật. Ít bias, nhưng dao động mạnh.
- **λ ≈ 0,95:** mức hay dùng, thường đi với $\gamma=1$ trong RLHF.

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
