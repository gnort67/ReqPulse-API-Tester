# ReqPulse — Online API Tester

A minimal, glassmorphism-styled Chrome extension for testing REST APIs straight from your toolbar. No account, no server — everything runs locally in your browser.

**Author:** gnort67
**Version:** 1.0.0
**Tech stack:** HTML, CSS, JavaScript (vanilla), Manifest V3, `chrome.storage.local`

ReqPulse has no popup window — clicking the toolbar icon opens (or focuses, if already open) the full app as a normal browser tab. This avoids the flicker/flash that a popup-then-redirect approach causes and gives the whole interface room to breathe.

> 🇻🇳 Bản tiếng Việt ở [phía dưới](#reqpulse--công-cụ-kiểm-thử-api-trực-tuyến).

---

## Features

- **Full request builder** — method (GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS), query params, headers, and body (JSON, raw text, `x-www-form-urlencoded`, form-data).
- **Authentication helpers** — Bearer Token, Basic Auth, and API Key (sent as a header or a query param).
- **Readable responses** — status pill, response time, response size, syntax-highlighted JSON with a Pretty/Raw toggle, response headers viewer, and a cookies tab.
- **Three response views** — **Code** (syntax-highlighted, auto-formatted JSON), **Text** (raw response), and **Tree** (interactive, collapsible JSON tree).
- **Open as web page** — expand any response into a full standalone browser tab with a spacious, non-popup web layout — perfect for reading large payloads.
- **Copy & download** — copy the response body to the clipboard or download it as a file.
- **Saved requests** — bookmark requests you use often, rename or delete them anytime.
- **Automatic history** — the last 50 requests are logged automatically; click one to reload it into the builder.
- **Settings** — language (English/Vietnamese), theme (Light/Dark/Auto), font size, glass-effect intensity, and request timeout, all remembered between sessions via `chrome.storage.local`.
- **Import / Export** — back up all your settings, saved requests, and history to a JSON file, or restore them on another machine.
- **Bilingual UI** — switch instantly between English and Vietnamese from Settings.
- **No CORS headaches** — requests are sent from the extension context with broad host permissions, so most APIs that would normally block browser-based calls will work.

## Installation (Developer mode)

1. Download and unzip this package.
2. Open Chrome and go to `chrome://extensions`.
3. Turn on **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the unzipped `api-tester` folder.
5. Pin **ReqPulse** to your toolbar and click the icon to start testing APIs.

## Project structure

```
api-tester/
├── manifest.json       # Manifest V3 configuration (no popup — the icon opens a tab)
├── background.js       # Service worker: opens/focuses the app tab on icon click
├── app.html              # The app's only entry point — opens as a full browser tab
├── appmode.css           # Full-page web layout (header, centered content, footer)
├── popup.css             # Design system: glassmorphism + minimalism
├── popup.js              # Application logic (requests, storage, UI state)
├── i18n.js               # English / Vietnamese translation dictionary
├── icons.js              # Hand-built line-icon set (no emoji, no external fonts)
├── shared.js             # Utilities shared across pages (JSON tree, highlighting…)
├── tokens.css            # Shared design tokens (colors, radius, glass, font-size)
├── webview.html/.css/.js # Focused, distraction-free single-response viewer (opens in its own tab)
├── icons/                # Extension icons (16, 32, 48, 128 px)
└── README.md             # This file
```

## Privacy

ReqPulse does not collect, transmit, or sell any data. All settings, saved requests, and history are stored **locally** on your device using the browser's `chrome.storage.local` API. Requests you send go directly from your browser to the API endpoint you specify — nothing passes through a third-party server.

## License

You are free to use, modify, and redistribute this extension for personal or commercial purposes.

---

# ReqPulse — Công cụ kiểm thử API trực tuyến

Một tiện ích mở rộng Chrome tối giản, phong cách kính mờ (glassmorphism), giúp kiểm thử API REST ngay trên thanh công cụ trình duyệt. Không cần tài khoản, không cần máy chủ — mọi thứ chạy hoàn toàn cục bộ trên trình duyệt của bạn.

**Tác giả:** gnort67
**Phiên bản:** 1.0.0
**Công nghệ:** HTML, CSS, JavaScript thuần, Manifest V3, `chrome.storage.local`

ReqPulse không có cửa sổ popup — nhấp vào biểu tượng trên thanh công cụ sẽ mở (hoặc chuyển tới nếu đã mở) toàn bộ ứng dụng dưới dạng một tab trình duyệt bình thường. Cách này tránh hiện tượng chớp/giật do mô hình popup-rồi-chuyển-hướng gây ra, đồng thời cho giao diện nhiều không gian hiển thị hơn.

## Tính năng

- **Trình tạo yêu cầu đầy đủ** — phương thức (GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS), tham số truy vấn, headers, và nội dung (JSON, văn bản thô, `x-www-form-urlencoded`, form-data).
- **Hỗ trợ xác thực** — Bearer Token, Basic Auth, và API Key (gửi qua header hoặc tham số URL).
- **Phản hồi dễ đọc** — huy hiệu trạng thái, thời gian phản hồi, dung lượng phản hồi, xem headers và cookies.
- **3 chế độ xem phản hồi** — **Code** (JSON tự động định dạng, tô màu cú pháp), **Văn bản** (nội dung thô), và **Dạng cây** (cây JSON có thể thu gọn/mở rộng tương tác).
- **Mở dạng trang web** — mở rộng bất kỳ phản hồi nào thành một tab trình duyệt độc lập, bố cục rộng rãi kiểu trang web (không còn giới hạn popup) — lý tưởng để đọc dữ liệu lớn.
- **Sao chép & tải xuống** — sao chép nội dung phản hồi vào clipboard hoặc tải về dưới dạng tệp.
- **Yêu cầu đã lưu** — đánh dấu các yêu cầu thường dùng, đổi tên hoặc xóa bất cứ lúc nào.
- **Lịch sử tự động** — 50 yêu cầu gần nhất được ghi lại tự động; nhấp vào để tải lại vào trình tạo yêu cầu.
- **Cài đặt** — ngôn ngữ (Tiếng Anh/Tiếng Việt), giao diện (Sáng/Tối/Tự động), cỡ chữ, cường độ hiệu ứng kính mờ, và thời gian chờ yêu cầu — tất cả được ghi nhớ giữa các phiên nhờ `chrome.storage.local`.
- **Nhập / Xuất** — sao lưu toàn bộ cài đặt, yêu cầu đã lưu và lịch sử ra tệp JSON, hoặc khôi phục trên máy khác.
- **Giao diện song ngữ** — chuyển đổi tức thì giữa Tiếng Anh và Tiếng Việt trong mục Cài đặt.
- **Không lo về CORS** — yêu cầu được gửi từ ngữ cảnh tiện ích mở rộng với quyền truy cập máy chủ rộng, nên hầu hết các API vốn chặn gọi từ trình duyệt vẫn hoạt động bình thường.

## Cài đặt (Chế độ dành cho nhà phát triển)

1. Tải xuống và giải nén gói này.
2. Mở Chrome và truy cập `chrome://extensions`.
3. Bật **Chế độ dành cho nhà phát triển** (Developer mode, góc trên bên phải).
4. Nhấp **Tải tiện ích đã giải nén** (Load unpacked) và chọn thư mục `api-tester` vừa giải nén.
5. Ghim **ReqPulse** lên thanh công cụ và nhấp vào biểu tượng để bắt đầu kiểm thử API.

## Cấu trúc dự án

```
api-tester/
├── manifest.json       # Cấu hình Manifest V3 (không có popup — icon sẽ mở một tab)
├── background.js       # Service worker: mở/chuyển tới tab ứng dụng khi nhấp icon
├── app.html              # Điểm vào duy nhất của ứng dụng — mở dưới dạng tab trình duyệt đầy đủ
├── appmode.css           # Bố cục web toàn màn hình (header, nội dung căn giữa, footer)
├── popup.css             # Hệ thống thiết kế: kính mờ + tối giản
├── popup.js              # Logic ứng dụng (gửi yêu cầu, lưu trữ, trạng thái giao diện)
├── i18n.js               # Từ điển dịch Tiếng Anh / Tiếng Việt
├── icons.js              # Bộ icon dạng đường nét tự thiết kế (không dùng emoji, không phụ thuộc font ngoài)
├── shared.js             # Hàm dùng chung giữa các trang (cây JSON, tô màu cú pháp…)
├── tokens.css            # Token thiết kế dùng chung (màu sắc, bo góc, kính mờ, cỡ chữ)
├── webview.html/.css/.js # Trang xem một phản hồi riêng biệt, tập trung (mở ở tab riêng)
├── icons/                # Biểu tượng tiện ích (16, 32, 48, 128 px)
└── README.md             # Tệp này
```

## Quyền riêng tư

ReqPulse không thu thập, truyền tải hay bán bất kỳ dữ liệu nào. Toàn bộ cài đặt, yêu cầu đã lưu và lịch sử được lưu trữ **cục bộ** trên thiết bị của bạn thông qua API `chrome.storage.local` của trình duyệt. Các yêu cầu bạn gửi đi trực tiếp từ trình duyệt đến địa chỉ API bạn chỉ định — không đi qua bất kỳ máy chủ trung gian nào.

## Giấy phép

Bạn có toàn quyền sử dụng, chỉnh sửa và phân phối lại tiện ích này cho mục đích cá nhân hoặc thương mại.
