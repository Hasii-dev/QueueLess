import { useId, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "../ui";
import useCountdown from "../../hooks/useCountdown";
import AuthAlert from "./AuthAlert";
import OtpInput from "./OtpInput";
import "./auth.css";

const RESEND_SECONDS = 60; // matches the backend's 60-second OTP cooldown

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

/**
 * OtpVerification
 *
 * The shared "enter your 6-digit code" step used by Login and Register.
 * It is purely presentational: the page keeps the `otp` string and owns every
 * dispatch (verify / resend / go back), so the authentication logic is
 * unchanged.
 *
 * otp, onOtpChange: the digit string and its setter
 * isLoading, isError, message: values from the auth slice
 * onSubmit:   form submit handler (verifies the code)
 * onResend:   async; must resolve true when a new code was sent. The resend
 *             countdown restarts only then.
 * onBack:     leaves the OTP step
 * submitLabel / loadingLabel: wording of the verify button
 * backLabel:  wording of the back button
 *
 * The countdown starts when this component mounts, which is exactly when the
 * first code has just been sent.
 */
function OtpVerification({
  email,
  otp,
  onOtpChange,
  isLoading,
  isError,
  message,
  onSubmit,
  onResend,
  onBack,
  demoOtp = "",
  submitLabel = "Verify code",
  loadingLabel = "Verifying...",
  backLabel = "Back to login",
}) {
  const errorId = useId();
  const { remaining, isActive, restart } = useCountdown(RESEND_SECONDS);
  const [resent, setResent] = useState(false);

  const showError = isError && Boolean(message);

  const handleChange = (value) => {
    setResent(false);
    onOtpChange(value);
  };

  const handleResend = async () => {
    setResent(false);
    const sent = await onResend();
    if (sent) {
      setResent(true);
      restart();
    }
  };

  return (
    <>
      {showError && (
        <AuthAlert id={errorId}>{message}</AuthAlert>
      )}
      {demoOtp && (
        <AuthAlert variant="success">
          Demo mode: email delivery is limited, so your verification
          code is <strong>{demoOtp}</strong>. It is filled in below —
          just tap verify.
        </AuthAlert>
      )}
      {!showError && resent && !demoOtp && (
        <AuthAlert variant="success">
          A new code is on its way to {email}.
        </AuthAlert>
      )}

      <form className="ql-auth__form" onSubmit={onSubmit} aria-busy={isLoading}>
        <OtpInput
          value={otp}
          onChange={handleChange}
          invalid={showError}
          describedBy={showError ? errorId : undefined}
          autoFocus
        />

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isLoading}
          disabled={otp.length !== 6}
        >
          {isLoading ? loadingLabel : submitLabel}
        </Button>

        <p className="ql-sr-only" role="status">
          {isLoading ? "Please wait." : ""}
        </p>
      </form>

      <div className="ql-otp-resend">
        <span>Didn&apos;t receive the code?</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleResend}
          disabled={isLoading || isActive}
        >
          {isActive ? `Resend in ${formatTime(remaining)}` : "Resend code"}
        </Button>
      </div>

      <div className="ql-auth__footer">
        <Button
          variant="ghost"
          size="sm"
          icon={<ArrowLeft size={16} />}
          onClick={onBack}
        >
          {backLabel}
        </Button>
      </div>
    </>
  );
}

export default OtpVerification;
