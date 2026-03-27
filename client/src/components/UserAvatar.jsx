import React from "react";

const AVATAR_COLORS = [
  "#1a73e8",
  "#e53935",
  "#43a047",
  "#fb8c00",
  "#8e24aa",
  "#00897b",
  "#d81b60",
  "#3949ab",
  "#5e35b1",
  "#039be5",
  "#7cb342",
  "#f4511e",
];

const getAvatarKey = (user) => {
  if (!user) return "unknown";
  return user._id || user.id || user.email || user.name || "unknown";
};

const getAvatarColor = (user) => {
  const key = getAvatarKey(user);
  let hash = 0;

  for (let i = 0; i < key.length; i++) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }

  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const getAvatarInitial = (user) => {
  return user?.name?.trim()?.charAt(0)?.toUpperCase() || "?";
};

function UserAvatar({ user, size = 44, active = false, style = {} }) {
  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user?.name || "avatar"}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          objectFit: "cover",
          flexShrink: 0,
          border: active ? "2.5px solid #3dbd6b" : "2px solid transparent",
          boxShadow: active ? "0 0 0 2px rgba(61,189,107,0.18)" : "none",
          transition: "all 0.2s",
          ...style,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: getAvatarColor(user),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#fff",
        fontWeight: 700,
        fontSize: size * 0.34,
        flexShrink: 0,
        border: active ? "2.5px solid #3dbd6b" : "2px solid transparent",
        boxShadow: active ? "0 0 0 2px rgba(61,189,107,0.18)" : "none",
        transition: "all 0.2s",
        ...style,
      }}
    >
      {getAvatarInitial(user)}
    </div>
  );
}

export default UserAvatar;