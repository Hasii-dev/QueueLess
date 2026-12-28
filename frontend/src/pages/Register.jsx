import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  registerUser,
  verifyOTP,
  resendOTP,
  resetAuth,
  clearAuth,
} from "../features/authSlice";
import { ShieldCheck } from "lucide-react";
import { AuthAlert, AuthLayout, OtpVerification } from "../components/auth";
import { Button, FormField, PasswordInput } from "../components/ui";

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
    demoOtp,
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

  // Demo fallback: backend returned the code because email
  // delivery is limited — pre-fill it for the tester.
  useEffect(() => {
    if (demoOtp) setOtp(demoOtp);
  }, [demoOtp]);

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

  // Resolves true when a new code was sent (the countdown restarts only then).
  const handleResendOTP = async () => {
    setOtp("");

    const result = await dispatch(
      resendOTP({
        email: otpEmail,
        password: formData.password,
        purpose: otpPurpose,
      })
    );

    return resendOTP.fulfilled.match(result);
  };

  // Clear the pending OTP state with the existing `clearAuth` reducer first.
  // Otherwise the login page would open on the OTP step for this email.
  const handleBackToLogin = () => {
    dispatch(clearAuth());
    navigate("/login");
  };

  if (otpRequired) {
    return (
      <AuthLayout
        icon={<ShieldCheck size={26} />}
        title="Verify your email"
        description={
          <>
            {demoOtp ? "Enter the demo code shown below for " : "Enter the 6-digit code we sent to "}<strong>{otpEmail}</strong>.
          </>
        }
      >
        <OtpVerification
          email={otpEmail}
          otp={otp}
          onOtpChange={setOtp}
          isLoading={isLoading}
          isError={isError}
          message={message}
          demoOtp={demoOtp}
          onSubmit={handleOTPSubmit}
          onResend={handleResendOTP}
          onBack={handleBackToLogin}
          submitLabel="Verify & Create Account"
          backLabel="Back to login"
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Register as a student to start booking appointments."
      footer={
        <>
          <p>
            Already registered? <Link to="/login">Sign in</Link>
          </p>
          <Link to="/" className="ql-auth__back">
            Back to homepage
          </Link>
        </>
      }
    >
      {isError && message && <AuthAlert>{message}</AuthAlert>}

      <form className="ql-auth__form" onSubmit={handleSubmit} aria-busy={isLoading}>
        <fieldset className="ql-auth__fields" disabled={isLoading}>
          <FormField
            label="Full name"
            type="text"
            name="full_name"
            autoComplete="name"
            placeholder="Enter your full name"
            value={formData.full_name}
            onChange={handleChange}
            required
          />

          <FormField
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <FormField
            label="Phone number (optional)"
            type="tel"
            name="phone"
            autoComplete="tel"
            placeholder="Enter your phone number"
            value={formData.phone}
            onChange={handleChange}
          />

          <PasswordInput
            label="Password"
            name="password"
            autoComplete="new-password"
            placeholder="Create a password"
            hint="Use at least 8 characters."
            minLength={8}
            value={formData.password}
            onChange={handleChange}
            required
          />
        </fieldset>

        <Button type="submit" size="lg" fullWidth loading={isLoading}>
          {isLoading ? "Creating account..." : "Create Account"}
        </Button>

        <p className="ql-sr-only" role="status">
          {isLoading ? "Please wait." : ""}
        </p>
      </form>
    </AuthLayout>
  );
}

export default Register;
