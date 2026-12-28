import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { AuthAlert, AuthLayout } from "../components/auth";
import { Button, FormField, PasswordInput } from "../components/ui";
import authService from "../services/authService";

/**
 * ForgotPassword
 *
 * Two steps, same for student, staff and admin accounts:
 *  1. Enter email -> backend emails a 6-digit reset code (generic
 *     response, so it never reveals whether the account exists).
 *  2. Enter the code + a new password -> password is reset, then
 *     the user signs in again with the new password.
 */
export default function ForgotPassword() {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const navigate = useNavigate();

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setIsLoading(true);

    try {
      const data = await authService.forgotPassword({ email });
      setNotice(
        data.message ||
          "If an account with this email exists, a password reset code has been sent."
      );
      setStep("reset");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not request a reset code. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setIsLoading(true);

    try {
      await authService.resetPassword({ email, otp, newPassword });
      navigate("/login", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Password reset failed. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      icon={<KeyRound size={26} />}
      title="Forgot your password?"
      description={
        step === "email"
          ? "Enter your account email and we will send you a reset code."
          : "Enter the 6-digit code from your email and choose a new password."
      }
      footer={
        <>
          <p>
            Remembered it? <Link to="/login">Sign in</Link>
          </p>
          <Link to="/" className="ql-auth__back">
            Back to homepage
          </Link>
        </>
      }
    >
      {error && <AuthAlert>{error}</AuthAlert>}
      {notice && <AuthAlert variant="success">{notice}</AuthAlert>}

      {step === "email" ? (
        <form
          className="ql-auth__form"
          onSubmit={handleRequestCode}
          aria-busy={isLoading}
        >
          <fieldset className="ql-auth__fields" disabled={isLoading}>
            <FormField
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </fieldset>

          <Button type="submit" size="lg" fullWidth loading={isLoading}>
            {isLoading ? "Sending code..." : "Send Reset Code"}
          </Button>
        </form>
      ) : (
        <form
          className="ql-auth__form"
          onSubmit={handleResetPassword}
          aria-busy={isLoading}
        >
          <fieldset className="ql-auth__fields" disabled={isLoading}>
            <FormField
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <FormField
              label="Reset code"
              type="text"
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Enter 6-digit code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              required
            />

            <PasswordInput
              label="New password"
              name="newPassword"
              autoComplete="new-password"
              placeholder="Create a new password"
              hint="Use at least 8 characters."
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />

            <PasswordInput
              label="Confirm new password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat the new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </fieldset>

          <Button type="submit" size="lg" fullWidth loading={isLoading}>
            {isLoading ? "Resetting password..." : "Reset Password"}
          </Button>

          <Button
            type="button"
            size="lg"
            fullWidth
            variant="ghost"
            disabled={isLoading}
            onClick={() => {
              setStep("email");
              setOtp("");
              setError("");
              setNotice("");
            }}
          >
            Request a new code
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
