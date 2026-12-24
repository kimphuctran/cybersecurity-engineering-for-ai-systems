# Cybersecurity Engineering of AI Systems in Industrial Applications

[English](README.md) · [Français](README.fr.md) · [Nederlands](README.nl.md) · **Tiếng Việt**

Kim Phuc Tran · Univ. Lille, ENSAIT, GEMTEX  
**Sắp xuất bản tại Elsevier.**

Tải của một kho lạnh thay đổi. Mô hình mới khớp với số đo gần đây hơn nhưng lại bỏ sót sự cố tăng nhiệt. Người vận hành có nên chấp nhận bản cập nhật?

Với **CyberLab**, sinh viên có thể phân tích từng thành phần của điểm số, thay đổi mục tiêu học và xác định cần bằng chứng gì trước khi đưa mô hình vào vận hành. Bộ học liệu bao quát 14 chương của sách qua 36 tình huống tương tác và năm bài thực hành Python.

[Tải CyberLab.html](https://github.com/kimphuctran/cybersecurity-engineering-for-ai-systems/raw/refs/heads/master/CyberLab.html) · [Xem 43 ảnh giao diện](docs/gallery.md) · [Tìm tình huống theo chương](docs/cases.md) · [Hướng dẫn giảng dạy](docs/teaching.md)

## Khả năng giải thích từ khâu thiết kế và cơ chế học lấy con người làm trung tâm

Lưu [CyberLab.html](CyberLab.html) rồi mở trong trình duyệt. Cả 36 tình huống đều chạy ngoại tuyến. Hãy bắt đầu với **XAI × HCLM** và chọn **Ghim kết quả** để lưu lần chạy đầu làm mốc so sánh.

[![Mô hình mới khớp dữ liệu hơn nhưng bỏ sót tín hiệu sự cố cần phát hiện](docs/cyberlab-bridge.webp)](docs/gallery.md)

Mô hình đang vận hành cho quan sát hiện tại 0,800 điểm. Độ lệch nhiệt độ đóng góp 0,560 điểm và chênh lệch giữa các cảm biến đóng góp 0,240 điểm. Điều chỉnh trọng số nhiệt độ theo đề xuất giúp giảm mất mát huấn luyện từ 0,072 xuống 0,018. Một phép thử tăng nhiệt riêng cho thấy cái giá của cải thiện này.

| Lần thử | Trọng số rủi ro λ | Phép thử cần bảo toàn, tối thiểu 0,750 | Điểm đang áp dụng | Quyết định |
|---|---:|---:|---:|---|
| Đề xuất ban đầu | 0,4 | 0,662 | 0,800 | Giữ mô hình hiện tại |
| [Tăng trọng số rủi ro](docs/cyberlab-bridge-review.webp) | 1,8 | 0,767 | 0,800 | Chờ người duyệt |
| [Phê duyệt thay đổi](docs/cyberlab-bridge-approved.webp) | 1,8 | 0,767 | 0,733 | Dùng trọng số mới |

Trong phép thử cần bảo toàn, độ lệch nhiệt độ là 5 °C và chênh lệch giữa các cảm biến là 1 °C. Ở quan sát hiện tại, hai giá trị lần lượt là 4 °C và 1,6 °C. Vì vậy, điểm đang áp dụng có thể giảm xuống dưới ngưỡng cảnh báo trong khi mô hình mới vẫn phát hiện được sự cố trong phép thử.

| XAI từ khâu thiết kế · §4.5 | HCLM · §8.7 |
|---|---|
| [![Đóng góp của từng thành phần vào điểm số](docs/cyberlab-xai.webp)](docs/cyberlab-xai.webp) | [![Đóng góp của từng thành phần trong một bước học](docs/cyberlab-hclm.webp)](docs/cyberlab-hclm.webp) |
| Hệ thống cộng bốn thành phần hiển thị trên màn hình. Đặt phần nhiệt độ vượt ngưỡng về 0 và xem những thành phần nào còn đóng góp. | Xem xét các thành phần nhiệm vụ, thông tin, cấu trúc và rủi ro trong một bước học. Đổi độ lớn bước học rồi kiểm tra xem hệ thống còn phản ứng với sự cố hay không. |

## Khám phá các tình huống

| Chủ đề | Số tình huống | Câu hỏi thảo luận |
|---|---:|---|
| [XAI và HCLM](docs/gallery.md#xai-by-design-and-hclm) | 7 | Lời giải thích có thể trở nên sai lệch trong khi điểm số vẫn giữ nguyên không? |
| [Hệ thống công nghiệp](docs/gallery.md#industrial-systems) | 6 | Xe hoặc robot kho hàng có thể dừng trong giới hạn thời gian hay quãng đường cho phép không? |
| [Bảo đảm độ tin cậy của AI](docs/gallery.md#ai-assurance) | 6 | Quyền đọc tài liệu có bao gồm quyền gửi nội dung cho người khác không? |
| [Khôi phục sau sự cố](docs/gallery.md#incident-recovery) | 8 | Có thể khởi động lại những dịch vụ nào khi chưa khôi phục được giám sát từ xa? |
| [Bài toán thiết kế kỹ thuật](docs/gallery.md#engineering-design-problems) | 9 | Nếu mất thông báo xác nhận, bằng chứng nào cho thấy bên nhận chỉ thực hiện thao tác một lần? |

| Robot kho hàng · §11.10 | Đội xe kết nối · §§13.5–13.6 |
|---|---|
| [![Quãng đường dừng và hiệu lực của quyền đã cấp](docs/cyberlab-robot.webp)](docs/cyberlab-robot.webp) | [![Khôi phục hoạt động tại mười hai cơ sở](docs/cyberlab-fleet.webp)](docs/cyberlab-fleet.webp) |

Mỗi tình huống có biểu đồ cập nhật trực tiếp, diễn biến ra quyết định, bài tập và giả định của mô hình. Mỗi lần chỉ thay đổi một đầu vào, rồi chọn **Xuất JSON** để lưu cả kết quả đã ghim và kết quả hiện tại. [Danh mục tình huống](docs/cases.md) cũng liên kết 15 bài toán thiết kế có lời giải ở Phụ lục D với các thí nghiệm tương ứng.

## Chạy các bài thực hành Python

Dùng Python 3.12 cho năm thí nghiệm bổ sung trên máy cá nhân.

```bash
git clone https://github.com/kimphuctran/cybersecurity-engineering-for-ai-systems.git
cd cybersecurity-engineering-for-ai-systems
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python cyberlab.py
```

Mở [bảng điều khiển Python](http://127.0.0.1:8000) hoặc [trình duyệt tình huống](http://127.0.0.1:8000/cases.html#bridge). Cả hai chạy trên cùng một máy chủ cục bộ. Bảng điều khiển tính toán từng thí nghiệm bằng Python và có thể xuất kết quả sang JSON.

| Bài thực hành | Mục tiêu học tập | Chủ đề trong sách |
|---|---|---|
| Giám sát tuần tự | Hiệu chuẩn cảnh báo theo từng lượt và so sánh bốn biểu đồ kiểm soát | Bằng chứng thống kê tuần tự |
| Chuỗi lạnh công nghiệp | So sánh thời hạn, cách lấy mẫu và chính sách phản ứng | Cảm biến và an toàn công nghiệp |
| Quản trị thực thi | Kiểm tra quyền được cấp, định danh chính xác của thành phần, việc thu hồi quyền và tính lũy đẳng khi thực thi | Quyền của công cụ và triển khai an toàn |
| Phát hiện bất thường bằng mô hình học máy | Huấn luyện trên dữ liệu bình thường và đánh giá trên một tập thử tổng hợp riêng | Dấu hiệu bất thường do mô hình học được |
| Khôi phục đội xe | So sánh mức sẵn sàng của dịch vụ, mức phơi nhiễm và năng lực giám sát | Khôi phục sau sự cố |

[![Kết quả giám sát tuần tự](docs/cyberlab-monitoring.webp)](docs/gallery.md#python-labs)

[Hướng dẫn giảng dạy](docs/teaching.md) gồm bài trình diễn 20 phút, buổi thực hành ba giờ và tiêu chí đánh giá.

## Tái lập các nghiên cứu tính toán đi kèm sách

```bash
python code/reproduce.py --out results/numerics
python code/case_studies.py
python -m unittest discover -s code -p 'test_*.py'
python -m unittest discover -s tests
```

Thư mục `code/` chứa mã tính toán và các chức năng cấp quyền cục bộ đi kèm sách. CyberLab gọi trực tiếp các chức năng này trong bốn bài thực hành và bổ sung một bài dùng Isolation Forest chỉ huấn luyện trên dữ liệu bình thường. Mã đi kèm tạo các tệp trong `results/`. Dữ liệu giảng dạy mặc định đều là dữ liệu tổng hợp có thể tái tạo. Báo cáo đầy đủ về tính toán và khôi phục mô tả các thiết lập cùng phép kiểm tra.

### Tạo lại và kiểm tra trình duyệt tình huống ngoại tuyến

Sau khi chỉnh sửa trong `web/`, hãy tạo lại tệp HTML độc lập và chạy các phép kiểm tra. Các bài kiểm thử JavaScript dùng Node.js và những mô-đun có sẵn.

```bash
python build_offline.py
node tests/cases.test.js
python -m unittest discover -s tests
```

### Phân tích ICS-NAD ngoại tuyến

Các chương trình nghiên cứu tùy chọn trong `code/ics_nad_experiment.py` và `code/icsnad_improved/` dùng tệp CSV có nhãn do người nghiên cứu tải về máy. Tệp `public_data/ics_nad/provenance.json` ghi thông tin định danh và nguồn tải của [bộ dữ liệu ICS-NAD](https://doi.org/10.57760/sciencedb.25938). Đặt hai tệp CSV có tên tương ứng vào thư mục đó, rồi chạy `python code/audit_ics_nad.py` và `python code/ics_nad_experiment.py`. Các chương trình chẩn đoán bổ sung chạy độc lập. Hãy xem giả định về cách chia dữ liệu của từng chương trình trước khi so sánh kết quả. Kho mã không phân phối lại các tệp CSV. Ứng dụng giảng dạy không thu thập lưu lượng hay quét mạng đang hoạt động.

## Phạm vi

CyberLab dùng dữ liệu tổng hợp cho lớp học. Các sự cố được nêu tên gợi mở câu hỏi về khôi phục hoạt động. Thời gian, chi phí và kết quả mô phỏng chỉ có tính minh họa. Cần có bằng chứng độc lập để đánh giá hệ thống đang vận hành hoặc xác định nguyên nhân cảnh báo. Bản thảo sách được lưu riêng.

[Kim Phuc Tran · Trang học thuật](https://sites.google.com/view/kim-phuc-tran)
