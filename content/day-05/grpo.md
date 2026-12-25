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

## Công thức và từng tham số

$$A_i=\frac{r_i-\text{mean}(r)}{\text{std}(r)}$$

$$\mathcal{L}=-\,\text{trung bình}\Big[\min\big(\rho A_i,\ \text{clip}(\rho,1-\epsilon,1+\epsilon)A_i\big)\Big]+\beta\,\text{KL}(\pi_\theta\,\|\,\pi_{\text{ref}})$$

| Ký hiệu | Nghĩa |
|---|---|
| $r_i$ | Điểm của câu thứ $i$ trong nhóm |
| mean(r) | Trung bình nhóm, đóng vai baseline thay cho Value model |
| std(r) | Độ phân tán của điểm trong nhóm |
| $A_i$ | Câu $i$ hơn hay kém mặt bằng, dùng chung cho mọi token của câu |
| $\rho,\ \epsilon$ | Ratio và vùng an toàn, y như CP5 |
| $\beta$ | Mức phạt khi đi xa bản gốc |

Phần min và clip không có gì mới so với PPO. Cái mới chỉ là **cách lấy $A$**, và KL được cộng thẳng vào loss thay vì trừ vào điểm.

**Vì sao trung bình nhóm thay được Value model?** Value model trả lời câu "với câu hỏi này, bình thường được mấy điểm?". Tám lần làm thử rồi lấy trung bình cũng trả lời đúng câu đó, bằng số liệu thật thay vì phỏng đoán. Điểm yếu là chỉ biết kỳ vọng của **cả câu**, không biết kỳ vọng ở từng vị trí.

**Vì sao mọi token dùng chung một tín hiệu mà vẫn học được?** Đây đúng là điều ta chê ở CP2. Nhưng viết nhiều câu cho nhiều đề thì nhiễu tự bù trừ: token vô thưởng vô phạt xuất hiện ở cả câu đúng lẫn câu sai nên lực đẩy và kéo gần như hòa. Token thật sự có ích xuất hiện ở câu đúng nhiều hơn nên dần được đẩy lên.

**Vì sao chia cho độ lệch chuẩn?** Để đề chấm thang 0 đến 1 và đề chấm thang 0 đến 10 cho tín hiệu cỡ ngang nhau. Mặt trái là nhóm có điểm gần như bằng nhau thì chênh lệch tí xíu cũng bị phóng to, nên một số biến thể sau này bỏ hẳn phép chia này.

## Điểm thưởng thường gồm những gì?

Thường là tổng của vài luật nhỏ. Ví dụ bài toán: đáp án đúng được 1 điểm, trình bày đúng định dạng được thêm 0,1. Phần phụ nên nhỏ hơn hẳn phần chính. Nếu định dạng cũng được 1 điểm, model sẽ học trình bày thật đẹp quanh một đáp án sai, vì như vậy dễ hơn nhiều.

## Vì sao độ khó quan trọng?

Bấm cho cả nhóm cùng đúng, rồi cùng sai. Advantage đều bằng 0. Không ai hơn ai thì không có gì để học, công viết cả nhóm thành ra bỏ phí.

Nên chọn câu hỏi mà model **lúc đúng lúc sai**. Cho model hiện tại làm thử, giữ những câu có tỉ lệ đúng ở khoảng giữa, và chọn lại khi nó giỏi lên.

## Nhóm to hay nhỏ?

Nhóm to thì trung bình đáng tin hơn và dễ có cả câu đúng lẫn câu sai để so. Đổi lại phải viết nhiều hơn cho mỗi câu hỏi, tức là chậm và tốn GPU hơn.

| | PPO | GRPO |
|---|---|---|
| Kỳ vọng lấy từ | Value model đoán | Trung bình nhóm |
| Tín hiệu | Riêng từng token | Chung cho cả câu |
| Số câu mỗi prompt | Một là đủ | Phải nhiều |
| Tốn ở đâu | Bộ nhớ, thêm một model phải train | Thời gian viết câu |

## Khi nào dùng?

**Hợp** với việc kiểm tra đúng sai được bằng luật: toán có đáp án, code có unit test, output phải đúng định dạng.

**Ít hợp** với việc theo gu như viết thơ hay tán gẫu, vì khó viết ra luật chấm. Vẫn có thể dùng Reward Model để chấm, nhưng khi đó reward hacking quay lại.

:::deep Code PyTorch
```python
r = torch.tensor(rewards, dtype=torch.float)   # [G], cùng một prompt
adv = (r - r.mean()) / (r.std() + 1e-6)        # [G]
# mỗi token của output i dùng adv[i]
# loss = -mean(min(ratio*adv, clip(ratio, 1-eps, 1+eps)*adv)) + beta * KL(π_θ || π_ref)
```
`torch.std` mặc định chia cho n − 1 nên kết quả hơi khác hình trên (chia cho n). Trong bài báo DeepSeekMath, KL được cộng thẳng vào loss thay vì trừ vào reward.
:::
