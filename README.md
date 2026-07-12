# Nền tảng Nhắn tin và Gọi điện thời gian thực

## Demo

- Video demo: [Xem tại đây](https://youtu.be/oNbrMK4QrM8)

## Dự án Full-stack được thực hiện trong quá trình học tập với mục tiêu xây dựng một hệ thống có khả năng hoạt động ổn định khi có nhiều người dùng truy cập đồng thời.

**Cocktails Chat App** là một nền tảng giao tiếp trực tuyến được xây dựng theo định hướng tương tự **Zalo Web, Discord hoặc Slack**. Hệ thống hỗ trợ nhắn tin văn bản, gửi file, tạo nhóm chat và thực hiện cuộc gọi **Audio/Video theo thời gian thực**.

---

# 1. Chức năng chính

## Xác thực người dùng

- Đăng ký tài khoản
- Đăng nhập bằng Email và Mật khẩu
- Xác thực Email bằng mã OTP
- Quên mật khẩu qua Email OTP
- Mã hóa mật khẩu bằng bcrypt
- Xác thực người dùng bằng JWT

---

## Quản lý bạn bè

- Tìm kiếm người dùng theo Email
- Gửi lời mời kết bạn
- Chấp nhận hoặc từ chối lời mời
- Quản lý danh sách bạn bè

---

## Nhắn tin thời gian thực

- Chat 1-1
- Tin nhắn cập nhật ngay lập tức bằng Socket.IO
- Lưu lịch sử trò chuyện
- Hiển thị trạng thái đã xem
- Hiển thị trạng thái đang nhập
- Hiển thị Online / Offline

---

## Gửi hình ảnh và tệp tin

- Gửi hình ảnh
- Gửi tệp đính kèm
- Xem trước hình ảnh trước khi gửi

---

## Trò chuyện nhóm

- Tạo nhóm
- Thêm thành viên
- Xóa thành viên
- Rời nhóm
- Giải tán nhóm

---

## Gọi thoại & Gọi video

- Gọi video 1-1 bằng WebRTC
- Gọi thoại
- Bật/Tắt Camera
- Bật/Tắt Micro
- Hiển thị cuộc gọi đến

---

## Khả năng mở rộng

- Redis Pub/Sub đồng bộ Socket.IO
- Socket.IO Redis Adapter
- Nginx Reverse Proxy
- Nhiều Backend chạy song song
- Triển khai bằng Docker Compose

# 2. Công nghệ sử dụng

### Frontend
- ReactJS
- Vite
- Axios
- Socket.io-client

### Backend
- Node.js
- ExpressJS
- Socket.io

### Database
- MongoDB

### Cache & Pub/Sub
- Redis

### Realtime Media
- WebRTC

### Reverse Proxy / Load Balancing
- Nginx

### Triển khai
- Docker
- Docker Compose

---

## 3. Kiến trúc hệ thống

Hệ thống được triển khai theo mô hình nhiều dịch vụ:

- **Frontend**: giao diện người dùng
- **Nginx**: reverse proxy, tiếp nhận request từ client
- **Backend-1 / Backend-2**: xử lý API và Socket.IO
- **MongoDB**: lưu trữ dữ liệu người dùng, lời mời kết bạn, tin nhắn, nhóm chat
- **Redis**: dùng cho Pub/Sub giữa các backend và cache dữ liệu truy xuất thường xuyên

Kiến trúc này cho phép hệ thống:
- mở rộng theo chiều ngang
- đồng bộ realtime giữa nhiều backend
- giảm tải cho cơ sở dữ liệu chính

---

# 4. Cấu trúc dự án

```
client/
    Giao diện người dùng (React)

server/
    API, Socket.IO, xử lý nghiệp vụ

nginx/
    Cấu hình Reverse Proxy

docs/
    Tài liệu và hình ảnh minh họa

docker-compose.yml
    Khởi chạy toàn bộ hệ thống
```

---

# 5. Điểm nổi bật của dự án

- Xây dựng hệ thống nhắn tin thời gian thực bằng Socket.IO
- Xác thực người dùng bằng JWT
- Xác minh Email bằng OTP
- Lưu trữ dữ liệu bằng MongoDB
- Đồng bộ nhiều Backend bằng Redis Pub/Sub
- Cân bằng tải bằng Nginx
- Triển khai bằng Docker Compose
- Hỗ trợ gọi video bằng WebRTC

---

## 6. Hình ảnh giao diện hệ thống

### 6.1. Giao diện đăng nhập
![Login UI](./docs/images/login.png)

### 6.2. Giao diện chính
![Main UI](./docs/images/main.png)

### 6.3. Giao diện danh sách hội thoại
![Conversation List](./docs/images/conversation-list.png)

### 6.4. Giao diện chat 1-1
![Private Chat](./docs/images/private-chat.png)

### 6.5. Giao diện nhóm chat
![Group Chat](./docs/images/group-chat.png)

### 6.6. Giao diện gửi file / hình ảnh
![File Message](./docs/images/file-message.png)

### 6.7. Giao diện gọi Audio/Video
![Call UI](./docs/images/call-ui.png)

---

# 7. Cấu trúc thư mục dự án

```bash
full-stack-d-an/
├── client/
│   ├── public/
│   ├── src/
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── socket.js
│   ├── uploads/
│   ├── Dockerfile
│   └── .env.example
├── nginx/
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

---

# 8. Yêu cầu môi trường

Trước khi chạy dự án, hãy đảm bảo máy bạn đã cài đặt:

| Công cụ | Phiên bản tối thiểu |
|---|---|
| [Docker](https://www.docker.com/get-started) | 20.x trở lên |
| [Docker Compose](https://docs.docker.com/compose/install/) | v2.x trở lên |
| Git | Bất kỳ |

> **Lưu ý:** Dự án được thiết kế chạy hoàn toàn qua Docker, bạn **không cần** cài Node.js hay MongoDB trên máy host.

---

# 9. Hướng dẫn cài đặt và chạy

## Bước 1: Clone repository

```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
```

## Bước 2: Tạo file `.env` cho server

Tạo file `.env` trong thư mục `server/`:

```bash
cp server/.env.example server/.env
```

Sau đó mở `server/.env` và điền các giá trị:

```env
PORT=3000
MONGO_URI=mongodb://root:example123@mongodb:27017/chat-app?authSource=admin
JWT_SECRET=supersecret

EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
REDIS_URL=redis://redis:6379
```

> **Giải thích các biến môi trường:**
>
> | Biến | Mô tả |
> |---|---|
> | `PORT` | Cổng backend lắng nghe (mặc định `3000`) |
> | `MONGO_URI` | Chuỗi kết nối MongoDB — giữ nguyên nếu dùng Docker Compose |
> | `JWT_SECRET` | Khóa bí mật để ký JWT token — nên đổi thành chuỗi ngẫu nhiên dài |
> | `EMAIL_USER` | Gmail dùng để gửi email xác thực tài khoản |
> | `EMAIL_PASS` | **App Password** của Gmail (không phải mật khẩu đăng nhập thường) |
> | `REDIS_URL` | Địa chỉ Redis — giữ nguyên nếu dùng Docker Compose |

> **Cách lấy Gmail App Password:** Vào [myaccount.google.com](https://myaccount.google.com) → Bảo mật → Xác minh 2 bước → App Passwords → tạo password cho ứng dụng "Mail".

## Bước 3: Khởi động toàn bộ hệ thống

```bash
docker compose up --build
```

Lần đầu chạy sẽ mất vài phút để Docker pull image và build. Các lần sau nhanh hơn:

```bash
docker compose up
```

## Bước 4: Truy cập ứng dụng

Sau khi tất cả container đã khởi động, mở trình duyệt:

```
http://localhost
```

> Nginx sẽ tự động điều hướng request đến frontend và backend tương ứng.

---

# 10. Các lệnh Docker hữu ích

```bash
# Khởi động toàn bộ hệ thống (chạy nền)
docker compose up -d

# Xem log của tất cả container
docker compose logs -f

# Xem log của riêng một service
docker compose logs -f backend-1

# Dừng toàn bộ hệ thống
docker compose down

# Dừng và xóa toàn bộ volume (xóa sạch dữ liệu MongoDB, Redis)
docker compose down -v

# Build lại image sau khi sửa code
docker compose up --build
```

---

# 11. Phần công việc thực hiện

Vì đây là nội dung được thực hiện bởi nhóm hai thành viên nên dưới đây là nội dung mà mình trực tiếp tham gia:

- Phát triển chức năng xác thực người dùng (JWT, OTP Email).
- Xây dựng API đăng ký, đăng nhập, quên mật khẩu.
- Xây dựng chức năng quản lý bạn bè.
- Phát triển chức năng nhắn tin thời gian thực bằng Socket.IO.
- Tích hợp MongoDB bằng Mongoose.
- Cấu hình Docker Compose để triển khai hệ thống.
- Tham gia tích hợp giao diện và kiểm thử hệ thống.

---

# 12. Lưu ý bảo mật

- **Không commit file `.env`** lên Git. File này đã được thêm vào `.gitignore`.
- Chỉ commit file `.env.example` (không chứa giá trị thật) để người khác biết cần khai báo những biến gì.
- Khi deploy lên môi trường production, hãy đổi `JWT_SECRET` thành một chuỗi ngẫu nhiên mạnh:

```bash
openssl rand -base64 32
```

---

# 13. Giấy phép

Dự án được phát triển với mục đích học tập và nghiên cứu.