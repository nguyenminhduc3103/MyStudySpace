:::key
Sinh câu trả lời là một ván chơi: mỗi token là một **nước đi**, hết câu mới biết **điểm**.
:::

## Bảng dịch RL sang LLM

| Trong RL | Trong LLM |
|---|---|
| State $s_t$ | Prompt cộng các token đã sinh |
| Action $a_t$ | Token tiếp theo, chọn trong cả từ vựng |
| Policy $\pi_\theta$ | Chính là LLM (softmax trên từ vựng) |
| Episode | Một lần sinh trọn câu trả lời |
| Reward | Điểm Reward Model ở token cuối, cộng KL penalty ở mọi token |

## Bốn model trong PPO-RLHF

:::widget four-models
:::

## Vì sao không SFT tiếp?

Reward Model chấm **cả câu**, không chỉ ra token nào đúng để làm nhãn. Ngoài ra RL học từ câu trả lời **do chính model sinh ra** (on-policy), nên sửa được lỗi của chính nó.
