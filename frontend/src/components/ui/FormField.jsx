import { useId } from "react";
import { cx } from "../../utils/classNames";

/**
 * FormField
 *
 * Label + control + hint + error, wired together for accessibility:
 *  - the <label> is linked to the control through htmlFor / id
 *  - hint and error are linked through aria-describedby
 *  - aria-invalid is set when `error` is present; the error uses role="alert"
 *
 * Usage:
 *   <FormField label="Email" type="email" value={v} onChange={fn} required />
 *   <FormField label="Notes" as="textarea" rows={3} ... />
 *   <FormField label="Department" as="select" ...><option>..</option></FormField>
 *
 * Custom control (render prop): children as a function receives
 *   { id, required, "aria-invalid", "aria-describedby", className }
 *   <FormField label="X">{(controlProps) => <MyInput {...controlProps} />}</FormField>
 *
 * Any other prop (name, value, onChange, placeholder, autoComplete, ...) is
 * passed to the control. Controlled and uncontrolled usage both work.
 */
function FormField({
  label,
  hint,
  error,
  required = false,
  as = "input",
  id,
  className,
  controlClassName,
  children,
  ...controlProps
}) {
  const autoId = useId();
  const fieldId = id || `ql-field-${autoId}`;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const sharedProps = {
    id: fieldId,
    required: required || undefined,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: cx("ql-input", error && "is-invalid", controlClassName),
  };

  let control;
  if (typeof children === "function") {
    control = children(sharedProps);
  } else if (as === "select") {
    control = (
      <select {...sharedProps} {...controlProps}>
        {children}
      </select>
    );
  } else if (as === "textarea") {
    control = <textarea {...sharedProps} {...controlProps} />;
  } else {
    control = <input {...sharedProps} {...controlProps} />;
  }

  return (
    <div className={cx("ql-field", className)}>
      {label && (
        <label className="ql-field__label" htmlFor={fieldId}>
          {label}
          {required && (
            <span className="ql-field__required" aria-hidden="true">
              {" "}
              *
            </span>
          )}
        </label>
      )}
      {control}
      {hint && (
        <p className="ql-field__hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="ql-field__error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default FormField;
