import { useEffect, useId, useRef } from "react";
import { cx } from "../../utils/classNames";
import "./auth.css";

const NON_DIGITS = /\D/g;

/**
 * OtpInput
 *
 * A row of single-digit boxes that edits ONE string value (digits only), so
 * the parent keeps the same `otp` string it always had.
 *
 *   <OtpInput value={otp} onChange={setOtp} />
 *
 * value:     current digits, e.g. "123" (0 to `length` characters)
 * onChange:  receives the new digit string
 * length:    number of boxes (default 6)
 * label:     visible group label; each box also gets "digit N of 6"
 * invalid:   marks every box aria-invalid and styles it as an error
 * describedBy: id(s) of an error / hint element for aria-describedby
 * autoFocus: focus the first box on mount
 *
 * Behaviour
 *  - Typing a digit fills the box and moves to the next one.
 *  - Paste (or SMS autofill) of a code fills all boxes; non-digits are ignored.
 *  - Backspace clears and moves back; Delete clears; arrow keys move.
 *  - Boxes fill left to right, so clicking a later empty box focuses the next
 *    free one.
 */
function OtpInput({
  value = "",
  onChange,
  length = 6,
  label = "Verification code",
  invalid = false,
  describedBy,
  disabled = false,
  autoFocus = false,
  className,
}) {
  const legendId = useId();
  const inputsRef = useRef([]);
  const previousLength = useRef(value.length);
  // Latest value, updated the moment a change is emitted. Moving focus fires
  // onFocus synchronously, before React re-renders, so onFocus must not read
  // the (still stale) `value` prop.
  const latestValue = useRef(value);

  const focusBox = (index) => {
    const box = inputsRef.current[Math.max(0, Math.min(length - 1, index))];
    if (box) box.focus();
  };

  // When the code is cleared from outside (e.g. after "Resend"), start again
  // from the first box.
  useEffect(() => {
    latestValue.current = value;

    if (previousLength.current > 0 && value.length === 0) {
      const first = inputsRef.current[0];
      if (first) first.focus();
    }
    previousLength.current = value.length;
  }, [value]);

  const emit = (next) => {
    latestValue.current = next;
    onChange(next);
  };

  const removeAt = (index) => {
    emit(value.slice(0, index) + value.slice(index + 1));
  };

  const insertDigits = (index, rawDigits) => {
    const digits = rawDigits.replace(NON_DIGITS, "");
    if (!digits) return;

    // A whole code (paste / autofill) always starts from the first box.
    const start = digits.length >= length ? 0 : index;
    const incoming = digits.slice(0, length);
    const next = (
      value.slice(0, start) +
      incoming +
      value.slice(start + incoming.length)
    ).slice(0, length);

    emit(next);
    focusBox(Math.min(next.length, start + incoming.length, length - 1));
  };

  const handleChange = (index, event) => {
    const raw = event.target.value;
    const existing = value[index] || "";

    if (!raw) {
      if (existing) removeAt(index);
      return;
    }

    let digits = raw.replace(NON_DIGITS, "");
    if (!digits) return; // a letter or symbol was typed: ignore it

    if (existing && raw.length === 2) {
      // Typed over a filled box: keep only the new character.
      if (digits.length === 1) return; // the extra character was a non-digit
      digits = digits.replace(existing, "");
    }

    insertDigits(index, digits);
  };

  const handleKeyDown = (index, event) => {
    switch (event.key) {
      case "Backspace":
        event.preventDefault();
        if (value[index]) {
          removeAt(index);
        } else if (index > 0) {
          removeAt(index - 1);
          focusBox(index - 1);
        }
        break;
      case "Delete":
        event.preventDefault();
        if (value[index]) removeAt(index);
        break;
      case "ArrowLeft":
        event.preventDefault();
        focusBox(index - 1);
        break;
      case "ArrowRight":
        event.preventDefault();
        focusBox(Math.min(index + 1, value.length));
        break;
      default:
    }
  };

  const handlePaste = (index, event) => {
    event.preventDefault();
    insertDigits(index, event.clipboardData.getData("text"));
  };

  const handleFocus = (index, event) => {
    const filled = latestValue.current.length;
    if (index > filled) {
      focusBox(filled);
      return;
    }
    event.target.select();
  };

  return (
    <fieldset className={cx("ql-otp", className)} disabled={disabled}>
      <legend id={legendId} className="ql-otp__legend">
        {label}
      </legend>

      <div className="ql-otp__boxes">
        {Array.from({ length }, (_, index) => (
          <input
            key={index}
            ref={(element) => {
              inputsRef.current[index] = element;
            }}
            className={cx(
              "ql-otp__box",
              value[index] && "is-filled",
              invalid && "is-invalid",
            )}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            autoFocus={autoFocus && index === 0}
            aria-label={`${label}, digit ${index + 1} of ${length}`}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            value={value[index] || ""}
            onChange={(event) => handleChange(index, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={(event) => handlePaste(index, event)}
            onFocus={(event) => handleFocus(index, event)}
          />
        ))}
      </div>
    </fieldset>
  );
}

export default OtpInput;
