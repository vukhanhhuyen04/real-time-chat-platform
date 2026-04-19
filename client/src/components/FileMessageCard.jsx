/**
 * FileMessageCard.jsx
 *
 * Thay thế toàn bộ block msg.messageType === "file" trong ChatMessages.jsx.
 *
 * Dùng:
 *   import FileMessageCard from "./FileMessageCard";
 *
 *   // trong render:
 *   {msg.messageType === "file" ? (
 *     <FileMessageCard msg={msg} isSent={isSent} UI={UI} />
 *   ) : (
 *     msg.content
 *   )}
 *
 * Props:
 *   msg     – message object từ server (cần: fileUrl, fileType, fileName, content)
 *   isSent  – boolean
 *   UI      – object màu từ ChatWindow (dùng UI.textMuted, UI.title)
 */

import React from "react";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getFileHref(msg) {
  if (!msg.fileUrl) return "#";
  return msg.fileUrl;
}

/** Đoán loại file từ fileName hoặc fileType, trả về { label, iconColor, iconBg } */
function resolveFileKind(msg) {
  const name = (msg.fileName || msg.content || "").toLowerCase();
  const type = (msg.fileType || "").toLowerCase();

  if (name.endsWith(".pdf") || type.includes("pdf"))
    return { label: "PDF",   iconStroke: "#dc2626", iconBg: "#fef2f2" };
  if (name.endsWith(".docx") || name.endsWith(".doc") || type.includes("word"))
    return { label: "Word",  iconStroke: "#378add", iconBg: "#f0f4ff" };
  if (name.endsWith(".xlsx") || name.endsWith(".xls") || type.includes("spreadsheet") || type.includes("excel"))
    return { label: "Excel", iconStroke: "#e65c00", iconBg: "#fff3e0" };
  if (name.endsWith(".pptx") || name.endsWith(".ppt") || type.includes("presentation"))
    return { label: "PPT",   iconStroke: "#c2410c", iconBg: "#fff7ed" };
  if (name.endsWith(".zip") || name.endsWith(".rar") || name.endsWith(".7z"))
    return { label: "ZIP",   iconStroke: "#7c3aed", iconBg: "#f5f3ff" };
  return   { label: "Tệp",  iconStroke: "#5a9070", iconBg: "#eaf3de" };
}

// ─── SVG Icons ────────────────────────────────────────────────────────────────

const IcoFile = ({ stroke, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="16" y1="13" x2="8" y2="13"/>
    <line x1="16" y1="17" x2="8" y2="17"/>
  </svg>
);

const IcoFileSmall = ({ stroke, size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
  </svg>
);

const IcoImage = ({ stroke, size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <circle cx="8.5" cy="8.5" r="1.5"/>
    <polyline points="21 15 16 10 5 21"/>
  </svg>
);

const IcoDownload = ({ stroke, size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Footer thanh dưới — dùng chung cho cả ảnh lẫn file */
function CardFooter({ isSent, fileName, isImage }) {
  const footBg      = isSent ? "#33a85d"               : "#d8d8d8";
  const nameColor   = isSent ? "rgba(255,255,255,0.9)" : "#444";
  const iconStroke  = isSent ? "rgba(255,255,255,0.75)": "#555";
  const dlBg        = isSent ? "rgba(255,255,255,0.18)": "rgba(0,0,0,0.08)";

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      padding: "8px 12px",
      background: footBg,
    }}>
      {isImage
        ? <IcoImage   stroke={iconStroke} />
        : <IcoFileSmall stroke={iconStroke} />
      }
      <span style={{
        flex: 1, minWidth: 0,
        fontSize: 11, fontWeight: 500,
        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        color: nameColor,
      }}>
        {fileName}
      </span>
      <div style={{
        width: 24, height: 24, borderRadius: "50%",
        background: dlBg,
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0,
      }}>
        <IcoDownload stroke={iconStroke} />
      </div>
    </div>
  );
}

// ─── Image card ───────────────────────────────────────────────────────────────

function ImageCard({ msg, isSent }) {
  const href     = getFileHref(msg);
  const fileName = msg.fileName || msg.content || "Ảnh";

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      style={{
        display: "block",
        width: 220,
        borderRadius: 16,
        overflow: "hidden",
        textDecoration: "none",
        border: isSent
          ? "1px solid rgba(255,255,255,0.15)"
          : "1px solid #e0e0e0",
      }}
    >
      <img
        src={href}
        alt={fileName}
        style={{
          width: "100%",
          height: 150,
          objectFit: "cover",
          display: "block",
        }}
      />
      <CardFooter isSent={isSent} fileName={fileName} isImage />
    </a>
  );
}

// ─── Document / generic file card ────────────────────────────────────────────

function DocCard({ msg, isSent }) {
  const href     = getFileHref(msg);
  const fileName = msg.fileName || msg.content || "Tệp đính kèm";
  const kind     = resolveFileKind(msg);

  const cardBg     = isSent ? "#3dbd6b"                  : "#ffffff";
  const cardBorder = isSent ? "none"                     : "0.5px solid #e0e0e0";
  const nameColor  = isSent ? "#fff"                     : "#1a3d28";
  const subColor   = isSent ? "rgba(255,255,255,0.6)"    : "#8ab898";
  const icoBg      = isSent ? "rgba(255,255,255,0.18)"   : kind.iconBg;
  const icoStroke  = isSent ? "rgba(255,255,255,0.9)"    : kind.iconStroke;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      style={{
        display: "block",
        minWidth: 220,
        maxWidth: 260,
        borderRadius: 16,
        overflow: "hidden",
        textDecoration: "none",
        background: cardBg,
        border: cardBorder,
      }}
    >
      {/* Top: icon + tên file */}
      <div style={{
        display: "flex", alignItems: "center",
        gap: 12, padding: "12px 14px",
      }}>
        <div style={{
          width: 42, height: 42, borderRadius: 12,
          background: icoBg,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0,
        }}>
          <IcoFile stroke={icoStroke} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            margin: "0 0 2px",
            fontSize: 13, fontWeight: 500, lineHeight: 1.3,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            color: nameColor,
          }}>
            {fileName}
          </p>
          <p style={{
            margin: 0, fontSize: 11,
            color: subColor,
          }}>
            {kind.label}
          </p>
        </div>
      </div>

      {/* Footer — cùng kiểu với image card */}
      <CardFooter isSent={isSent} fileName={fileName} isImage={false} />
    </a>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export default function FileMessageCard({ msg, isSent, UI }) {
  const isImage = (msg.fileType || "").startsWith("image/");
  return isImage
    ? <ImageCard msg={msg} isSent={isSent} UI={UI} />
    : <DocCard   msg={msg} isSent={isSent} UI={UI} />;
}