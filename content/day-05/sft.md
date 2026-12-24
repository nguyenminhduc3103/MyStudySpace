:::key
Base model chỉ biết **đoán tiếp văn bản internet**. SFT cho nó xem hàng nghìn cặp câu hỏi và câu trả lời mẫu để học cách trả lời.
:::

## Cơ chế

Vẫn là next-token prediction như pre-training. Khác một điểm quan trọng: **chỉ tính loss trên phần response**. Token của prompt có nhãn `-100` nên bị bỏ qua.

$$\mathcal{L}_{\text{SFT}}=-\frac{1}{|y|}\sum_{t}\log \pi_\theta(y_t\mid x,\,y_{<t})$$

Đọc là: với mỗi token trong câu trả lời mẫu $y$, model gán xác suất càng cao thì loss càng thấp.

## Thử xem token nào được tính loss

:::widget sft-mask
:::

## Khi nào dùng

Luôn là bước đầu tiên. Vài nghìn mẫu sạch thường tốt hơn hàng trăm nghìn mẫu bẩn.

Giới hạn của SFT là nó chỉ dạy **bắt chước**. Model không biết câu nào *tốt hơn* câu nào, và không học được từ lỗi của chính nó. Vì vậy mới cần các bước sau.

:::deep Code PyTorch
```python
import torch.nn.functional as F
# logits: [B, T, V]   input_ids: [B, T]
labels = input_ids.clone()
labels[:, :prompt_len] = -100            # bỏ loss trên prompt
shift_logits = logits[:, :-1, :]         # vị trí t dự đoán token t+1
shift_labels = labels[:, 1:]
loss = F.cross_entropy(
    shift_logits.reshape(-1, shift_logits.size(-1)),
    shift_labels.reshape(-1),
    ignore_index=-100)
```
Trong TRL, `SFTTrainer` làm việc này khi bạn dùng chat template và chọn chỉ tính loss trên phần assistant.
:::
