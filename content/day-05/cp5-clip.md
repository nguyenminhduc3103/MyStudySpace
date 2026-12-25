:::key
Viết bài mới rất tốn thời gian nên ta muốn học nhiều lần trên cùng một xấp bài. Clipping **chặn policy đi quá xa** so với lúc viết xấp bài đó.
:::

## Vì sao muốn dùng lại dữ liệu?

Mỗi vòng PPO, policy phải viết ra hàng loạt câu trả lời, từng token một. Đây là phần **đắt nhất**. Viết xong mà chỉ học một lần rồi bỏ thì rất phí, nên ta học vài lượt trên cùng một batch.

## Dùng lại thì nguy hiểm ở đâu?

Lời khen chê trong batch được tính cho **policy cũ**, người đã viết ra nó. Sau vài lượt chỉnh, policy đã khác, và lời khen chê đó dần hết đúng.

:::example Ví dụ đời thường
Huấn luyện viên xem video trận tuần trước và bảo "dâng cao hơn chút". Bạn chỉnh theo, tốt. Nhưng xem lại đúng video đó mười lần rồi lần nào cũng dâng thêm, bạn sẽ bỏ trống cả sân nhà. Lời khuyên chỉ đúng với vị trí của bạn **trong video**.
:::

## Ratio: đã thay đổi bao nhiêu?

Với mỗi token, lấy xác suất bây giờ chia cho xác suất lúc viết batch, gọi là **ratio**:

- Bằng 1: chưa đổi gì.
- Bằng 1,5: token này giờ dễ được chọn gấp rưỡi.
- Bằng 0,8: khó được chọn hơn trước.

## Clipping: đủ rồi thì thôi

PPO đặt một vùng an toàn quanh số 1, thường từ 0,8 đến 1,2 (ε = 0,2). Token tốt đã được đẩy lên quá 1,2 thì **không còn thưởng thêm**, gradient của nó bằng 0. Nó không bị phạt, chỉ là hết động lực đi tiếp với batch này. Muốn tăng nữa thì phải viết batch mới và được chấm lại.

Còn khi policy đi **sai hướng** thì sao, ví dụ token xấu mà xác suất lại tăng? Lúc đó không chặn gì cả, phạt đủ để kéo về. PPO luôn lấy con số **bi quan hơn** trong hai cách tính: lời thì giới hạn, lỗ thì tính hết.

:::example
Token tốt, advantage +2, ratio 1,5: tính thường được 3, tính với ratio chặn ở 1,2 được 2,4. Lấy **2,4**, bị chặn.

Token xấu, advantage −2, ratio 1,5: tính thường được −3, tính chặn được −2,4. Lấy **−3**, không chặn.
:::

:::widget ppo-clip
:::

## Chọn ε

- **Quá nhỏ:** nhích một chút đã bị chặn, học rất chậm và phí dữ liệu.
- **Quá lớn:** chặn cũng như không, policy có thể đi xa tới mức lời khen chê cũ sai hẳn và training mất ổn định.

## Khác gì KL penalty?

Cả hai đều giữ policy lại, nhưng so với hai mốc khác nhau:

| | KL penalty (CP3) | Clipping |
|---|---|---|
| So với ai | Model SFT gốc, đóng băng | Policy vừa viết ra batch này |
| Kiểm soát | Tổng quãng đường **từ đầu tới giờ** | Độ dài **mỗi bước** |
| Hình dung | Dây buộc vào nhà | Không bước quá dài kẻo ngã |

Cần cả hai: bước nào cũng ngắn thì đi mãi vẫn có thể lạc rất xa nhà.

:::deep Công thức, nếu bạn muốn xem
$$\rho_t=\frac{\pi_\theta(y_t\mid s_t)}{\pi_{\text{old}}(y_t\mid s_t)}$$

$$\mathcal{L}^{\text{CLIP}}=\min\big(\rho_t A_t,\ \text{clip}(\rho_t,\,1-\epsilon,\,1+\epsilon)\,A_t\big)$$

$\rho_t$ là ratio, $A_t$ là advantage từ CP4. Hàm clip ép ratio nằm trong vùng an toàn, còn min chọn con số bi quan hơn.
:::

:::deep Code PyTorch
```python
ratio = torch.exp(logp_new - logp_old)                # [B, T]
pg1 = ratio * adv
pg2 = torch.clamp(ratio, 1 - eps, 1 + eps) * adv
policy_loss = -(torch.min(pg1, pg2) * mask).sum() / mask.sum()
value_loss = ((v_new - returns) ** 2 * mask).sum() / mask.sum()
loss = policy_loss + 0.5 * value_loss
```
:::
