:::key
PPO mạnh nhưng **nặng, chậm và khó chỉnh**. Đó là lý do nhiều nhóm tìm đường khác.
:::

## Bốn điểm yếu

- **Bộ nhớ:** phải giữ 4 model cùng lúc.
- **Chậm:** mỗi bước phải sinh văn bản từng token rồi mới tính được loss.
- **Nhiều núm chỉnh nhạy:** β, ε, γ, λ, learning rate, số epoch.
- **Dễ mất ổn định:** value model sai kéo advantage sai, rồi policy học sai.

## Ước lượng VRAM cho trọng số

:::widget vram
:::

:::example
Model 7B ở BF16 tốn khoảng $7\times 2=14$ GB trọng số. PPO với 4 model cùng cỡ là $4\times14=56$ GB, chưa tính optimizer và activation.
:::

## Câu hỏi dẫn tới DPO

Nếu bài toán RLHF có nghiệm viết được thành công thức, liệu có thể bỏ cả Reward Model lẫn PPO và học thẳng từ dữ liệu so sánh? Câu trả lời là có, ở bài sau.
