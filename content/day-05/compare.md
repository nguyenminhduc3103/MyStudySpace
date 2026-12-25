:::key
SFT luôn đi trước. Sau đó: có **cặp so sánh** thì DPO, có **đáp án kiểm chứng được** thì GRPO, cần tối ưu sâu và có hạ tầng lớn thì PPO.
:::

## Bốn phương pháp qua một hình ảnh

Tưởng tượng bạn đào tạo một đầu bếp mới:

- **SFT:** đưa công thức mẫu, làm theo y hệt.
- **PPO:** cho tự nấu, có giám khảo nếm và chấm, có người đoán trước món này sẽ được mấy điểm.
- **DPO:** không nấu, chỉ xem các cặp món kèm ghi chú "món này được thích hơn món kia" rồi rút kinh nghiệm.
- **GRPO:** nấu cùng một món nhiều lần, so các đĩa với nhau, đĩa nào trên trung bình thì làm giống vậy.

:::widget pipeline
:::

## Đặt cạnh nhau

| Phương pháp | Dữ liệu cần | Học từ đâu | Tự viết câu mới khi train? |
|---|---|---|---|
| SFT | Câu hỏi và câu trả lời mẫu | Bắt chước từng token | Không |
| PPO-RLHF | Câu hỏi và Reward Model | Hơn kém so với dự đoán của Value model | Có |
| DPO | Câu hỏi, chosen, rejected | Khoảng cách giữa câu tốt và câu kém | Không |
| GRPO | Câu hỏi và cách chấm | Hơn kém so với trung bình nhóm | Có |

Cột cuối đáng chú ý nhất. Phương pháp **có tự viết** thì khám phá được cách làm mới và sửa lỗi của chính mình, nhưng chậm. Phương pháp **không tự viết** thì nhanh, nhẹ, nhưng chỉ giỏi trong phạm vi dữ liệu bạn đưa.

PPO và GRPO là họ hàng gần: cùng học từ câu tự viết, cùng xét "tốt hơn kỳ vọng bao nhiêu". Chúng chỉ khác cách lấy kỳ vọng.

## Chọn cách nào? Hỏi ba câu

1. **Model đã biết trả lời đúng định dạng chưa?** Chưa thì SFT trước, các bước sau đều cần nền này.
2. **Bạn chấm được đúng sai bằng luật không?** Được, như toán hay code có test, thì GRPO.
3. **Không chấm được bằng luật, nhưng nói được câu nào hay hơn?** Có sẵn cặp so sánh thì DPO. Muốn model tự viết và nhận phản hồi liên tục, lại có đủ máy và người, thì PPO.

:::example Ba tình huống
**Chatbot trả lời dài dòng, có 3.000 cặp câu ngắn thắng câu dài.** Đây là chuyện gu và đã có cặp so sánh, nên dùng DPO với LoRA.

**Viết hàm Python vượt qua unit test.** Chạy test là biết đúng sai, nên dùng GRPO. Test phải đủ chặt, nếu không model sẽ trả sẵn kết quả để qua bài.

**Chỉ có base model và một bộ hỏi đáp.** SFT trước đã.
:::

## Số model phải giữ khi train

:::widget model-count
:::

Với một GPU, con số này thường quyết định thay bạn. SFT, DPO với LoRA và GRPO trên model nhỏ là khả thi. PPO đủ bốn model thì khó.

## Dù chọn cách nào

- Giữ lại một phần dữ liệu để kiểm tra, đừng train hết.
- So với bản trước khi train, trên **cùng một bộ câu hỏi**.
- Tự đọc output. Loss đẹp không thay được việc đọc.

:::deep Bài báo gốc
- [InstructGPT (RLHF), 2203.02155](https://arxiv.org/abs/2203.02155)
- [GAE, 1506.02438](https://arxiv.org/abs/1506.02438)
- [PPO, 1707.06347](https://arxiv.org/abs/1707.06347)
- [DPO, 2305.18290](https://arxiv.org/abs/2305.18290)
- [GRPO trong DeepSeekMath, 2402.03300](https://arxiv.org/abs/2402.03300)
- [Tài liệu TRL](https://huggingface.co/docs/trl)
:::
