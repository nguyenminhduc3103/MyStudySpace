:::key
Cho cùng một câu hỏi, sinh **một nhóm** câu trả lời. Câu nào hơn điểm trung bình của nhóm thì được đẩy lên. Không cần Value model.
:::

## Công thức

$$A_i=\frac{r_i-\text{mean}(r)}{\text{std}(r)}$$

Mọi token của câu $i$ dùng chung $A_i$. Phần còn lại giống PPO: ratio và clip.

:::example
4 câu, reward $[1,0,0,1]$. Mean $=0{,}5$, std $=0{,}5$. Câu đúng có $A=+1$, câu sai có $A=-1$.
:::

## Đổi đúng/sai và xem advantage

:::widget grpo
:::

Nếu cả nhóm cùng đúng hoặc cùng sai, advantage bằng 0: câu hỏi đó không dạy được gì. Vì vậy cần câu hỏi có **độ khó vừa phải**.

## Khi nào dùng

**Hợp:** toán, code, những việc kiểm tra đúng/sai được bằng luật.

**Đánh đổi:** tiết kiệm bộ nhớ nhưng phải sinh cả nhóm câu cho mỗi prompt.

:::deep Code PyTorch
```python
r = torch.tensor(rewards, dtype=torch.float)   # [G], cùng một prompt
adv = (r - r.mean()) / (r.std() + 1e-6)        # [G]
# mỗi token của output i dùng adv[i]
# loss = -mean(min(ratio*adv, clip(ratio, 1-eps, 1+eps)*adv)) + beta * KL(π_θ || π_ref)
```
`torch.std` mặc định chia cho n − 1 nên kết quả hơi khác hình trên (chia cho n). Trong bài báo DeepSeekMath, KL được cộng thẳng vào loss thay vì trừ vào reward.
:::
