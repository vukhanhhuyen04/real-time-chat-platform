import { useEffect, useState } from "react";
import { getFriends } from "../services/ContactService";
import UserAvatar from "./UserAvatar";

export default function FriendList() {
  const [friends, setFriends] = useState([]);

  const loadFriends = async () => {
    try {
      const res = await getFriends();

      const sortedFriends = [...(res.data || [])].sort((a, b) =>
        (a.name || "").localeCompare(b.name || "", "vi", { sensitivity: "base" })
      );

      setFriends(sortedFriends);
    } catch (error) {
      console.error("Lỗi load friends:", error);
      setFriends([]);
    }
  };

  const groupedFriends = friends.reduce((acc, friend) => {
    const firstChar = (friend.name || "").trim().charAt(0).toUpperCase();
    const key = firstChar || "#";

    if (!acc[key]) acc[key] = [];
    acc[key].push(friend);

    return acc;
    }, {});

  useEffect(() => {
    loadFriends();
  }, []);

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="px-3 pt-4 pb-3 flex-shrink-0">
        <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide px-1 mb-1">
          Danh sách bạn bè
        </p>
        <p className="text-sm text-slate-400 px-1">
          {friends.length} bạn bè
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {friends.length === 0 ? (
            <p className="text-sm text-slate-400 px-1 py-2">Chưa có bạn bè</p>
            ) : (
            Object.keys(groupedFriends).map((letter) => (
                <div key={letter} className="mb-3">
                <div className="px-2 py-1">
                    <p className="text-xs font-semibold text-slate-400 uppercase">
                    {letter}
                    </p>
                </div>

                {groupedFriends[letter].map((friend) => (
                    <div
                    key={friend._id}
                    className="flex items-center gap-3 px-2 py-3 rounded-2xl hover:bg-slate-50 transition-colors"
                    >
                    <UserAvatar user={friend} size={44} />

                    <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-slate-800 truncate">
                        {friend.name}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                        {friend.email}
                        </p>
                    </div>
                    </div>
                ))}
                </div>
            ))
            )}
      </div>
    </div>
  );
}