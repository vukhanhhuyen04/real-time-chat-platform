import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const token =
        localStorage.getItem("token") || sessionStorage.getItem("token");
      // Chỉ redirect nếu đang có token (session hết hạn)
      // Không redirect nếu đang login/register (chưa có token)
      if (token) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        window.location.href = "/";
      }
    }
    return Promise.reject(error);
  }
);

export const messageAPI = {
  getChatHistory: async (userId) => {
    const response = await api.get(`/messages/${userId}`, {
      params: { _ts: Date.now() },
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
    return response.data;
  },

  getConversations: async () => {
    const response = await api.get("/messages/conversations", {
      params: { _ts: Date.now() },
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
    return response.data;
  },

  sendMessage: async (receiverId, content) => {
    const response = await api.post("/messages", {
      receiverId,
      content,
    });
    return response.data;
  },

  markAsRead: async (messageIds) => {
    const response = await api.put("/messages/read", {
      messageIds,
    });
    return response.data;
  },

  sendFileMessage: async (receiverId, file) => {
    const formData = new FormData();
    formData.append("receiverId", receiverId);
    formData.append("file", file);

    const response = await api.post("/messages/file", formData, {
      headers: {
        "Content-Type": undefined,
      },
    });

    return response.data;
  },
};

export const authAPI = {
  login: async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });
    return response.data;
  },

  // Bước 1 đăng ký: kiểm tra email + gửi OTP
  registerSendOtp: async (email) => {
    const response = await api.post("/auth/register/send-otp", { email });
    return response.data;
  },

  // Bước 2 đăng ký: xác minh OTP + tạo tài khoản
  registerVerifyOtp: async (name, email, password, otp) => {
    const response = await api.post("/auth/register/verify-otp", {
      name,
      email,
      password,
      otp,
    });
    return response.data;
  },

  //Bước 1 quên mật khẩu: kiểm tra email và otp
  forgotPasswordSendOtp: async (email) => {
    const response = await api.post("/auth/forgot-password/send-otp", { email });
    return response.data;
  },
  
  verifyForgotOtp: async (email, otp) => {
    const response = await api.post("/auth/forgot-password/verify-otp", {
      email,
      otp,
    });
    return response.data;
  },

  resetPasswordAfterVerifiedOtp: async (email, newPassword, confirmPassword) => {
    const response = await api.post("/auth/forgot-password/reset-after-verified", {
      email,
      newPassword,
      confirmPassword,
    });
    return response.data;
  },
  //Bước 2 quên mật khẩu: đặt lại mật khẩu
  resetPassword: async (email, otp, newPassword, confirmPassword) => {
    const response = await api.post("/auth/forgot-password/reset", {
      email,
      otp,
      newPassword,
      confirmPassword,
    });
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await api.get("/auth/me");
    return response.data;
  },
};

export default api;