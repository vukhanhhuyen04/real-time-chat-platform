import React, { useState } from "react";
import UserAvatar from "./UserAvatar";
import groupService from "../services/group.service";
import socketService from "../services/socket.service";

const GroupChatInfo = ({
  selectedGroup,
  currentUser,
  UI,
  isMobile = false,
  files = [],
  images = [],
  contacts = [],
  onGroupUpdated,
  onGroupLeft,
  onGroupDissolved,
}) => {
  const [activeTab, setActiveTab] = React.useState("files");
  const [showMembers, setShowMembers] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedToAdd, setSelectedToAdd] = useState([]);
  const [loading, setLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  if (!selectedGroup) return null;

  const ownerId =
    typeof selectedGroup.owner === "object"
      ? selectedGroup.owner._id
      : selectedGroup.owner;

  const myId = currentUser?.id || currentUser?._id;
  const isOwner = ownerId === myId;

  const memberIds = (selectedGroup.members || []).map((m) =>
    typeof m === "object" ? m._id : m
  );
  const nonMembers = (contacts || []).filter((c) => !memberIds.includes(c._id));

  const visibleItems = activeTab === "files" ? files : images;
  //thêm thời gian cho panel lưu trữ file
  const sortedVisibleItems = [...visibleItems].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );

  const formatAttachmentTime = (timestamp) => {
    if (!timestamp) return "";
    return new Date(timestamp).toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  // ─── Thêm thành viên ───
  const handleAddMembers = async () => {
    if (!selectedToAdd.length) return;
    try {
      setLoading(true);
      const res = await groupService.addMembers(selectedGroup._id, {
        memberIds: selectedToAdd,
      });
      onGroupUpdated?.(res.data.group);
      setShowAddModal(false);
      setSelectedToAdd([]);

      socketService.notifyMemberRemoved(selectedGroup._id, null);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ─── Xoá thành viên ───
  const handleRemoveMember = async (memberId) => {
    try {
      setLoading(true);
      const res = await groupService.removeMember(selectedGroup._id, { memberId });
      onGroupUpdated?.(res.data.group);

      socketService.notifyMemberRemoved(selectedGroup._id, memberId);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setConfirmAction(null);
    }
  };

  // ─── Rời nhóm ───
  const handleLeaveGroup = async () => {
    try {
      setLoading(true);
      await groupService.leaveGroup(selectedGroup._id);
      onGroupLeft?.(selectedGroup._id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setConfirmAction(null);
    }
  };

  // ─── Giải tán nhóm ───
  const handleDissolveGroup = async () => {
    try {
      setLoading(true);
      await groupService.dissolveGroup(selectedGroup._id);
      onGroupDissolved?.(selectedGroup._id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setConfirmAction(null);
    }
  };

  const handleConfirm = () => {
    if (!confirmAction) return;
    if (confirmAction.type === "leave") handleLeaveGroup();
    else if (confirmAction.type === "dissolve") handleDissolveGroup();
    else if (confirmAction.type === "remove") handleRemoveMember(confirmAction.memberId);
  };

  const confirmMessages = {
    leave: { title: "Rời nhóm?", desc: "Bạn sẽ không thể xem tin nhắn nhóm này nữa." },
    dissolve: { title: "Giải tán nhóm?", desc: "Toàn bộ tin nhắn và thành viên sẽ bị xoá khỏi nhóm." },
    remove: { title: "Xoá thành viên?", desc: "Thành viên này sẽ bị xoá khỏi nhóm." },
  };

  const actions = [
    {
      title: "Gọi thoại",
      icon: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z",
    },
    {
      title: "Gọi video",
      icon: "M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z",
    },
  ];

  return (
    <div style={{ background: "#fff", minHeight: "100%", position: "relative" }}>

      {/* ── Avatar + tên nhóm + actions ── */}
      <div
        style={{
          padding: isMobile ? "22px 18px 16px" : "26px 22px 18px",
          borderBottom: `1px solid ${UI.borderSoft}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div
          style={{
            width: 86,
            height: 86,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #e5e7eb 0%, #d1d5db 100%)",
            color: "#475569",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            fontSize: 32,
            marginBottom: 12,
            flexShrink: 0,
          }}
        >
          {selectedGroup.name?.trim()?.charAt(0)?.toUpperCase() || "G"}
        </div>

        <h3
          style={{
            fontWeight: 700,
            fontSize: 16,
            color: UI.title,
            margin: 0,
            textAlign: "center",
          }}
        >
          {selectedGroup.name}
        </h3>

        <p style={{ fontSize: 13, color: UI.textMuted, margin: "6px 0 0" }}>
          {selectedGroup.members?.length || 0} thành viên
        </p>

        {/* Nút action */}
        <div
          style={{
            display: "flex",
            gap: 12,
            marginTop: 18,
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
          {actions.map((btn) => (
            <button
              key={btn.title}
              title={btn.title}
              style={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                border: `1.5px solid ${UI.border}`,
                background: UI.softBg,
                color: UI.textSoft,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={btn.icon} />
              </svg>
            </button>
          ))}
        </div>
      </div>

      {/* ── Thành viên ── */}
      <div
        style={{
          padding: isMobile ? "14px 16px" : "16px 18px",
          borderBottom: `1px solid ${UI.borderSoft}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
          }}
        >
          <button
            onClick={() => setShowMembers((v) => !v)}
            style={{
              background: "none",
              border: "none",
              fontWeight: 700,
              fontSize: 14,
              color: UI.title,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: 0,
            }}
          >
            <svg
              style={{
                width: 14,
                height: 14,
                transform: showMembers ? "rotate(90deg)" : "rotate(0deg)",
                transition: "transform 0.2s",
              }}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            Thành viên ({selectedGroup.members?.length || 0})
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            title="Thêm thành viên"
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              border: `1.5px solid ${UI.border}`,
              background: UI.softBg,
              color: UI.greenDark,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
          </button>
        </div>

        {showMembers && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {selectedGroup.members?.map((member) => {
              const memberId = typeof member === "object" ? member._id : member;
              const memberName = typeof member === "object" ? member.name : memberId;
              const isThisOwner = memberId === ownerId;
              const isMe = memberId === myId;

              return (
                <div
                  key={memberId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "8px 6px",
                    borderRadius: 10,
                    background: isMe ? "#f0fbf3" : "transparent",
                  }}
                >
                  <UserAvatar
                    user={typeof member === "object" ? member : { _id: memberId, name: memberName }}
                    size={34}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: UI.title,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {memberName} {isMe && "(Bạn)"}
                      </span>
                      {isThisOwner && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            color: UI.greenDark,
                            background: "#e6f4ec",
                            borderRadius: 6,
                            padding: "1px 7px",
                            flexShrink: 0,
                          }}
                        >
                          Trưởng nhóm
                        </span>
                      )}
                    </div>
                  </div>

                  {isOwner && !isMe && (
                    <button
                      onClick={() => setConfirmAction({ type: "remove", memberId })}
                      title="Xoá khỏi nhóm"
                      style={{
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
                        flexShrink: 0,
                      }}
                    >
                      <svg style={{ width: 13, height: 13 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              );
            })}

            {isOwner && (
                <button
                onClick={() => setConfirmAction({ type: "dissolve" })}
                style={{
                    width: "100%", height: 42, borderRadius: 12,
                    border: "1.5px solid #fecaca", background: "#fff1f1",
                    color: "#ef4444", fontSize: 14, fontWeight: 600,
                    cursor: "pointer", display: "flex",
                    alignItems: "center", justifyContent: "center", gap: 8,
                }}
                >
                <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Giải tán nhóm
                </button>
            )}

            {!isOwner && (
                <button
                onClick={() => setConfirmAction({ type: "leave" })}
                style={{
                    width: "100%", height: 42, borderRadius: 12,
                    border: "1.5px solid #fecaca", background: "#fff1f1",
                    color: "#ef4444", fontSize: 14, fontWeight: 600,
                    cursor: "pointer", display: "flex",
                    alignItems: "center", justifyContent: "center", gap: 8,
                }}
                >
                <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Rời nhóm
                </button>
            )}
          </div>
        )}
      </div>

      {/* ── File / Hình ảnh (giống ChatInfo) ── */}
      <div style={{ padding: isMobile ? "14px 16px 20px" : "16px 18px 20px" }}>
        <div
          style={{
            display: "flex",
            gap: 18,
            borderBottom: `1px solid ${UI.borderSoft}`,
            marginBottom: 14,
            overflowX: "auto",
          }}
        >
          {["files", "images"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                paddingBottom: 10,
                background: "none",
                border: "none",
                borderBottom: activeTab === tab ? "2px solid #2563eb" : "2px solid transparent",
                color: activeTab === tab ? "#2563eb" : "#64748b",
                fontSize: 14,
                fontWeight: activeTab === tab ? 700 : 500,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {tab === "files" ? "File đính kèm" : "Hình ảnh"}
            </button>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            overflowY: "auto",
            maxHeight: isMobile ? "none" : "420px",
            paddingRight: 4,
          }}
        >
          {sortedVisibleItems.length === 0 ? (
            <div style={{ fontSize: 13, color: UI.textMuted, padding: "8px 4px" }}>
              {activeTab === "files" ? "Chưa có file đính kèm" : "Chưa có hình ảnh"}
            </div>
          ) : (
            sortedVisibleItems.map((item) => {
              const isImage = (item.fileType || "").startsWith("image/");
              return (
                <a
                  key={item._id}
                  href={item.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "8px 6px",
                    borderRadius: 12,
                    cursor: "pointer",
                    textDecoration: "none",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#eff6ff"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  {isImage ? (
                    <img
                      src={item.fileUrl}
                      alt={item.fileName || item.content}
                      style={{
                        width: 40, height: 40, objectFit: "cover",
                        borderRadius: 12, flexShrink: 0, border: "1px solid #dbeafe",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 40, height: 40, borderRadius: 12,
                        background: "#eff6ff", display: "flex",
                        alignItems: "center", justifyContent: "center",
                        flexShrink: 0, color: "#2563eb", fontWeight: 700, fontSize: 12,
                      }}
                    >
                      📎
                    </div>
                  )}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: UI.title,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.fileName || item.content}
                    </div>

                    <div
                      style={{
                        fontSize: 12,
                        color: UI.textMuted,
                        marginTop: 2,
                      }}
                    >
                      {formatAttachmentTime(item.createdAt)}
                    </div>
                  </div>
                </a>
              );
            })
          )}
        </div>

        {/* <button
          style={{
            width: "100%", marginTop: 16, height: 44,
            borderRadius: 14, border: "1.5px solid #dbeafe",
            background: "#eff6ff", color: "#2563eb",
            fontSize: 14, fontWeight: 700, cursor: "pointer",
          }}
        >
          Xem tất cả
        </button> */}
      </div>

      {/* ── Modal xác nhận ── */}
      {confirmAction && (
        <div
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999,
          }}
          onClick={() => setConfirmAction(null)}
        >
          <div
            style={{
              background: "#fff", borderRadius: 18,
              padding: "28px 24px 22px", width: 320,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontWeight: 700, fontSize: 16, color: UI.title, margin: "0 0 8px" }}>
              {confirmMessages[confirmAction.type]?.title}
            </h3>
            <p style={{ fontSize: 13, color: UI.textMuted, margin: "0 0 20px" }}>
              {confirmMessages[confirmAction.type]?.desc}
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setConfirmAction(null)}
                style={{
                  flex: 1, height: 40, borderRadius: 10,
                  border: `1.5px solid ${UI.border}`, background: UI.softBg,
                  color: UI.textSoft, fontSize: 14, fontWeight: 600, cursor: "pointer",
                }}
              >
                Huỷ
              </button>
              <button
                onClick={handleConfirm}
                disabled={loading}
                style={{
                  flex: 1, height: 40, borderRadius: 10, border: "none",
                  background: "#ef4444", color: "#fff",
                  fontSize: 14, fontWeight: 600, cursor: "pointer",
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? "Đang xử lý..." : "Xác nhận"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal thêm thành viên ── */}
      {showAddModal && (
        <div
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999,
          }}
          onClick={() => { setShowAddModal(false); setSelectedToAdd([]); }}
        >
          <div
            style={{
              background: "#fff", borderRadius: 18,
              padding: "24px 20px 20px", width: 340,
              maxHeight: "70vh", display: "flex", flexDirection: "column",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontWeight: 700, fontSize: 16, color: UI.title, margin: "0 0 14px" }}>
              Thêm thành viên
            </h3>

            {nonMembers.length === 0 ? (
              <p style={{ fontSize: 13, color: UI.textMuted, textAlign: "center", padding: "20px 0" }}>
                Tất cả bạn bè đã là thành viên nhóm
              </p>
            ) : (
              <div style={{ overflowY: "auto", flex: 1, marginBottom: 14 }}>
                {nonMembers.map((contact) => {
                  const checked = selectedToAdd.includes(contact._id);
                  return (
                    <div
                      key={contact._id}
                      onClick={() =>
                        setSelectedToAdd((prev) =>
                          checked ? prev.filter((id) => id !== contact._id) : [...prev, contact._id]
                        )
                      }
                      style={{
                        display: "flex", alignItems: "center", gap: 10,
                        padding: "8px 6px", borderRadius: 10, cursor: "pointer",
                        background: checked ? "#f0fbf3" : "transparent",
                      }}
                    >
                      <UserAvatar user={contact} size={36} />
                      <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: UI.title }}>
                        {contact.name}
                      </span>
                      <div
                        style={{
                          width: 20, height: 20, borderRadius: "50%",
                          border: `2px solid ${checked ? UI.green : UI.border}`,
                          background: checked ? UI.green : "#fff",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {checked && (
                          <svg style={{ width: 11, height: 11, color: "#fff" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => { setShowAddModal(false); setSelectedToAdd([]); }}
                style={{
                  flex: 1, height: 40, borderRadius: 10,
                  border: `1.5px solid ${UI.border}`, background: UI.softBg,
                  color: UI.textSoft, fontSize: 14, fontWeight: 600, cursor: "pointer",
                }}
              >
                Huỷ
              </button>
              <button
                onClick={handleAddMembers}
                disabled={!selectedToAdd.length || loading}
                style={{
                  flex: 1, height: 40, borderRadius: 10, border: "none",
                  background: selectedToAdd.length ? UI.green : "#cfe8d5",
                  color: "#fff", fontSize: 14, fontWeight: 600,
                  cursor: selectedToAdd.length ? "pointer" : "not-allowed",
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? "Đang thêm..." : `Thêm (${selectedToAdd.length})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupChatInfo;