import { Skeleton } from "../ui";

/**
 * AppointmentListSkeleton
 *
 * Loading placeholder shaped like the appointment cards. The skeleton shapes
 * are decorative; the loading state is announced once through the status text.
 */
function AppointmentListSkeleton({ count = 3 }) {
  return (
    <div className="sd-appointment-list" role="status" aria-live="polite">
      <span className="ql-sr-only">Loading your appointments...</span>

      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="sd-appointment sd-appointment--skeleton"
          aria-hidden="true"
        >
          <div className="sd-appointment__top">
            <Skeleton variant="rect" width={44} height={44} />
            <div className="sd-appointment__info">
              <Skeleton variant="text" width="45%" height={18} />
              <Skeleton variant="text" lines={2} />
            </div>
            <Skeleton variant="rect" width={84} height={26} />
          </div>
          <Skeleton variant="rect" width="100%" height={56} />
        </div>
      ))}
    </div>
  );
}

export default AppointmentListSkeleton;
