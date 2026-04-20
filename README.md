# Cocktails Chat App

## Demo

- Video demo: [Xem tại đây](https://youtu.be/oNbrMK4QrM8)

## Đồ án cuối kỳ môn Full-stack

**Cocktails Chat App** là một nền tảng giao tiếp trực tuyến được xây dựng theo định hướng tương tự **Zalo Web, Discord hoặc Slack**. Hệ thống hỗ trợ nhắn tin văn bản, gửi file, tạo nhóm chat và thực hiện cuộc gọi **Audio/Video theo thời gian thực**.

Điểm nhấn của đề tài không chỉ nằm ở các chức năng chat cơ bản mà còn tập trung vào khả năng **mở rộng hệ thống (Scalability)** và **tối ưu hiệu năng** khi số lượng người dùng tăng cao.

---

## 1. Tổng quan đề tài

Đề tài hướng tới việc xây dựng một hệ thống giao tiếp trực tuyến hiện đại với các chức năng từ cơ bản đến nâng cao, bao gồm:

- Nhắn tin 1-1 theo thời gian thực
- Quản lý danh bạ và lời mời kết bạn
- Tạo và quản lý nhóm chat
- Gửi file / hình ảnh trong hội thoại
- Gọi điện Audio/Video 1-1 bằng WebRTC
- Hỗ trợ mở rộng hệ thống bằng nhiều backend instance
- Tối ưu hiệu năng bằng Redis Pub/Sub và Redis Cache

Mục tiêu không chỉ là xây dựng một ứng dụng chat hoạt động được, mà còn hướng tới mô hình có thể mở rộng khi số lượng người dùng tăng lên.

---

## 2. Công nghệ sử dụng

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

## 4. Chức năng theo cấp độ

### Cấp độ 1: Nền tảng Chat cơ bản (MVP)
- Đăng ký, đăng nhập bằng JWT
- Tìm kiếm người dùng theo tên hoặc email
- Gửi lời mời kết bạn
- Chấp nhận lời mời kết bạn
- Chat 1-1 thời gian thực
- Lưu và tải lại lịch sử chat
- Hiển thị trạng thái tin nhắn:
  - Đã gửi
  - Đã xem

### Cấp độ 2: Nhóm và đa phương tiện
- Tạo nhóm chat
- Thêm / xóa thành viên khỏi nhóm
- Rời nhóm
- Giải tán nhóm (chỉ trưởng nhóm)
- Gửi file / hình ảnh
- Preview file trước khi gửi
- Hiển thị trạng thái Online / Offline
- Hiển thị trạng thái đang soạn tin

### Cấp độ 3: Gọi điện Audio/Video với WebRTC
- Xây dựng signaling server bằng Socket.IO
- Gọi điện video 1-1 theo mô hình Peer-to-Peer
- Hỗ trợ:
  - Bật / tắt mic
  - Bật / tắt camera
  - Kết thúc cuộc gọi
- Hiển thị popup khi có cuộc gọi đến

### Cấp độ 4: Tối ưu hiệu năng và chịu tải
#### Đã thực hiện
- **Scaling WebSocket với Redis Adapter**
  - Đồng bộ các sự kiện realtime giữa nhiều backend instance
- **Load Balancing với Nginx**
  - Dùng Nginx làm reverse proxy cho hệ thống
- **Caching với Redis**
  - Cache danh sách bạn bè
  - Cache danh sách hội thoại

#### Chưa thực hiện
- **Message Queue (Optional)**
  - Chưa triển khai RabbitMQ / Kafka để xử lý tác vụ bất đồng bộ

---

## 5. Tính năng nổi bật

- Chat 1-1 realtime không cần reload
- Gửi file và hình ảnh trong hội thoại
- Group chat
- Online / Offline status
- Typing indicator
- Audio / Video Call 1-1
- Redis Adapter cho Socket.IO
- Redis Cache cho dữ liệu truy xuất nhiều
- Triển khai hệ thống bằng Docker Compose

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

## 7. Cấu trúc thư mục dự án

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

## 8. Yêu cầu môi trường

Trước khi chạy dự án, hãy đảm bảo máy bạn đã cài đặt:

| Công cụ | Phiên bản tối thiểu |
|---|---|
| [Docker](https://www.docker.com/get-started) | 20.x trở lên |
| [Docker Compose](https://docs.docker.com/compose/install/) | v2.x trở lên |
| Git | Bất kỳ |

> **Lưu ý:** Dự án được thiết kế chạy hoàn toàn qua Docker, bạn **không cần** cài Node.js hay MongoDB trên máy host.

---

## 9. Hướng dẫn cài đặt và chạy

### Bước 1: Clone repository

```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
```

### Bước 2: Tạo file `.env` cho server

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

### Bước 3: Khởi động toàn bộ hệ thống

```bash
docker compose up --build
```

Lần đầu chạy sẽ mất vài phút để Docker pull image và build. Các lần sau nhanh hơn:

```bash
docker compose up
```

### Bước 4: Truy cập ứng dụng

Sau khi tất cả container đã khởi động, mở trình duyệt:

```
http://localhost
```

> Nginx sẽ tự động điều hướng request đến frontend và backend tương ứng.

---

## 10. Các lệnh Docker hữu ích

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

## 11. Biến môi trường — Tổng hợp

> File `.env` chỉ cần tạo cho thư mục `server/`. Frontend không cần file `.env` riêng vì mọi request đều đi qua Nginx.

| Biến | Bắt buộc | Giá trị mặc định (Docker) | Ghi chú |
|---|---|---|---|
| `PORT` | ✅ | `3000` | Cổng backend |
| `MONGO_URI` | ✅ | `mongodb://root:example123@mongodb:27017/chat-app?authSource=admin` | Không đổi nếu dùng Docker |
| `JWT_SECRET` | ✅ | `supersecret` | **Nên đổi** khi deploy thật |
| `EMAIL_USER` | ⚠️ | — | Cần nếu có tính năng gửi email |
| `EMAIL_PASS` | ⚠️ | — | Gmail App Password |
| `REDIS_URL` | ✅ | `redis://redis:6379` | Không đổi nếu dùng Docker |

---

## 12. Lưu ý bảo mật

- **Không commit file `.env`** lên Git. File này đã được thêm vào `.gitignore`.
- Chỉ commit file `.env.example` (không chứa giá trị thật) để người khác biết cần khai báo những biến gì.
- Khi deploy lên môi trường production, hãy đổi `JWT_SECRET` thành một chuỗi ngẫu nhiên mạnh:

```bash
openssl rand -base64 32
```

---

## 13. Tác giả

> Đây là đồ án cuối kỳ môn Full-stack — mọi vấn đề hoặc góp ý xin liên hệ qua GitHub Issues.