:::key
Câu được thưởng cao thì **tăng** xác suất mọi token của nó, thưởng thấp thì **giảm**. Giống SFT nhưng mỗi câu được nhân với phần thưởng.
:::

## Công thức

$$\nabla_\theta J=\mathbb{E}\Big[\sum_t \nabla_\theta\log\pi_\theta(y_t\mid s_t)\cdot (R-b)\Big]$$

$R$ là phần thưởng của câu, $b$ là **baseline**, tức mức điểm bạn kỳ vọng.

## Vì sao cần baseline?

Nếu mọi câu đều được $R>0$ thì mọi câu đều bị đẩy lên, chỉ khác mức độ, nên tín hiệu rất nhiễu. Trừ baseline đi thì chỉ câu **tốt hơn kỳ vọng** mới được đẩy lên.

:::widget baseline
:::

Baseline tốt nhất là giá trị kỳ vọng tại từng vị trí. CP4 dùng một model riêng để dự đoán nó: **Value model**.
