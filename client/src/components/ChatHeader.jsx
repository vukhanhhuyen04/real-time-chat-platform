import React from "react";
import UserAvatar from "./UserAvatar";
import { OnlineDot, HeaderIconButton, GroupAvatar } from "./ChatWindowParts";

export default function ChatHeader({
  selectedUser,
  selectedGroup,
  groupData,
  currentUser,
  onlineUserIds = [],
  isGroupChat,
  isMobile,
  isTablet,
  showInfo,
  showGroupInfo,
  setShowInfo,
  setShowGroupInfo,
  setShowMobileInfo,
  onBack,
  onStartAudioCall,
  onStartVideoCall,
  UI,
}) {
  const selectedUserId = selectedUser?._id || selectedUser?.id;
  const isDirectUserOnline =
    !!selectedUserId && onlineUserIds.includes(selectedUserId);

  const myId = currentUser?.id || currentUser?._id;

  const otherMembers = (groupData?.members || selectedGroup?.members || []).filter(
    (member) => {
      const memberId = typeof member === "object" ? member._id : member;
      return memberId !== myId;
    }
  );

  const isAnyGroupMemberOnline = otherMembers.some((member) => {
    const memberId = typeof member === "object" ? member._id : member;
    return onlineUserIds.includes(memberId);
  });

  return (
    <div
      style={{
        padding: isMobile ? "12px 10px" : "14px 18px",
        background: "#fff",
        borderBottom: `1.5px solid ${UI.borderSoft}`,
        display: "flex",
        alignItems: "center",
        gap: 12,
        flexShrink: 0,
      }}
    >
      {isMobile && (
        <button
          type="button"
          onClick={onBack}
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            border: "1px solid #dbeafe",
            background: "#eff6ff",
            color: "#2563eb",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            flexShrink: 0,
          }}
          title="Quay lại"
        >
          ←
        </button>
      )}

      {isGroupChat ? (
        <div style={{ position: "relative" }}>
          <GroupAvatar name={groupData?.name || selectedGroup?.name} size={42} />
          <OnlineDot online={isAnyGroupMemberOnline} UI={UI} />
        </div>
      ) : (
        <div style={{ position: "relative" }}>
          <UserAvatar user={selectedUser} size={42} />
          <OnlineDot online={isDirectUserOnline} UI={UI} />
        </div>
      )}

      <div style={{ flex: 1, minWidth: 0 }}>
        <h2
          style={{
            fontWeight: 700,
            fontSize: 15,
            color: UI.title,
            lineHeight: 1.2,
            margin: 0,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {isGroupChat
            ? groupData?.name || selectedGroup?.name
            : selectedUser?.name}
        </h2>

        <p
          style={{
            fontSize: 12,
            color: isGroupChat
              ? (isAnyGroupMemberOnline ? UI.green : UI.textMuted)
              : (isDirectUserOnline ? UI.green : UI.textMuted),
            fontWeight: 600,
            margin: "3px 0 0",
          }}
        >
          {isGroupChat
            ? (isAnyGroupMemberOnline
                ? "Có thành viên đang hoạt động"
                : "Không ai đang hoạt động")
            : (isDirectUserOnline ? "Đang hoạt động" : "Không hoạt động")}
        </p>
      </div>

      <div className="flex items-center gap-1">
        {!isGroupChat && (
          <>
            <HeaderIconButton
              title="Gọi thoại"
              onClick={onStartAudioCall}
              UI={UI}
            >
              <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
            </HeaderIconButton>

            <HeaderIconButton
              title="Gọi video"
              onClick={onStartVideoCall}
              UI={UI}
            >
              <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </HeaderIconButton>
          </>
        )}

        {/* {!isMobile && !isTablet && !isGroupChat && (
          <HeaderIconButton title="Tìm kiếm" UI={UI}>
            <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M21 21l-4.35-4.35m1.85-4.65a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"
              />
            </svg>
          </HeaderIconButton>
        )} */}

        {!isGroupChat && (
          <HeaderIconButton
            title={isMobile ? "Xem thông tin" : showInfo ? "Ẩn thông tin" : "Xem thông tin"}
            onClick={() => {
              if (isMobile) {
                setShowMobileInfo(true);
              } else {
                setShowInfo((v) => !v);
              }
            }}
            UI={UI}
          >
            <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </HeaderIconButton>
        )}

        {isGroupChat && (
          <>
            <HeaderIconButton
              title="Gọi thoại nhóm"
              onClick={onStartAudioCall}
              UI={UI}
            >
              <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
            </HeaderIconButton>

            <HeaderIconButton
              title="Gọi video nhóm"
              onClick={onStartVideoCall}
              UI={UI}
            >
              <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </HeaderIconButton>

            {/* {!isMobile && !isTablet && (
              <HeaderIconButton title="Tìm kiếm" UI={UI}>
                <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                    d="M21 21l-4.35-4.35m1.85-4.65a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"
                  />
                </svg>
              </HeaderIconButton>
            )} */}

            <HeaderIconButton
              title={showGroupInfo ? "Ẩn thông tin nhóm" : "Thông tin nhóm"}
              onClick={() => {
                if (isMobile) {
                  setShowGroupInfo(true);
                } else {
                  setShowGroupInfo((v) => !v);
                }
              }}
              UI={UI}
            >
              <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </HeaderIconButton>
          </>
        )}
      </div>
    </div>
  );
}