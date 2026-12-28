import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  loginUser,
  verifyOTP,
  resendOTP,
  resetAuth,
  clearAuth,
} from "../features/authSlice";
import { ShieldCheck } from "lucide-react";
import { AuthAlert, AuthLayout, OtpVerification } from "../components/auth";
import { Button, FormField, PasswordInput } from "../components/ui";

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

  // Leaves the OTP step without reloading the page: the existing `clearAuth`
  // reducer clears otpRequired / otpEmail / otpPurpose and any error message.
  const handleBackToLogin = () => {
    setOtp("");
    setFormData((current) => ({ ...current, password: "" }));
    dispatch(clearAuth());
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
          submitLabel="Verify & Sign In"
          backLabel="Back to login"
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Sign in to your account"
      description="Access your QueueLess dashboard and manage your activity."
      footer={
        <>
          <p>
            Forgot your password?{" "}
            <Link to="/forgot-password">Reset it</Link>
          </p>
          <p>
            Don&apos;t have an account?{" "}
            <Link to="/register">Create account</Link>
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
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <PasswordInput
            label="Password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            required
          />
        </fieldset>

        <Button type="submit" size="lg" fullWidth loading={isLoading}>
          {isLoading ? "Signing in..." : "Sign In"}
        </Button>

        <p className="ql-sr-only" role="status">
          {isLoading ? "Please wait." : ""}
        </p>
      </form>
    </AuthLayout>
  );
}
