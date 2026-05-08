# TikTok Mobile Static Video Viewer

Đây là web HTML tĩnh dùng được trên điện thoại và deploy lên Vercel.

## Tính năng

- Giao diện xem video dạng TikTok
- Vuốt lên/xuống để đổi video
- Chọn nhiều video từ điện thoại
- Chọn thư mục video bằng `webkitdirectory` nếu trình duyệt hỗ trợ
- Tải video từ Google Drive public folder bằng Google Drive API Key
- Thêm 1 link video trực tiếp
- Có manifest + service worker cơ bản để Add to Home Screen

## Giới hạn quan trọng

Website tĩnh KHÔNG thể tự động quét toàn bộ thư mục trong điện thoại nếu người dùng chưa bấm chọn, vì trình duyệt chặn quyền truy cập file hệ thống.

Google Drive folder cần:
1. Folder được chia sẻ public.
2. File video trong folder cũng truy cập được.
3. Có Google Drive API Key.
4. API key nên restrict theo domain Vercel của bạn.

## Deploy Vercel

Cách 1: kéo thả folder này vào Vercel.

Cách 2:

```bash
npm i -g vercel
vercel --prod
```

Vì đây là HTML tĩnh nên không cần build.
