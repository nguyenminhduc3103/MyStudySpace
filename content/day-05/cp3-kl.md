:::key
KL penalty là một **mỏ neo**: policy đi càng xa model SFT gốc thì càng bị trừ điểm.
:::

## Công thức

$$r_t=-\beta\,\log\frac{\pi_\theta(y_t\mid s_t)}{\pi_{\text{ref}}(y_t\mid s_t)}\;+\;\underbrace{r_\phi(x,y)}_{\text{chỉ ở token cuối}}$$

$\pi_{\text{ref}}$ là bản copy **đóng băng** của model SFT. Nếu nó cũng cập nhật theo policy, KL chỉ đo được từng bước nhỏ và policy có thể trôi rất xa mà không bị phạt.

:::example
Policy A có reward 10, KL 4. Policy B có reward 7, KL 0,5. Với $\beta=1$: A được $10-4=6$, B được $7-0{,}5=6{,}5$. **B thắng** dù reward thô thấp hơn.
:::

## Kéo β và xem điểm từng token

:::widget kl-reward
:::

## β lớn hay nhỏ?

- **β nhỏ:** model tự do chạy theo Reward Model, dễ hack điểm.
- **β lớn:** policy đứng sát model gốc và học chậm. Nó **vẫn học được** hành vi mới, nhưng chỉ khi phần reward tăng thêm lớn hơn $\beta\cdot$KL phải trả.

:::deep Code PyTorch
```python
kl = logp_policy - logp_ref        # [T], log-ratio từng token
rewards = -beta * kl
rewards[-1] += rm_score            # điểm RM gắn vào token cuối
```
:::
