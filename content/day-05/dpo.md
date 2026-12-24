:::key
Reward có thể viết bằng **chính policy**, nên không cần Reward Model riêng. RLHF trở thành một bài toán supervised trên các cặp so sánh.
:::

## Loss

$$\mathcal{L}_{\text{DPO}}=-\log\sigma\Big(\beta\,\big[\Delta_w-\Delta_l\big]\Big)$$

$$\Delta=\log\frac{\pi_\theta(y\mid x)}{\pi_{\text{ref}}(y\mid x)}$$

$\Delta_w$ là mức policy thích câu chosen hơn so với model gốc, $\Delta_l$ là của câu rejected. Loss giảm khi khoảng cách giữa hai số này tăng.

:::example
Chosen: $-12-(-13)=+1$. Rejected: $-15-(-14{,}5)=-0{,}5$. Hiệu là $1{,}5$, nhân $\beta=0{,}1$ được $0{,}15$, nên loss $=-\ln\sigma(0{,}15)=0{,}621$.
:::

## Chỉnh thử

:::widget dpo
:::

## Khi nào dùng

**Hợp:** chỉnh phong cách, độ an toàn, khi có sẵn cặp so sánh và ít GPU. Chỉ cần policy và reference; nếu dùng LoRA, reference chính là model khi tắt adapter.

**Không hợp:** bài toán đúng/sai cần thử nhiều lời giải, vì DPO chỉ học từ cặp có sẵn, không khám phá câu mới.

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
