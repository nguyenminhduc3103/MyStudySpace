:::key
Người khó chấm “câu này 7,3 điểm” nhưng dễ nói “A hay hơn B”. Reward Model học từ các cặp so sánh đó để **tự chấm điểm** hàng triệu câu.
:::

## Cơ chế

Lấy model SFT, thay đầu ra từ vựng bằng một đầu ra **một con số**. Train sao cho câu được chọn (chosen, $r_w$) có điểm cao hơn câu bị loại (rejected, $r_l$).

$$\mathcal{L}_{\text{RM}}=-\log\sigma(r_w-r_l)$$

Chỉ **hiệu** hai điểm là quan trọng. Cộng cùng một số vào mọi điểm không làm loss thay đổi.

:::example
$r_w=1{,}2$ và $r_l=-0{,}3$, hiệu là $1{,}5$. Xác suất câu chosen thắng là $\sigma(1{,}5)=0{,}818$, nên loss $=-\ln 0{,}818=0{,}201$.
:::

## Kéo hiệu điểm và xem loss

:::widget rm-loss
:::

## Cạm bẫy: reward hacking

Reward Model chỉ là **thước đo gần đúng** của sở thích người. Tối ưu quá mạnh thì policy sẽ tìm ra chỗ sai của thước đo: viết dài lê thê, nịnh, lặp từ khóa. Đó là lý do có KL penalty ở CP3.

:::deep Code PyTorch
```python
r_w = reward_model(chosen_ids)     # [B], đọc scalar ở token cuối
r_l = reward_model(rejected_ids)   # [B]
loss = -F.logsigmoid(r_w - r_l).mean()
```
:::
