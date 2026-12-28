import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import authService from "../services/authService";

// Login
export const loginUser = createAsyncThunk(
  "auth/login",
  async (userData, thunkAPI) => {
    try {
      return await authService.login(userData);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Login failed"
      );
    }
  }
);

// Register
export const registerUser = createAsyncThunk(
  "auth/register",
  async (userData, thunkAPI) => {
    try {
      return await authService.register(userData);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Registration failed"
      );
    }
  }
);

// Verify email OTP
export const verifyOTP = createAsyncThunk(
  "auth/verifyOTP",
  async (otpData, thunkAPI) => {
    try {
      return await authService.verifyOTP(otpData);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "OTP verification failed"
      );
    }
  }
);

// Resend email OTP
export const resendOTP = createAsyncThunk(
  "auth/resendOTP",
  async (otpData, thunkAPI) => {
    try {
      return await authService.resendOTP(otpData);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Could not resend OTP"
      );
    }
  }
);

// Get logged-in user profile
export const fetchProfile = createAsyncThunk(
  "auth/profile",
  async (_, thunkAPI) => {
    try {
      return await authService.getProfile();
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Session expired"
      );
    }
  }
);

// Logout: server clears the HttpOnly session cookie.
export const logoutUser = createAsyncThunk("auth/logout", async () => {
  await authService.logout();
  return true;
});


const authSlice = createSlice({
  name: "auth",

  initialState: {
    user: null,
    // True until the cookie session check (fetchProfile) finishes.
    sessionLoading: true,
    isLoading: false,
    isError: false,
    isSuccess: false,
    message: "",

    otpRequired: false,
    otpEmail: "",
    otpPurpose: "",
    // Demo-only: set when the backend could not email the OTP
    // (unverified Resend sender) and returned it for the tester.
    demoOtp: "",
  },

  reducers: {
    // Local-only reset (e.g. leaving the OTP step). Real logout
    // is the logoutUser thunk, which clears the server cookie.
    clearAuth: (state) => {
      state.user = null;
      state.isLoading = false;
      state.isError = false;
      state.isSuccess = false;
      state.message = "";
      state.otpRequired = false;
      state.otpEmail = "";
      state.otpPurpose = "";
      state.demoOtp = "";
    },

    resetAuth: (state) => {
      state.isError = false;
      state.isSuccess = false;
      state.message = "";
    },
  },

  extraReducers: (builder) => {
    builder

      // Login
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = "";
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.otpRequired = action.payload.requiresOTP;
        state.otpEmail = action.payload.email || "";
        state.otpPurpose = action.payload.purpose || "";
        state.demoOtp = action.payload.demoOtp || "";
        state.message = action.payload.demoOtp
          ? action.payload.message || ""
          : "";
        state.isSuccess = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })

      // Registration
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = "";
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.otpRequired = action.payload.requiresOTP;
        state.otpEmail = action.payload.email || "";
        state.otpPurpose = action.payload.purpose || "";
        state.demoOtp = action.payload.demoOtp || "";
        state.message = action.payload.demoOtp
          ? action.payload.message || ""
          : "";
        state.isSuccess = true;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })

      // OTP verification
      .addCase(verifyOTP.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = "";
      })
      .addCase(verifyOTP.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.sessionLoading = false;
        state.user = action.payload.user;

        state.otpRequired = false;
        state.otpEmail = "";
        state.otpPurpose = "";
        state.demoOtp = "";
      })
      .addCase(verifyOTP.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })

      // Resend OTP
      .addCase(resendOTP.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = "";
      })
      .addCase(resendOTP.fulfilled, (state, action) => {
        state.isLoading = false;
        state.demoOtp = action.payload.demoOtp || "";
        state.message =
          action.payload.message ||
          "A new verification code has been sent.";
      })
      .addCase(resendOTP.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })

      // Profile
      .addCase(fetchProfile.pending, (state) => {
        state.sessionLoading = true;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.sessionLoading = false;
        state.user = action.payload.user || action.payload;
      })
      .addCase(fetchProfile.rejected, (state) => {
        state.sessionLoading = false;
        state.user = null;
      })
      // Logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.isLoading = false;
        state.isError = false;
        state.isSuccess = false;
        state.message = "";
        state.otpRequired = false;
        state.otpEmail = "";
        state.otpPurpose = "";
        state.demoOtp = "";
      });
  },
});

export const { clearAuth, resetAuth } = authSlice.actions;
export default authSlice.reducer;
