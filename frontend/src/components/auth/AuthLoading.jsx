import "./auth.css";

/**
 * AuthLoading
 *
 * Full-screen loading state (for example while a saved session is verified).
 * Announced to screen readers through role="status".
 */
function AuthLoading({ message = "Loading..." }) {
  return (
    <div className="ql-auth-loading" role="status" aria-live="polite">
      <span className="ql-auth-loading__spinner" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export default AuthLoading;
