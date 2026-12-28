import api, { setCsrfToken, clearCsrfToken } from "./api";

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

  // Session is in the HttpOnly cookie; only the CSRF token is
  // kept, in memory, for state-changing requests.
  if (response.data.csrfToken) {
    setCsrfToken(response.data.csrfToken);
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
  if (response.data.csrfToken) {
    setCsrfToken(response.data.csrfToken);
  }
  return response.data;
};

// Server clears the session cookie; local state is dropped even
// if the request fails (e.g. session already expired).
const logout = async () => {
  try {
    await api.post("/auth/logout");
  } catch {
    // Already logged out / session expired — nothing to clear.
  } finally {
    clearCsrfToken();
  }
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
