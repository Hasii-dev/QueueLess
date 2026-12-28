
import api from "./api";

const login = async (userData) => {
  const response = await api.post("/auth/login", userData);
  return response.data;
};

const register = async (userData) => {
  const response = await api.post("/auth/register", userData);
  return response.data;
};

const verifyOTP = async (otpData) => {
  const response = await api.post("/auth/verify-otp", otpData);

  // Save JWT only after successful OTP verification
  if (response.data.token) {
    localStorage.setItem("token", response.data.token);
  }

  return response.data;
};

const resendOTP = async (otpData) => {
  const response = await api.post("/auth/resend-otp", otpData);
  return response.data;
};

const forgotPassword = async (userData) => {
  const response = await api.post("/auth/forgot-password", userData);
  return response.data;
};

const resetPassword = async (resetData) => {
  const response = await api.post("/auth/reset-password", resetData);
  return response.data;
};

const getProfile = async () => {
  const response = await api.get("/profile");
  return response.data;
};

const logout = () => {
  localStorage.removeItem("token");
};

const authService = {
  login,
  register,
  verifyOTP,
  resendOTP,
  forgotPassword,
  resetPassword,
  getProfile,
  logout,
};

export default authService;
