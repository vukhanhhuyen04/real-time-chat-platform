import api from "./api.services";

const groupService = {
  createGroup: (data) => api.post("/groups", data),
  getMyGroups: () => api.get("/groups"),
  getGroupDetail: (groupId) => api.get(`/groups/${groupId}`), 
  getGroupMessages: (groupId) => api.get(`/groups/${groupId}/messages`),
  sendGroupMessage: (groupId, data) => api.post(`/groups/${groupId}/messages`, data),
  sendGroupFileMessage: (groupId, file) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post(`/groups/${groupId}/messages/file`, formData, {
      headers: {
        "Content-Type": undefined,
      },
    });
  },
  addMembers: (groupId, data) => api.put(`/groups/${groupId}/add-members`, data),
  removeMember: (groupId, data) => api.put(`/groups/${groupId}/remove-member`, data),
  leaveGroup: (groupId) => api.put(`/groups/${groupId}/leave`),
  dissolveGroup: (groupId) => api.delete(`/groups/${groupId}`),
};

export default groupService;