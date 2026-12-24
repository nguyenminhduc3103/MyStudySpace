:::key
SFT luôn đi trước. Sau đó: có **cặp so sánh** thì DPO, có **đáp án kiểm chứng được** thì GRPO, cần tối ưu sâu và có hạ tầng lớn thì PPO.
:::

## Toàn cảnh

:::widget pipeline
:::

## Đặt cạnh nhau

| Phương pháp | Dữ liệu cần | Tín hiệu học | Sinh câu mới khi train? |
|---|---|---|---|
| SFT | Prompt và câu trả lời mẫu | Cross-entropy trên token | Không |
| PPO-RLHF | Prompt và Reward Model | Advantage từ GAE, có clip | Có |
| DPO | Prompt, chosen, rejected | Log-ratio so với reference | Không |
| GRPO | Prompt và hàm reward | Advantage theo nhóm | Có |

## Số model phải giữ khi train

:::widget model-count
:::

:::deep Bài báo gốc
- [InstructGPT (RLHF), 2203.02155](https://arxiv.org/abs/2203.02155)
- [GAE, 1506.02438](https://arxiv.org/abs/1506.02438)
- [PPO, 1707.06347](https://arxiv.org/abs/1707.06347)
- [DPO, 2305.18290](https://arxiv.org/abs/2305.18290)
- [GRPO trong DeepSeekMath, 2402.03300](https://arxiv.org/abs/2402.03300)
- [Tài liệu TRL](https://huggingface.co/docs/trl)
:::
