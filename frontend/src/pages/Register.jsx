
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  registerUser,
  verifyOTP,
  resendOTP,
  resetAuth,
} from "../features/authSlice";
import {
  Activity,
  User,
  Mail,
  LockKeyhole,
  Phone,
  ShieldCheck,
} from "lucide-react";

function Register() {
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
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
    dispatch(registerUser(formData));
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
              <span className="section-tag">JOIN QUEUELESS</span>
              <h1>Create your account</h1>
              <p>
                Register as a student to start booking appointments.
              </p>
            </div>

            {isError && (
              <div className="auth-error">{message}</div>
            )}

            <form onSubmit={handleSubmit}>
              <label>Full name</label>
              <div className="auth-input">
                <User size={18} />
                <input
                  type="text"
                  name="full_name"
                  placeholder="Enter your full name"
                  value={formData.full_name}
                  onChange={handleChange}
                  required
                />
              </div>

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

              <label>Phone number</label>
              <div className="auth-input">
                <Phone size={18} />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Enter your phone number"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <label>Password</label>
              <div className="auth-input">
                <LockKeyhole size={18} />
                <input
                  type="password"
                  name="password"
                  placeholder="Minimum 8 characters"
                  minLength={8}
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
                {isLoading ? "Creating account..." : "Create Account"}
              </button>
            </form>

            <p className="auth-switch">
              Already registered? <Link to="/login">Sign in</Link>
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
                    setOtp(
                      e.target.value.replace(/\D/g, "").slice(0, 6)
                    )
                  }
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={isLoading || otp.length !== 6}
              >
                {isLoading ? "Verifying..." : "Verify & Create Account"}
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

            <Link to="/login" className="auth-back">
              Back to login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default Register;
