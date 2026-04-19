/**
 * CallMessageCard.jsx
 *
 * Render card tin nhắn cuộc gọi trong ChatMessages.
 *
 * Data structure giả định từ backend (bạn điều chỉnh field name nếu khác):
 *   msg.messageType  === "call"
 *   msg.callType     === "audio" | "video"
 *   msg.callResult   === "completed" | "missed" | "cancelled" | "rejected"
 *   msg.duration     === number (giây)  — chỉ có khi result = "completed"
 *
 * Nếu backend dùng msg.content dạng string thay vì các field riêng,
 * bạn có thể parse tại chỗ hoặc map trước khi truyền vào đây.
 */

import React from "react";

// ─── SVG Icons ────────────────────────────────────────────────────────────────

const IcoPhone = ({ stroke, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 01-2.18 2A19.79 19.79 0 013.1 4.18 2 2 0 015.09 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L9.09 9.91a16 16 0 006.99 7l1.27-1.27a2 2 0 012.11-.45c.907.34 1.85.573 2.81.7A2 2 0 0122 17.92z"/>
  </svg>
);

const IcoPhoneMissed = ({ stroke, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.68 13.31a16 16 0 003.41 2.6l1.27-1.27a2 2 0 012.11-.45c.907.34 1.85.573 2.81.7A2 2 0 0122 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.42 19.42 0 01-3.45-3.45M2 2l20 20"/>
  </svg>
);

const IcoVideo = ({ stroke, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="15" height="10" rx="2"/>
    <path d="M17 9l5-3v12l-5-3"/>
  </svg>
);

const IcoVideoMissed = ({ stroke, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="15" height="10" rx="2"/>
    <path d="M17 9l5-3v12l-5-3"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

const IcoClock = ({ stroke, size = 11 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2.5" strokeLinecap="round">
    <circle cx="12" cy="12" r="10"/>
    <polyline points="12 6 12 12 16 14"/>
  </svg>
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Format số giây → "X phút Y giây" hoặc "X giờ Y phút Z giây"
 */
function formatDuration(seconds = 0) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h} giờ ${m} phút ${s} giây`;
  if (m > 0) return `${m} phút ${s} giây`;
  return `${s} giây`;
}

/**
 * Trả về toàn bộ config hiển thị dựa vào callResult + isSent
 */
function resolveConfig(callResult, callType, isSent) {
  const isVideo = callType === "video";
  const isFailed = callResult === "missed" || callResult === "cancelled" || callResult === "rejected";

  if (isFailed) {
    return {
      failed: true,
      label:
        callResult === "missed"
          ? isVideo ? "Cuộc gọi video nhỡ" : "Cuộc gọi nhỡ"
          : callResult === "cancelled"
          ? isVideo ? "Cuộc gọi video bị huỷ" : "Cuộc gọi bị huỷ"
          : isVideo ? "Cuộc gọi video bị từ chối" : "Cuộc gọi bị từ chối",
      subPrefix: isVideo ? "Video" : "Thoại",
      subSuffix:
        callResult === "missed"
          ? "Không trả lời"
          : callResult === "cancelled"
          ? isSent ? "Bạn đã huỷ" : "Người gọi đã huỷ"
          : isSent ? "Bị từ chối" : "Bạn đã từ chối",
      badgeText:
        callResult === "missed" ? "Gọi nhỡ" :
        callResult === "cancelled" ? "Đã huỷ" : "Đã từ chối",

      // Màu cho phía NHẬN (received) — nền trắng
      recv: {
        iconBg: "#fef2f2",
        iconStroke: "#dc2626",
        labelColor: "#dc2626",
        subColor: "#f87171",
        footerBg: "#fef9f9",
        badgeBg: "#fee2e2",
        badgeColor: "#991b1b",
        timeColor: "#b0b0b0",
        cardBg: "#ffffff",
        cardBorder: "0.5px solid #e8e8e8",
        footerBorder: "0.5px solid rgba(0,0,0,0.06)",
      },

      // Màu cho phía GỬI (sent) — nền xanh lá — dùng màu đỏ nhạt trên nền xanh
      sent: {
        iconBg: "rgba(255,255,255,0.18)",
        iconStroke: "#fff",
        labelColor: "#fff",
        subColor: "rgba(255,255,255,0.65)",
        footerBg: "rgba(0,0,0,0.1)",
        badgeBg: "rgba(255,255,255,0.18)",
        badgeColor: "#fff",
        timeColor: "rgba(255,255,255,0.5)",
        cardBg: "#e05555",        // nền đỏ đậm hơn để phân biệt trạng thái lỗi khi sent
        cardBorder: "none",
        footerBorder: "0.5px solid rgba(255,255,255,0.1)",
      },
    };
  }

  // completed
  return {
    failed: false,
    label: isVideo ? "Cuộc gọi video" : "Cuộc gọi thoại",
    subPrefix: null,
    badgeText: "Đã kết thúc",

    recv: {
      iconBg: "#eaf3de",
      iconStroke: "#3b6d11",
      labelColor: "#1a3d28",
      subColor: "#5a9070",
      footerBg: "#f6fdf8",
      badgeBg: "#eaf3de",
      badgeColor: "#3b6d11",
      timeColor: "#b0b0b0",
      cardBg: "#ffffff",
      cardBorder: "0.5px solid #e8e8e8",
      footerBorder: "0.5px solid rgba(0,0,0,0.06)",
    },

    sent: {
      iconBg: "rgba(255,255,255,0.18)",
      iconStroke: "#fff",
      labelColor: "#fff",
      subColor: "rgba(255,255,255,0.7)",
      footerBg: "rgba(0,0,0,0.1)",
      badgeBg: "rgba(255,255,255,0.18)",
      badgeColor: "#fff",
      timeColor: "rgba(255,255,255,0.5)",
      cardBg: "#3dbd6b",
      cardBorder: "none",
      footerBorder: "0.5px solid rgba(255,255,255,0.1)",
    },
  };
}

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * @param {object}  msg        - message object từ server
 * @param {boolean} isSent     - true nếu currentUser là người gửi
 * @param {function} formatTime - hàm format timestamp → "HH:MM"
 */
export default function CallMessageCard({ msg, isSent, formatTime }) {
  const callType =
    msg.callMeta?.callType ||
    msg.callType ||
    "audio";

  const callResult =
    msg.callMeta?.result ||
    msg.callResult ||
    "completed";

  const duration =
    msg.callMeta?.durationSeconds ??
    msg.duration ??
    0;                 // giây
  const isVideo    = callType === "video";

  const cfg   = resolveConfig(callResult, callType, isSent);
  const theme = isSent ? cfg.sent : cfg.recv;

  // Chọn icon cho ô vuông
  const CardIcon = cfg.failed
    ? (isVideo ? IcoVideoMissed : IcoPhoneMissed)
    : (isVideo ? IcoVideo       : IcoPhone);

  // Sub-line
  const subLine = cfg.failed
    ? `${cfg.subPrefix} · ${cfg.subSuffix}`
    : formatDuration(duration);

  return (
    <div
      style={{
        minWidth: 200,
        maxWidth: 260,
        borderRadius: 16,
        overflow: "hidden",
        background: theme.cardBg,
        border: theme.cardBorder,
      }}
    >
      {/* ── Top: icon + text ── */}
      <div
        style={{
          padding: "12px 14px",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        {/* Icon box */}
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: theme.iconBg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <CardIcon stroke={theme.iconStroke} size={18} />
        </div>

        {/* Label + sub */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p
            style={{
              margin: "0 0 3px",
              fontSize: 13,
              fontWeight: 500,
              color: theme.labelColor,
              lineHeight: 1.3,
            }}
          >
            {cfg.label}
          </p>
          <p
            style={{
              margin: 0,
              fontSize: 11,
              color: theme.subColor,
              display: "flex",
              alignItems: "center",
              gap: 4,
              lineHeight: 1.4,
            }}
          >
            {cfg.failed ? (
              <CardIcon stroke={theme.subColor} size={11} />
            ) : (
              <IcoClock stroke={theme.subColor} size={11} />
            )}
            {subLine}
          </p>
        </div>
      </div>

      {/* ── Footer: thời gian + badge ── */}
      <div
        style={{
          padding: "6px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: theme.footerBg,
          borderTop: theme.footerBorder,
        }}
      >
        <span style={{ fontSize: 10, color: theme.timeColor }}>
          {formatTime(msg.createdAt)}
        </span>
        <span
          style={{
            fontSize: 10,
            fontWeight: 500,
            padding: "2px 8px",
            borderRadius: 20,
            background: theme.badgeBg,
            color: theme.badgeColor,
          }}
        >
          {cfg.badgeText}
        </span>
      </div>
    </div>
  );
}