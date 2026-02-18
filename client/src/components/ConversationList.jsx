import React, { useState, useEffect } from "react";
import axios from "axios";

const ConversationList = ({ currentUser, onSelectUser }) => {
  const [conversations, setConversations] = useState([]);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const response = await axios.get('/api/messages/conversations');
      console.log("API DATA:", response.data);

      // SỬA CHỖ NÀY
      setConversations(response.data?.conversations || []);
    } catch (error) {
      console.error("Load conversations error:", error);
      setConversations([]);
    }
  };

  return (
    <div>
      {conversations.length === 0 && (
        <p className="p-4 text-gray-500">Chưa có cuộc trò chuyện</p>
      )}

      {conversations.map((conv) => (
        <div key={conv._id}>
          {conv.username}
        </div>
      ))}
    </div>
  );
};

export default ConversationList;
