:::key
PPO mạnh nhưng **nặng, chậm và khó chỉnh**. Đó là lý do nhiều nhóm tìm đường khác.
:::

## Nhìn lại cả vòng PPO

Ghép các bài trước lại, một vòng train gồm:

1. Policy viết một loạt câu trả lời.
2. Reward Model chấm điểm từng câu.
3. Reference cho biết policy đã đi xa bao nhiêu, trừ điểm KL.
4. Value model đoán kỳ vọng ở từng token, từ đó ra advantage.
5. Cập nhật policy có clipping, cập nhật luôn Value model. Rồi quay lại bước 1.

Mỗi bước đều hợp lý. Rắc rối đến từ việc phải chạy **tất cả cùng lúc**.

## Bốn điểm yếu

**Tốn bộ nhớ.** Có tới 4 model: policy, reference, reward và value. Riêng hai model được train còn cần thêm chỗ cho gradient, optimizer và các kết quả trung gian (activation).

**Chậm.** Câu trả lời phải viết từng token, token sau chờ token trước. Không thể nhảy thẳng tới cuối, nên GPU mạnh cũng phải đợi.

**Nhiều núm chỉnh.** β, ε, γ, λ, learning rate, số lượt học trên mỗi batch. Vặn một núm có thể làm núm khác hết hợp.

**Dễ đổ dây chuyền.** Value model đoán sai thì advantage sai. Advantage sai thì policy tăng nhầm token dở. Policy dở thì viết ra dữ liệu dở, và Value model lại càng khó đoán.

:::example Ví dụ đời thường
Giống điều hành một bếp nhà hàng bốn người: đầu bếp, người nếm, người giữ công thức gốc và người đoán khách có hài lòng không. Đủ người thì món rất tinh. Nhưng tốn chỗ, phải nấu xong mới nếm được, và một người đoán sai là cả bếp chỉnh sai theo.
:::

## Tốn bao nhiêu VRAM?

Mẹo nhẩm nhanh: ở định dạng BF16, mỗi tham số tốn 2 byte. Vậy **số tỉ tham số × 2 = số GB** cho trọng số.

:::example
Model 7B tốn khoảng 7 × 2 = 14 GB. PPO với 4 model cùng cỡ là 4 × 14 = **56 GB**, chưa tính optimizer và activation. Một card 32 GB đã không chứa nổi riêng phần trọng số.
:::

:::widget vram
:::

Vừa trọng số chưa phải là chạy được. Nếu trọng số chiếm 24 GB trên card 32 GB, phần còn lại rất dễ bị optimizer, gradient và activation ăn hết.

## Dấu hiệu nên để ý khi train

- Value loss không giảm hoặc tăng vọt: người đoán đang lạc.
- KL tăng nhanh: policy đang rời xa bản gốc.
- Reward tăng đều mà đọc output thấy dở: khả năng cao là reward hacking.

## Vậy PPO còn đáng dùng không?

Còn, khi bạn cần model **tự thử câu mới rồi học từ phản hồi**, có Reward Model tốt và có đủ máy cùng người theo dõi. Nếu chỉ có một GPU và một tập cặp so sánh sẵn, có đường nhẹ hơn nhiều.

Con đường đó bắt đầu từ một câu hỏi: đã có dữ liệu "A hay hơn B", sao phải train trọng tài rồi mới train người chơi? Dạy thẳng người chơi từ dữ liệu đó được không? Được, và đó là **DPO** ở bài sau.
