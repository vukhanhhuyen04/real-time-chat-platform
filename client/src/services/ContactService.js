import api from "./api.services.js";

export const searchUsers = async (keyword) => {
  return api.get(`/contacts/search?keyword=${encodeURIComponent(keyword)}`);
};

export const sendFriendRequest = async (receiverId) => {
  return api.post(`/contacts/request/${receiverId}`);
};

export const getReceivedRequests = async () => {
  return api.get("/contacts/requests");
};

export const acceptFriendRequest = async (requestId) => {
  return api.put(`/contacts/accept/${requestId}`);
};

export const getFriends = async () => {
  return api.get("/contacts/friends");
};

export const rejectFriendRequest = (requestId) => {
  return api.delete(`/contacts/request/${requestId}`);
};

export const getSentRequests = async () => {
  return api.get("/contacts/sent-requests");
};