# Nền Tảng Cửa Hàng Sách Nói (Audiobook Store Platform)
Một ứng dụng cửa hàng sách nói toàn diện được xây dựng bằng backend Node.js và frontend React. Nền tảng này cho phép người dùng duyệt, mua và nghe sách nói, đồng thời cung cấp công cụ quản lý cho quản trị viên, quản lý và tác giả.

## Tính Năng

### Tính Năng Cho Người Dùng/Khách Hàng
- Đăng ký người dùng, đăng nhập và xác thực (dựa trên JWT).
- Duyệt và tìm kiếm sách nói với tìm kiếm ngữ nghĩa và bộ lọc.
- Thêm sách nói vào giỏ hàng và danh sách yêu thích.
- Mua sách nói sử dụng cổng thanh toán.
- Nghe bản demo và nội dung âm thanh đầy đủ.
- Quản lý thư viện cá nhân và tiến độ nghe.
- Để lại đánh giá, xếp hạng và báo cáo nội dung.
- Nhận thông báo và quản lý hồ sơ cá nhân.

### Tính Năng Cho Tác Giả
- Đăng ký làm tác giả và quản lý hồ sơ (tiểu sử, chi tiết ngân hàng, liên kết xã hội).
- Tải lên và quản lý sách nói (bao gồm tải lên file lớn theo phần).
- Theo dõi hiệu suất sách nói (thống kê, doanh thu, lượt nghe).

### Tính Năng Cho Quản Lý/Quản Trị Viên
- Bảng điều khiển với phân tích (doanh thu, thống kê người dùng).
- Quản lý sách nói (phê duyệt/từ chối, chỉnh sửa, xóa).
- Quản lý tác giả (phê duyệt/từ chối, đình chỉ).
- Xử lý đơn hàng, mã giảm giá và hoàn tiền.
- Quản lý đánh giá (xử lý báo cáo, xóa đánh giá không hợp lệ).
- Quản lý khách hàng và nhật ký hoạt động.
- Hỗ trợ chat thời gian thực qua Socket.IO.

### Tính Năng Bổ Sung
- Tìm kiếm dựa trên AI với embeddings (OpenAI + Pinecone).
- Ghi nhật ký và xử lý lỗi (Winston).

## Công Nghệ Sử Dụng

### Backend
- Node.js với Express.js
- MongoDB (Mongoose ORM)
- Xác thực: JWT, bcrypt
- Tìm kiếm: Pinecone (cơ sở dữ liệu vector) + embeddings OpenAI
- Socket.IO cho chat thời gian thực
- Tải lên file: Multer (với hỗ trợ phần)
- Ghi nhật ký: Winston
- Khác: Nodemailer

### Frontend
- React.js với Vite
- Giao diện: Tailwind CSS, React Toastify, Recharts
- API: Axios với interceptors
- Thời gian thực: Socket.IO client

## Yêu Cầu Tiên Quyết

- Node.js >= 18.x
- MongoDB >= 5.x (local hoặc Atlas)
- Khóa API OpenAI
- Khóa API Pinecone
- SMTP Gmail cho email

## Hướng Dẫn Cài Đặt

### 1. Clone Repository
Sao chép mã nguồn từ repository:
```
git clone https://github.com/Tuanphan123/Audiobookly.git
```

### 2. Cài Đặt Backend
Di chuyển vào thư mục backend:
```
cd backend
```

Cài đặt các dependencies:
```
npm install
```

Tạo file `.env` dựa trên mẫu `.env.example` và điền các biến môi trường cần thiết (ví dụ: MONGODB_URI, OPENAI_API_KEY, PINECONE_API_KEY, v.v.).

Kết nối cơ sở dữ liệu:
- Chạy MongoDB

Chạy server ở chế độ development:
```
npm run dev
```

### 3. Cài Đặt Frontend
Di chuyển vào thư mục frontend:
```
cd ../frontend
```

Cài đặt các dependencies:
```
npm install
```

Tạo file `.env` dựa trên mẫu `.env.example` và điền biến `VITE_API_URL` (ví dụ: http://localhost:5000/api).

Chạy ứng dụng ở chế độ development:
```
npm run dev
```
### 4. Kiểm Tra
- Truy cập backend: http://localhost:5000
- Truy cập frontend: http://localhost:5173 (hoặc port Vite)

Nếu gặp lỗi, kiểm tra logs trong thư mục `logs` của backend.""")