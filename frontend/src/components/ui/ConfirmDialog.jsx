import { useEffect, useId, useRef } from "react";
import { cx } from "../../utils/classNames";
import Button from "./Button";

/**
 * ConfirmDialog
 *
 * Accessible confirmation modal built on the native <dialog> element, so the
 * browser provides the focus trap, inert background and Escape handling.
 * It is a controlled component and can replace window.confirm() later.
 *
 *   <ConfirmDialog
 *     open={pendingDelete !== null}
 *     title="Delete user?"
 *     description="This cannot be undone."
 *     confirmLabel="Delete"
 *     tone="danger"
 *     loading={deleting}
 *     onConfirm={handleDelete}
 *     onCancel={() => setPendingDelete(null)}
 *   />
 *
 * - Escape and a click on the backdrop call onCancel (ignored while loading).
 * - Focus starts on the Cancel button (the safe choice) and returns to the
 *   previously focused element when the dialog closes (native behaviour).
 * - `children` can add extra content under the description.
 */
function ConfirmDialog({
  open = false,
  title = "Are you sure?",
  description,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  loading = false,
  onConfirm,
  onCancel,
  className,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      const preferred = dialog.querySelector("[data-autofocus]");
      if (preferred) preferred.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const requestCancel = () => {
    if (!loading && onCancel) onCancel();
  };

  const handleCancelEvent = (event) => {
    // Keep the dialog open until the parent flips `open` itself.
    event.preventDefault();
    requestCancel();
  };

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) requestCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      className={cx("ql-dialog", className)}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={handleCancelEvent}
      onClick={handleBackdropClick}
    >
      {open && (
        <div className="ql-dialog__panel">
          <h2 className="ql-dialog__title" id={titleId}>
            {title}
          </h2>
          {description && (
            <p className="ql-dialog__description" id={descriptionId}>
              {description}
            </p>
          )}
          {children}
          <div className="ql-dialog__actions">
            <Button
              variant="outline"
              onClick={requestCancel}
              disabled={loading}
              data-autofocus
            >
              {cancelLabel}
            </Button>
            <Button
              variant={tone === "danger" ? "danger" : "primary"}
              onClick={onConfirm}
              loading={loading}
            >
              {confirmLabel}
            </Button>
          </div>
        </div>
      )}
    </dialog>
  );
}

export default ConfirmDialog;
