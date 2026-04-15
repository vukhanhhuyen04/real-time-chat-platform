import React from "react";
import UserAvatar from "./UserAvatar";
import {
  DateSeparator,
  TypingIndicator,
  ReadStatus,
  GroupAvatar,
} from "./ChatWindowParts";

const getFileHref = (msg) => {
  if (!msg.fileUrl) return "#";
  if (msg.fileUrl.startsWith("http")) return msg.fileUrl;
  return msg.fileUrl;
};

const TypingRow = ({ user, UI }) => (
  <div className="flex mb-3 justify-start">
    <div style={{ marginRight: 8, alignSelf: "flex-end", flexShrink: 0 }}>
      <UserAvatar user={user} size={32} />
    </div>

    <div className="max-w-[78%] sm:max-w-sm lg:max-w-md flex flex-col items-start">
      <div
        style={{
          padding: "10px 14px",
          borderRadius: "18px 18px 18px 6px",
          background: "#e5e5e5",
          color: UI.title,
          border: "none",
          boxShadow: "0 2px 8px rgba(56,130,40,0.05)",
          minWidth: 60,
        }}
      >
        <TypingIndicator UI={UI} />
      </div>
    </div>
  </div>
);

export default function ChatMessages({
  loading,
  messages,
  groupedMessages,
  isGroupChat,
  selectedUser,
  selectedGroup,
  groupData,
  currentUser,
  isTyping,
  groupTypingUser,
  messagesEndRef,
  formatTime,
  UI,
}) {
  return (
    <div
      className="flex-1 overflow-y-auto"
      style={{
        padding: "16px 18px",
        background: UI.pageBg,
      }}
    >
      {loading ? (
        <div className="flex items-center justify-center h-full">
          <div style={{ textAlign: "center", color: UI.textMuted }}>
            <div
              className="animate-spin"
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                border: "2px solid #3dbd6b",
                borderTopColor: "transparent",
                margin: "0 auto 12px",
              }}
            />
            <p style={{ fontSize: 13 }}>Đang tải...</p>
          </div>
        </div>
      ) : messages.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center h-full"
          style={{ color: UI.textMuted }}
        >
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #f0fbf3 0%, #f5fde8 100%)",
              border: `1.5px solid ${UI.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 12,
            }}
          >
            {isGroupChat ? (
              <GroupAvatar name={groupData?.name || selectedGroup?.name} size={52} />
            ) : (
              <UserAvatar user={selectedUser} size={52} />
            )}
          </div>

          <p style={{ fontWeight: 700, color: UI.title, marginBottom: 4 }}>
            {isGroupChat
              ? groupData?.name || selectedGroup?.name
              : selectedUser?.name}
          </p>
          <p style={{ fontSize: 13 }}>Hãy gửi tin nhắn đầu tiên!</p>
        </div>
      ) : (
        <>
          {groupedMessages.map((item) => {
            if (item.type === "date") {
              return <DateSeparator key={item.key} date={item.date} UI={UI} />;
            }

            const { msg } = item;
            const sender = typeof msg.sender === "object" ? msg.sender : null;
            const senderId = sender?._id || msg.sender;
            const isSent =
              senderId === currentUser.id || senderId === currentUser._id;

            return (
              <div
                key={msg._id}
                className={`flex mb-3 ${isSent ? "justify-end" : "justify-start"}`}
              >
                {!isSent && (
                  <div style={{ marginRight: 8, alignSelf: "flex-end", flexShrink: 0 }}>
                    <UserAvatar
                      user={isGroupChat ? sender : selectedUser}
                      size={32}
                    />
                  </div>
                )}

                <div
                  className={`max-w-[78%] sm:max-w-sm lg:max-w-md flex flex-col ${
                    isSent ? "items-end" : "items-start"
                  }`}
                >
                  {!isSent && (
                    <span
                      style={{
                        fontSize: 11,
                        color: UI.textMuted,
                        marginBottom: 4,
                        marginLeft: 4,
                      }}
                    >
                      {isGroupChat
                        ? sender?.name || "Thành viên"
                        : selectedUser?.name}
                    </span>
                  )}

                  <div
                    style={{
                      padding: "10px 14px",
                      borderRadius: isSent
                        ? "18px 18px 6px 18px"
                        : "18px 18px 18px 6px",
                      background: isSent ? "#3dbd6b" : "#e5e5e5",
                      color: isSent ? "#fff" : UI.title,
                      border: "none",
                      boxShadow: isSent
                        ? "0 4px 14px rgba(61,189,107,0.18)"
                        : "0 2px 8px rgba(56,130,40,0.05)",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 14,
                        lineHeight: 1.5,
                        margin: 0,
                        wordBreak: "break-word",
                      }}
                    >
                      {msg.messageType === "file" ? (
                        (msg.fileType || "").startsWith("image/") ? (
                          <a
                            href={getFileHref(msg)}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: "block",
                              textDecoration: "none",
                              color: "inherit",
                            }}
                          >
                            <div
                              style={{
                                width: 240,
                                maxWidth: "100%",
                              }}
                            >
                              <img
                                src={getFileHref(msg)}
                                alt={msg.fileName || msg.content}
                                style={{
                                  width: "100%",
                                  borderRadius: 14,
                                  display: "block",
                                  border: isSent
                                    ? "1px solid rgba(255,255,255,0.22)"
                                    : "1px solid #dbeafe",
                                  marginBottom: 8,
                                  objectFit: "cover",
                                }}
                              />
                              <div
                                style={{
                                  fontSize: 12,
                                  color: isSent ? "#eefbf2" : UI.textMuted,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {msg.fileName || msg.content}
                              </div>
                            </div>
                          </a>
                        ) : (
                          <a
                            href={getFileHref(msg)}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 12,
                              minWidth: 220,
                              maxWidth: 320,
                              padding: "10px 12px",
                              borderRadius: 14,
                              textDecoration: "none",
                              background: isSent ? "rgba(255,255,255,0.14)" : "#f8fafc",
                              border: isSent
                                ? "1px solid rgba(255,255,255,0.18)"
                                : "1px solid #dbeafe",
                              color: isSent ? "#fff" : UI.title,
                            }}
                          >
                            <div
                              style={{
                                width: 42,
                                height: 42,
                                borderRadius: 12,
                                background: isSent ? "rgba(255,255,255,0.16)" : "#eff6ff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                                fontSize: 18,
                              }}
                            >
                              📎
                            </div>

                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div
                                style={{
                                  fontSize: 14,
                                  fontWeight: 700,
                                  lineHeight: 1.35,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  color: isSent ? "#fff" : UI.title,
                                }}
                              >
                                {msg.fileName || msg.content}
                              </div>

                              <div
                                style={{
                                  fontSize: 12,
                                  marginTop: 2,
                                  color: isSent ? "#eefbf2" : UI.textMuted,
                                }}
                              >
                                Tệp đính kèm
                              </div>
                            </div>
                          </a>
                        )
                      ) : (
                        msg.content
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      marginTop: 5,
                      padding: "0 4px",
                      flexDirection: isSent ? "row-reverse" : "row",
                    }}
                  >
                    <span style={{ fontSize: 11, color: UI.textMuted }}>
                      {formatTime(msg.createdAt)}
                    </span>

                    {isSent &&
                      (() => {
                        const myId = currentUser?._id || currentUser?.id;

                        const seenByOthers = (msg.seenBy || []).filter((user) => {
                          const userId = typeof user === "object" ? user._id : user;
                          return userId !== myId;
                        });

                        if (isGroupChat) {
                          return (
                            <span style={{ fontSize: 11, color: UI.textMuted }}>
                              {seenByOthers.length > 0
                                ? `Đã xem bởi: ${seenByOthers
                                    .map((user) =>
                                      typeof user === "object"
                                        ? user.name || "Thành viên"
                                        : "Thành viên"
                                    )
                                    .join(", ")}`
                                : "Đã gửi"}
                            </span>
                          );
                        }

                        return (
                          <ReadStatus
                            status={msg.status || "sent"}
                            isGroupChat={isGroupChat}
                            seenBy={msg.seenBy || []}
                          />
                        );
                      })()}
                  </div>
                </div>
              </div>
            );
          })}

          {!isGroupChat && isTyping && (
            <TypingRow
              user={selectedUser}
              UI={UI}
            />
          )}

          {isGroupChat && groupTypingUser && (
            <TypingRow
              user={{ name: groupTypingUser.name }}
              UI={UI}
            />
          )}

          <div ref={messagesEndRef} />
        </>
      )}
    </div>
  );
}