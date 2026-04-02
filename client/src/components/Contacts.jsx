import { useEffect, useState } from "react";
import socketService from "../services/socket.service";
import {
  searchUsers,
  sendFriendRequest,
  getReceivedRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  getSentRequests,
} from "../services/ContactService";

const ZALO_GREEN = "#1a8a4a";

const avatarColor = (name = "") => {
  const colors = [
    "#1a73e8", "#e53935", "#43a047", "#fb8c00",
    "#8e24aa", "#00897b", "#d81b60", "#3949ab",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

export default function Contacts() {
  const [keyword, setKeyword] = useState("");
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [sentRequests, setSentRequests] = useState([]);

  const handleSearch = async () => {
    if (!keyword.trim()) return;
    try {
      const res = await searchUsers(keyword);
      setUsers(res.data);
      setHasSearched(true);
    } catch (error) {
      alert(error.response?.data?.message || "Lỗi tìm kiếm");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  const loadRequests = async () => {
    try {
      const res = await getReceivedRequests();
      setRequests(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSendRequest = async (receiverId) => {
    try {
      await sendFriendRequest(receiverId);
      setUsers((prev) =>
        prev.map((user) =>
          user._id === receiverId ? { ...user, relation: "sent" } : user
        )
      );
      socketService.emitFriendRequest(receiverId);
      await loadSentRequests(); 
    } catch (error) {
      alert(error.response?.data?.message || "Gửi lời mời thất bại");
    }
  };

  const handleAccept = async (requestId, senderId) => {
    try {
      await acceptFriendRequest(requestId);
      setRequests((prev) => prev.filter((item) => item._id !== requestId));
      setUsers((prev) =>
        prev.map((user) =>
          user._id === senderId ? { ...user, relation: "friend" } : user
        )
      );
      // Notify người gửi
      socketService.emitFriendRequestAccepted(senderId);
    } catch (error) {
      alert(error.response?.data?.message || "Chấp nhận thất bại");
    }
  };

  const handleReject = async (requestId, senderId) => {
    try {
      await rejectFriendRequest(requestId);
      setRequests((prev) => prev.filter((item) => item._id !== requestId));
      socketService.emitFriendRequestRejected(senderId);
    } catch (error) {
      alert(error.response?.data?.message || "Từ chối thất bại");
    }
  };

  const loadSentRequests = async () => {
    try{
      const res = await getSentRequests();
      setSentRequests(res.data);
    }catch (error){
      console.error(error);
    }
  };

  useEffect(() => {
    loadRequests();
    loadSentRequests();

    socketService.onFriendRequest(() => {
      loadRequests();
    });

    //nhận được thông báo bị từ chối -> xoá khỏi danh sách đã gửi
    socketService.onFriendRequestRejected(() => {
      loadSentRequests();

      setUsers((prev) =>
        prev.map((user) =>
          user.relation === "sent" ? { ...user, relation: "none" } : user
        )
      );
    });
    
    //lời mơi được chấp nhận -> cập nhật danh sách 
    socketService.onFriendRequestAccepted(() => {
      loadSentRequests();

      setUsers((prev) =>
        prev.map((user) =>
          user.relation === "sent" ? { ...user, relation: "friend" } : user
        )
      );
    });

    return () => {
      socketService.off("friend:request");
    };
  }, []);

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="px-3 pt-4 pb-3 flex-shrink-0">
        <div className="flex items-center gap-2">

            {/* Search bar */}
            <div className="flex-1 flex items-center gap-2 bg-slate-100 rounded-full px-3 py-2 border border-slate-200">
            <svg className="w-4 h-4 text-slate-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>

            <input
                type="text"
                placeholder="Nhập tên hoặc email"
                value={keyword}
                onChange={(e) => {
                  const newValue = e.target.value;
                  setKeyword(newValue); // Cập nhật state để hiển thị chữ
                  handleSearch(newValue); // Gọi hàm tìm kiếm luôn
                }}
                onKeyDown={handleKeyDown}
                className="flex-1 bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none"
            />

            {keyword && (
                <button
                onClick={() => { setKeyword(""); setUsers([]); setHasSearched(false); }}
                className="text-slate-400 hover:text-slate-600 text-xs"
                >
                ✕
                </button>
            )}

            <button
                onClick={handleSearch}
                className="text-sm font-medium px-3 py-1 rounded-full text-white flex-shrink-0"
                style={{ backgroundColor: ZALO_GREEN }}
            >
                Tìm
            </button>
            </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">

        {/* Kết quả tìm kiếm */}
        <div className="mb-1">
          <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide px-1 mb-1">
            Kết quả tìm kiếm
          </p>

          {!hasSearched ? (
            <p className="text-sm text-slate-400 px-1 py-2">Nhập tên để tìm kiếm</p>
          ) : users.length === 0 ? (
            <p className="text-sm text-slate-400 px-1 py-2">Chưa có kết quả</p>
          ) : (
            users.map((user) => (
              <div
                key={user._id}
                className="flex items-center gap-3 px-2 py-3 rounded-2xl hover:bg-slate-50 transition-colors"
              >
                {/* Avatar */}
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0"
                  style={{ background: avatarColor(user.name) }}
                >
                  {user.name?.charAt(0).toUpperCase()}
                </div>

                {/* Tên + email */}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-slate-800 truncate flex items-center gap-1">
                    {user.name}
                    {user.relation === "friend" && (
                      <span
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{ background: "#e8f5ee", color: ZALO_GREEN }}
                      >
                        Bạn bè
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-400 truncate">{user.email}</p>
                </div>

                {/* Nút hành động */}
                {user.relation === "none" && (
                  <button
                    onClick={() => handleSendRequest(user._id)}
                    className="text-xs font-medium px-3 py-1.5 rounded-full border flex-shrink-0"
                    style={{ color: ZALO_GREEN, borderColor: "#b6dfc7", background: "#e8f5ee" }}
                  >
                    + Kết bạn
                  </button>
                )}
                {user.relation === "sent" && (
                  <span className="text-xs text-slate-400 px-3 py-1.5 rounded-full bg-slate-100 flex-shrink-0">
                    Đã gửi
                  </span>
                )}
                {user.relation === "received" && (
                  <span className="text-xs text-slate-400 px-3 py-1.5 rounded-full bg-slate-100 flex-shrink-0">
                    Đã gửi cho bạn
                  </span>
                )}
              </div>
            ))
          )}
        </div>

        {/* Divider */}
        <div className="border-t border-slate-100 my-3" />

        {/* Lời mời kết bạn đã gửi*/}
        <div className="mb-1">
          <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide px-1 mb-1">
            Lời mời đã gửi
          </p>

          {sentRequests.length === 0 ? (
            <p className="text-sm text-slate-400 px-1 py-2">Chưa gửi lời mời nào</p>
          ) : (
            sentRequests.map((request) => (
              <div
                key={request._id}
                className="flex items-center gap-3 px-2 py-3 rounded-2xl hover:bg-slate-50 transition-colors"
              >
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0"
                  style={{ background: avatarColor(request.receiver?.name) }}
                >
                  {request.receiver?.name?.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-slate-800 truncate">
                    {request.receiver?.name}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {request.receiver?.email}
                  </p>
                </div>

                <span className="text-xs text-slate-400 px-3 py-1.5 rounded-full bg-slate-100 flex-shrink-0">
                  Chờ chấp nhận
                </span>
              </div>
            ))
          )}
        </div>

        {/* Lời mời kết bạn */}
        <div>
          <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide px-1 mb-1">
            Lời mời kết bạn
          </p>

          {requests.length === 0 ? (
            <p className="text-sm text-slate-400 px-1 py-2">Không có lời mời nào</p>
          ) : (
            requests.map((request) => (
              <div
                key={request._id}
                className="flex items-center gap-3 px-2 py-3 rounded-2xl hover:bg-slate-50 transition-colors"
              >
                {/* Avatar */}
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0"
                  style={{ background: avatarColor(request.sender?.name) }}
                >
                  {request.sender?.name?.charAt(0).toUpperCase()}
                </div>

                {/* Tên + email */}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-slate-800 truncate">
                    {request.sender?.name}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {request.sender?.email}
                  </p>
                </div>

                {/* Nút chấp nhận + từ chối */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => handleAccept(request._id, request.sender?._id)}
                    className="text-xs font-medium px-3 py-1.5 rounded-full text-white"
                    style={{ backgroundColor: ZALO_GREEN }}
                  >
                    Chấp nhận
                  </button>
                  <button 
                    onClick={() => handleReject(request._id, request.sender?._id)}
                    className="text-xs text-slate-400 px-2 py-1.5 rounded-full bg-slate-100 hover:bg-red-100 hover:text-red-500 transition-colors"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}