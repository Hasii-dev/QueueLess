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
      authService.logout();

      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Session expired"
      );
    }
  }
);

const token = localStorage.getItem("token");

const authSlice = createSlice({
  name: "auth",

  initialState: {
    user: null,
    token: token || null,
    isLoading: Boolean(token),
    isError: false,
    isSuccess: false,
    message: "",

    otpRequired: false,
    otpEmail: "",
    otpPurpose: "",
  },

  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isLoading = false;
      state.isError = false;
      state.isSuccess = false;
      state.message = "";
      state.otpRequired = false;
      state.otpEmail = "";
      state.otpPurpose = "";

      authService.logout();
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
        state.token = action.payload.token;
        state.user = action.payload.user;

        state.otpRequired = false;
        state.otpEmail = "";
        state.otpPurpose = "";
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
      .addCase(resendOTP.fulfilled, (state) => {
        state.isLoading = false;
        state.message = "A new verification code has been sent.";
      })
      .addCase(resendOTP.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })

      // Profile
      .addCase(fetchProfile.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user || action.payload;
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.token = null;
        state.user = null;
        state.message = action.payload;
      });
  },
});

export const { logout, resetAuth } = authSlice.actions;
export default authSlice.reducer;
