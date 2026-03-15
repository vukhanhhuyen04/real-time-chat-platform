import React, { useState, useEffect, useRef } from 'react';
import socketService from '../services/socket.service';
import { messageAPI } from '../services/api.services';

const ChatWindow = ({ selectedUser, currentUser }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Load lịch sử chat khi chọn user
  useEffect(() => {
    if (!selectedUser) return;

    loadChatHistory();
  }, [selectedUser]);

  // Setup socket listeners
  useEffect(() => {
    if (!selectedUser) return;

    // Nhận tin nhắn mới
    socketService.onMessageReceive((data) => {
      if (data.message.sender._id === selectedUser._id) {
        setMessages(prev => [...prev, data.message]);
        
        // Tự động đánh dấu đã đọc
        socketService.markAsRead([data.message._id], data.message.sender._id);
      }
    });

    // Xác nhận tin nhắn đã gửi
    socketService.onMessageSent((data) => {
      setMessages(prev => [...prev, data.message]);
    });

    // Lỗi khi gửi tin nhắn
    socketService.onMessageError((data) => {
      console.error('Error sending message:', data.error);
      alert('Lỗi khi gửi tin nhắn: ' + data.error);
    });

    // Xác nhận đã đọc
    socketService.onMessageReadConfirmed((data) => {
      setMessages(prev => 
        prev.map(msg => 
          data.messageIds.includes(msg._id) 
            ? { ...msg, status: 'read' }
            : msg
        )
      );
    });

    // Typing indicator
    socketService.onTypingShow((data) => {
      if (data.userId === selectedUser._id) {
        setIsTyping(true);
      }
    });

    socketService.onTypingHide((data) => {
      if (data.userId === selectedUser._id) {
        setIsTyping(false);
      }
    });

    return () => {
      socketService.off('message:receive');
      socketService.off('message:sent');
      socketService.off('message:error');
      socketService.off('message:read:confirmed');
      socketService.off('typing:show');
      socketService.off('typing:hide');
    };
  }, [selectedUser]);

  // Auto scroll to bottom
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChatHistory = async () => {
    try {
      setLoading(true);
      const response = await messageAPI.getChatHistory(selectedUser._id);
      
      setMessages(response.messages);

      // Đánh dấu các tin nhắn chưa đọc
      const unreadMessages = response.messages
        .filter((msg) => {
          const receiverId =
            typeof msg.receiver === "object" ? msg.receiver._id : msg.receiver;

          return (
            (receiverId === currentUser.id || receiverId === currentUser._id) &&
            msg.status !== "read"
          );
        })
        .map(msg => msg._id);

      if (unreadMessages.length > 0) {
        socketService.markAsRead(unreadMessages, selectedUser._id);
      }
    } catch (error) {
      console.error('Error loading chat history:', error);
      alert('Không thể tải lịch sử chat');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    
    if (!newMessage.trim()) return;

    try {
      socketService.sendMessage(selectedUser._id, newMessage.trim());
      setNewMessage('');
      
      // Stop typing
      socketService.stopTyping(selectedUser._id);
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Không thể gửi tin nhắn. Vui lòng thử lại.');
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Send typing start
    socketService.startTyping(selectedUser._id);

    // Set timeout to stop typing
    typingTimeoutRef.current = setTimeout(() => {
      socketService.stopTyping(selectedUser._id);
    }, 1000);
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!selectedUser) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 bg-gray-50">
        <div className="text-center">
          <svg className="w-24 h-24 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <p className="text-xl">Chọn một người để bắt đầu chat</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="border-b p-4 bg-white shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
            {selectedUser.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="font-semibold text-lg">{selectedUser.name}</h2>
            <p className="text-sm text-gray-500">{selectedUser.email}</p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-gray-500">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-2"></div>
              <p>Đang tải...</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <p>Chưa có tin nhắn. Hãy gửi tin nhắn đầu tiên!</p>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const senderId =
                typeof msg.sender === "object" ? msg.sender._id : msg.sender;

              const isSent = senderId === currentUser.id || senderId === currentUser._id;
              
              return (
                <div
                  key={msg._id}
                  className={`flex ${isSent ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs md:max-w-md px-4 py-2 rounded-lg shadow-sm ${
                      isSent
                        ? 'bg-blue-500 text-white rounded-br-none'
                        : 'bg-white text-gray-800 rounded-bl-none border'
                    }`}
                  >
                    <p className="break-words">{msg.content}</p>
                    <div className="flex items-center justify-between mt-1 gap-2">
                      <span className={`text-xs ${isSent ? 'text-blue-100' : 'text-gray-500'}`}>
                        {formatTime(msg.createdAt)}
                      </span>
                      {isSent && (
                        <span className="text-xs">
                          {msg.status === 'read' ? (
                            <span className="text-blue-100">✓✓</span>
                          ) : msg.status === 'delivered' ? (
                            <span className="text-blue-200">✓✓</span>
                          ) : (
                            <span className="text-blue-200">✓</span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white px-4 py-2 rounded-lg text-gray-500 text-sm italic border shadow-sm">
                  <span className="inline-flex gap-1">
                    <span className="animate-bounce">•</span>
                    <span className="animate-bounce delay-100">•</span>
                    <span className="animate-bounce delay-200">•</span>
                  </span>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input Area */}
      <form onSubmit={handleSendMessage} className="border-t p-4 bg-white">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={handleTyping}
            placeholder="Nhập tin nhắn..."
            className="flex-1 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            autoFocus
          />
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatWindow;