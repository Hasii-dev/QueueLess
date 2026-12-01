import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  loginUser,
  verifyOTP,
  resendOTP,
  resetAuth,
} from "../features/authSlice";
import {
  Activity,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";

export default function Login() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [otp, setOtp] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    user,
    isLoading,
    isError,
    message,
    otpRequired,
    otpEmail,
    otpPurpose,
  } = useSelector((state) => state.auth);

  useEffect(() => {
    if (user) {
      if (user.role === "student") navigate("/student/dashboard");
      else if (user.role === "staff") navigate("/staff/dashboard");
      else if (user.role === "admin") navigate("/admin/dashboard");
    }

    return () => {
      dispatch(resetAuth());
    };
  }, [user, navigate, dispatch]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(loginUser(formData));
  };

  const handleOTPSubmit = (e) => {
    e.preventDefault();

    dispatch(
      verifyOTP({
        email: otpEmail,
        otp,
        purpose: otpPurpose,
      })
    );
  };

  const handleResendOTP = () => {
  setOtp("");

  dispatch(
    resendOTP({
      email: otpEmail,
      password: formData.password,
      purpose: otpPurpose,
    })
  );
};

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-brand">
          <span className="brand-icon">
            <Activity size={23} />
          </span>
          <span>
            Queue<span className="brand-accent">Less</span>
          </span>
        </Link>

        {!otpRequired ? (
          <>
            <div className="auth-heading">
              <span className="section-tag">WELCOME BACK</span>
              <h1>Sign in to your account</h1>
              <p>
                Access your QueueLess dashboard and manage your activity.
              </p>
            </div>

            {isError && (
              <div className="auth-error">{message}</div>
            )}

            <form onSubmit={handleSubmit}>
              <label>Email address</label>
              <div className="auth-input">
                <Mail size={18} />
                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <label>Password</label>
              <div className="auth-input">
                <LockKeyhole size={18} />
                <input
                  type="password"
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={isLoading}
              >
                {isLoading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <p className="auth-switch">
              Don't have an account?{" "}
              <Link to="/register">Create account</Link>
            </p>

            <Link to="/" className="auth-back">
              Back to homepage
            </Link>
          </>
        ) : (
          <>
            <div className="auth-heading">
              <span className="section-tag">EMAIL VERIFICATION</span>
              <h1>Verify your email</h1>
              <p>
                We have sent a 6-digit verification code to:
              </p>
              <strong>{otpEmail}</strong>
            </div>

            <div style={{ textAlign: "center", margin: "25px 0" }}>
              <ShieldCheck size={42} color="#2563eb" />
            </div>

            {isError && (
              <div className="auth-error">{message}</div>
            )}

            <form onSubmit={handleOTPSubmit}>
              <label>Verification code</label>

              <div className="auth-input">
                <LockKeyhole size={18} />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={isLoading || otp.length !== 6}
              >
                {isLoading ? "Verifying..." : "Verify & Sign In"}
              </button>
            </form>

            <p className="auth-switch">
              Didn't receive the code?{" "}
              <button
                type="button"
                onClick={handleResendOTP}
                disabled={isLoading}
                style={{
                  border: "none",
                  background: "none",
                  color: "#2563eb",
                  cursor: "pointer",
                  fontWeight: "600",
                }}
              >
                Resend OTP
              </button>
            </p>

            <Link
              to="/login"
              className="auth-back"
              onClick={() => window.location.reload()}
            >
              Back to login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}