import React from "react";
import EmojiPicker from "emoji-picker-react";

export default function ChatComposer({
  newMessage,
  handleTyping,
  handleKeyDown,
  handleSendMessage,
  handleChooseFile,
  handleFileChange,
  showEmojiPicker,
  setShowEmojiPicker,
  handleEmojiClick,
  emojiPickerRef,
  inputRef,
  fileInputRef,
  selectedFile,
  selectedFilePreview,
  handleRemoveSelectedFile,
  UI,
}) {
  const isImageFile = selectedFile?.type?.startsWith("image/");

  return (
    <div
      style={{
        padding: "12px 14px",
        borderTop: `1.5px solid ${UI.borderSoft}`,
        background: "#fff",
        flexShrink: 0,
      }}
    >
      {selectedFile && (
        <div
          style={{
            marginBottom: 12,
            padding: 10,
            borderRadius: 14,
            border: `1.5px solid ${UI.border}`,
            background: UI.softBg,
          }}
        >
          {isImageFile && selectedFilePreview ? (
            <div style={{ position: "relative" }}>
              <img
                src={selectedFilePreview}
                alt={selectedFile.name}
                style={{
                  width: 120,
                  height: 120,
                  objectFit: "cover",
                  borderRadius: 12,
                  display: "block",
                  border: "1px solid #dbeafe",
                }}
              />
              <button
                type="button"
                onClick={handleRemoveSelectedFile}
                title="Xoá file đã chọn"
                style={{
                  position: "absolute",
                  top: 6,
                  right: 6,
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  border: "1px solid #fecaca",
                  background: "#fff1f1",
                  color: "#ef4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: "#eff6ff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  color: "#2563eb",
                  fontWeight: 700,
                }}
              >
                📎
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: UI.title,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {selectedFile.name}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: UI.textMuted,
                    marginTop: 2,
                  }}
                >
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </div>
              </div>

              <button
                type="button"
                onClick={handleRemoveSelectedFile}
                title="Xoá file đã chọn"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  border: "1px solid #fecaca",
                  background: "#fff1f1",
                  color: "#ef4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                ✕
              </button>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSendMessage} className="flex items-center gap-2">
        <div style={{ position: "relative", flexShrink: 0 }} ref={emojiPickerRef}>
          <button
            type="button"
            title="Emoji"
            onClick={() => setShowEmojiPicker((prev) => !prev)}
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              border: `1.5px solid ${UI.border}`,
              background: UI.softBg,
              color: UI.textMuted,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <svg style={{ width: 19, height: 19 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </button>

          {showEmojiPicker && (
            <div
              style={{
                position: "absolute",
                bottom: 48,
                left: 0,
                zIndex: 1000,
                boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              <EmojiPicker onEmojiClick={handleEmojiClick} />
            </div>
          )}
        </div>

        <div className="flex-1 relative">
          <input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={handleTyping}
            onKeyDown={handleKeyDown}
            placeholder="Nhập tin nhắn..."
            style={{
              width: "100%",
              height: 44,
              borderRadius: 14,
              border: `1.5px solid ${UI.border}`,
              background: UI.softBg,
              color: UI.title,
              fontSize: 14,
              outline: "none",
              padding: "0 14px",
              transition: "all 0.2s",
            }}
            onFocus={(e) => {
              e.currentTarget.style.background = "#fff";
              e.currentTarget.style.borderColor = "#9fddb0";
            }}
            onBlur={(e) => {
              e.currentTarget.style.background = UI.softBg;
              e.currentTarget.style.borderColor = UI.border;
            }}
          />
        </div>

        <button
          type="button"
          title="Đính kèm"
          onClick={handleChooseFile}
          style={{
            width: 38,
            height: 38,
            borderRadius: "50%",
            border: `1.5px solid ${UI.border}`,
            background: UI.softBg,
            color: UI.textMuted,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          <svg style={{ width: 19, height: 19 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.8}
              d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
            />
          </svg>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />

        <button
          type="submit"
          disabled={!newMessage.trim() && !selectedFile}
          title="Gửi"
          style={{
            width: 42,
            height: 42,
            borderRadius: "50%",
            border: "none",
            background: newMessage.trim() || selectedFile
              ? "linear-gradient(100deg, #1a7a40 0%, #3dbd6b 60%, #96d400 100%)"
              : "#cfe8d5",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: newMessage.trim() || selectedFile ? "pointer" : "not-allowed",
            flexShrink: 0,
            boxShadow: newMessage.trim() || selectedFile
              ? "0 4px 14px rgba(61,189,107,0.22)"
              : "none",
            transition: "all 0.2s",
          }}
        >
          <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 19l9 2-9-18-9 18 9 2zm0 0v-8"
            />
          </svg>
        </button>
      </form>
    </div>
  );
}