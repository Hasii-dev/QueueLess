import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cx } from "../../utils/classNames";
import FormField from "./FormField";

/**
 * PasswordInput
 *
 * A FormField for passwords with a show / hide toggle.
 *
 * Field props:  label, hint, error, required, id, className
 * Everything else (name, value, onChange, placeholder, disabled, ...) goes to
 * the <input>.
 *
 * The toggle is a real <button> (keyboard accessible) with aria-pressed and a
 * descriptive aria-label; customise the wording with showLabel / hideLabel.
 * Use autoComplete="new-password" on registration forms.
 */
function PasswordInput({
  label,
  hint,
  error,
  required,
  id,
  className,
  showLabel = "Show password",
  hideLabel = "Hide password",
  autoComplete = "current-password",
  ...inputProps
}) {
  const [visible, setVisible] = useState(false);

  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      required={required}
      id={id}
      className={className}
    >
      {(controlProps) => (
        <div className="ql-password">
          <input
            {...inputProps}
            {...controlProps}
            type={visible ? "text" : "password"}
            autoComplete={autoComplete}
            className={cx(controlProps.className, "ql-password__input")}
          />
          <button
            type="button"
            className="ql-password__toggle"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? hideLabel : showLabel}
            aria-pressed={visible}
            disabled={inputProps.disabled}
          >
            {visible ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </FormField>
  );
}

export default PasswordInput;
