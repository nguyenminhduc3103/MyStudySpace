:::key
Sinh câu trả lời là một ván chơi: mỗi token là một **nước đi**, hết câu mới biết **điểm**.
:::

## RL là gì, nói đơn giản?

Reinforcement learning là học bằng cách **thử rồi nhận điểm**. Không ai đưa đáp án mẫu. Bạn làm, được khen hoặc bị chê, rồi lần sau điều chỉnh.

:::example Ví dụ đời thường
Dạy chó ngồi. Bạn không cầm chân nó đặt vào đúng tư thế từng chút một. Bạn đợi nó tự làm, ngồi thì cho bánh, không ngồi thì thôi. Sau nhiều lần, nó ngồi thường xuyên hơn vì việc đó hay được bánh.
:::

SFT thì khác: giống tập viết theo mẫu, từng nét đều có sẵn để tô lại.

## Dịch từ RL sang LLM

Lấy câu hỏi "Trời hôm nay thế nào?" và model đang viết dở "Hôm nay trời". Lúc này:

| Trong RL | Trong LLM | Ở ví dụ trên |
|---|---|---|
| State (tình huống) | Câu hỏi cộng các token đã viết | "Trời hôm nay thế nào? Hôm nay trời" |
| Action (nước đi) | Token tiếp theo | "nắng", "mưa", "đẹp"... |
| Policy (cách chơi) | Chính là LLM | Xác suất cho từng từ có thể viết tiếp |
| Episode (một ván) | Một lần viết trọn câu trả lời | Từ đầu tới khi dừng |
| Reward (điểm) | Điểm của Reward Model | Có sau khi viết xong |

"Train policy" nghe lạ, nhưng nghĩa chỉ là chỉnh LLM để nó hay chọn những token dẫn tới câu trả lời điểm cao.

## Mục tiêu viết thành công thức

$$J(\theta)=\mathbb{E}_{\,y\sim\pi_\theta(\cdot\mid x)}\big[R(x,y)\big]$$

| Ký hiệu | Nghĩa |
|---|---|
| $x$ | Câu hỏi |
| $y\sim\pi_\theta$ | Câu trả lời do policy **tự viết ra**, mỗi lần có thể một khác |
| $R(x,y)$ | Điểm của câu trả lời đó |
| $\mathbb{E}$ | Trung bình trên rất nhiều lần viết |
| $J(\theta)$ | Điểm trung bình của policy, thứ ta muốn tăng |

Đọc bằng lời: chỉnh trọng số $\theta$ để **trung bình** các câu model viết ra được điểm cao.

:::example
Với một câu hỏi, policy viết câu tốt (9 điểm) với xác suất 30% và câu dở (4 điểm) với xác suất 70%. Điểm trung bình là 0,3 × 9 + 0,7 × 4 = **5,5**. Train để tỉ lệ thành 60 và 40 thì được **7,0**. Hai câu trả lời vẫn vậy, chỉ có **tần suất** thay đổi.
:::

**Vì sao là trung bình mà không phải câu tốt nhất?** Vì người dùng nhận một câu bất kỳ, không phải câu hay nhất trong một trăm lần thử. Ta cần model tốt một cách ổn định.

**Vì sao phải để model chọn ngẫu nhiên theo xác suất?** Nếu lúc nào nó cũng chọn token chắc nhất thì mỗi câu hỏi chỉ có một câu trả lời, không có gì để so. Phải thử vài hướng khác nhau mới biết hướng nào hơn. Đó là **khám phá** (exploration).

## Cái khó: điểm đến rất muộn

Model viết 200 token rồi mới nhận **một** con số cho cả câu. Giống đá xong cả trận mới biết thắng thua: cú chuyền nào có công, pha nào có lỗi? Câu hỏi này theo ta tới tận CP4.

Riêng KL penalty, khoản phạt vì nói khác model gốc, thì có ở mọi token. CP3 sẽ nói kỹ.

## Bốn model, bốn vai

- **Policy:** người chơi. Đây là model ta muốn giỏi lên, nên nó được train.
- **Reward Model:** trọng tài chấm điểm. Phải **đóng băng**, vì thước đo mà thay đổi giữa chừng thì điểm hôm nay không so được với hôm qua.
- **Reference:** bản chụp của model lúc chưa chơi, dùng để biết policy đã đi xa bao nhiêu. Cũng **đóng băng**.
- **Value model:** bình luận viên, đoán giữa trận xem kết quả sẽ thế nào. Nó được train, vì người chơi đang thay đổi thì dự đoán cũng phải cập nhật theo.

:::widget four-models
:::

Vì sao policy và reference phải tách làm hai, dù lúc đầu giống hệt nhau? Vì policy thay đổi sau mỗi bước. Không giữ lại một bản chụp thì không còn gì để biết nó đã đi xa tới đâu.

## Vì sao không SFT tiếp cho xong?

Muốn SFT thì phải biết token đúng ở từng vị trí. Reward Model chỉ nói "cả câu được 6 điểm", không chỉ ra phải sửa chữ nào, nên không có gì để làm nhãn.

RL còn có một điểm lợi: model học từ câu **do chính nó viết ra**, gọi là **on-policy**. Lỗi nó hay mắc sẽ xuất hiện trong bài và bị trừ điểm. SFT chỉ cho xem bài của người khác, nên lỗi riêng của nó có thể không bao giờ được nhắc tới.
