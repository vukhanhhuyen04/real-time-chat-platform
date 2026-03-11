import { useState, useEffect } from 'react';
import socketService from './services/socket.service';
import ChatWindow from './components/ChatWindow';
import ConversationList from './components/ConversationList';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
  // TẠM THỜI FAKE USER ĐỂ TEST
  const fakeUser = {
    _id: '507f1f77bcf86cd799439011', // Fake ID
    username: 'TestUser',
    email: 'test@test.com'
  };
  
  setCurrentUser(fakeUser);
  
  // Fake token
  const fakeToken = 'fake-token-for-testing';
  // socketService.connect(fakeToken); // Tạm comment vì chưa có token thật

    return () => {
      socketService.disconnect();
    };
  }, []);

  const handleSelectUser = (user) => {
    setSelectedUser(user);
  };

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Vui lòng đăng nhập</h2>
          <p className="text-gray-600">Bạn cần đăng nhập để sử dụng chat</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-1/3 bg-white border-r">
        <div className="p-4 border-b bg-blue-500 text-white">
          <h1 className="text-xl font-bold">Messages</h1>
          <p className="text-sm opacity-90">{currentUser.username}</p>
        </div>
        <ConversationList 
          currentUser={currentUser}
          onSelectUser={handleSelectUser}
        />
      </div>

      {/* Chat Window */}
      <div className="flex-1">
        <ChatWindow 
          selectedUser={selectedUser} 
          currentUser={currentUser}
        />
      </div>
    </div>
  );
}

export default App;