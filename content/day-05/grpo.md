:::key
Cho cùng một câu hỏi, viết **một nhóm** câu trả lời. Câu nào hơn điểm trung bình của nhóm thì được đẩy lên. Không cần Value model.
:::

## Bỏ người đoán, dùng cả lớp làm mốc

PPO cần Value model để biết mức kỳ vọng. Model này vừa tốn bộ nhớ vừa hay đoán sai. GRPO thay nó bằng một cách rất đời: muốn biết câu hỏi khó tới đâu, cứ **làm thử nhiều lần rồi lấy trung bình**.

:::example Ví dụ đời thường
Bạn được 7 điểm một bài kiểm tra. Tốt hay tệ? Nếu cả lớp trung bình 5 thì rất tốt, nếu trung bình 9 thì đáng lo. Không cần chuyên gia dự đoán độ khó của đề, chỉ cần nhìn điểm cả lớp.
:::

Ở đây "cả lớp" là nhiều câu trả lời do **chính model** viết cho cùng một câu hỏi.

## Một vòng GRPO

1. Lấy một câu hỏi, cho model viết một nhóm câu trả lời, ví dụ 8 câu.
2. Chấm từng câu. Với toán thì so đáp án, đúng 1, sai 0.
3. Tính trung bình của nhóm. Câu trên trung bình được đẩy lên, câu dưới bị kéo xuống.
4. Cập nhật policy, vẫn dùng ratio và clipping như PPO.

Bước 3 còn chia cho độ lệch chuẩn, tức mức phân tán của điểm trong nhóm, để nhóm nào cũng cho tín hiệu cỡ tương đương nhau. Mọi token trong cùng một câu nhận chung một tín hiệu.

:::example
Bốn câu được 1, 0, 0, 1. Trung bình 0,5, độ lệch chuẩn 0,5. Câu đúng nhận (1 − 0,5) / 0,5 = **+1**, câu sai nhận **−1**.

Nếu chỉ một câu đúng, trung bình là 0,25. Câu đúng vượt xa mặt bằng nên nhận khoảng **+1,73**, còn mỗi câu sai chỉ bị khoảng −0,58. Lời giải đúng mà hiếm thì được khuyến khích mạnh hơn.
:::

:::widget grpo
:::

## Vì sao độ khó quan trọng?

Bấm cho cả nhóm cùng đúng, rồi cùng sai. Advantage đều bằng 0. Không ai hơn ai thì không có gì để học, công viết cả nhóm thành ra bỏ phí.

Nên chọn câu hỏi mà model **lúc đúng lúc sai**. Cho model hiện tại làm thử, giữ những câu có tỉ lệ đúng ở khoảng giữa, và chọn lại khi nó giỏi lên.

## Nhóm to hay nhỏ?

Nhóm to thì trung bình đáng tin hơn và dễ có cả câu đúng lẫn câu sai để so. Đổi lại phải viết nhiều hơn cho mỗi câu hỏi, tức là chậm và tốn GPU hơn.

## Khi nào dùng?

**Hợp** với việc kiểm tra đúng sai được bằng luật: toán có đáp án, code có unit test, output phải đúng định dạng.

**Ít hợp** với việc theo gu như viết thơ hay tán gẫu, vì khó viết ra luật chấm. Vẫn có thể dùng Reward Model để chấm, nhưng khi đó reward hacking quay lại.

:::deep Công thức, nếu bạn muốn xem
$$A_i=\frac{r_i-\text{mean}(r)}{\text{std}(r)}$$

$r_i$ là điểm của câu thứ $i$ trong nhóm. Mọi token của câu đó dùng chung $A_i$.
:::

:::deep Code PyTorch
```python
r = torch.tensor(rewards, dtype=torch.float)   # [G], cùng một prompt
adv = (r - r.mean()) / (r.std() + 1e-6)        # [G]
# mỗi token của output i dùng adv[i]
# loss = -mean(min(ratio*adv, clip(ratio, 1-eps, 1+eps)*adv)) + beta * KL(π_θ || π_ref)
```
`torch.std` mặc định chia cho n − 1 nên kết quả hơi khác hình trên (chia cho n). Trong bài báo DeepSeekMath, KL được cộng thẳng vào loss thay vì trừ vào reward.
:::
