import { useMemo, useState } from "react";
import { SearchX, UserX, Users } from "lucide-react";

import { Button, Card, EmptyState, Pagination, StatusBadge } from "../ui";
import { countBy, matchesSearch, paginate } from "../../utils/adminMetrics";
import {
  PersonCell,
  RefreshButton,
  SearchField,
  TableSkeleton,
} from "./AdminParts";

const ASSIGNMENT_FILTERS = [
  { value: "all", label: "All staff" },
  { value: "assigned", label: "Assigned" },
  { value: "unassigned", label: "Unassigned" },
];

/**
 * StaffManagement
 *
 * Staff list with each member's current department and the same assign /
 * remove controls as before. A department change is saved as soon as it is
 * picked (unchanged behaviour); the row shows "Saving…" while it runs and the
 * dashboard reports the result with a toast.
 *
 * `savingStaffId` is the id of the member being saved, or null.
 */
function StaffManagement({
  staff,
  departments,
  loading,
  refreshing,
  savingStaffId,
  onRefresh,
  onAssignDepartment,
}) {
  const [search, setSearch] = useState("");
  const [assignment, setAssignment] = useState("all");
  const [page, setPage] = useState(1);

  const isBusy = savingStaffId !== null;

  const counts = useMemo(() => {
    const byState = countBy(staff, (member) =>
      member.department_id ? "assigned" : "unassigned",
    );

    return {
      all: staff.length,
      assigned: byState.assigned || 0,
      unassigned: byState.unassigned || 0,
    };
  }, [staff]);

  const filtered = useMemo(
    () =>
      staff.filter((member) => {
        const isAssigned = Boolean(member.department_id);
        const matchesAssignment =
          assignment === "all" ||
          (assignment === "assigned" ? isAssigned : !isAssigned);

        return (
          matchesAssignment &&
          matchesSearch(search, [
            member.full_name,
            member.email,
            member.phone,
            member.department_name,
          ])
        );
      }),
    [staff, search, assignment],
  );

  const { pageItems, totalPages, currentPage } = paginate(filtered, page);

  const handleSearch = (next) => {
    setSearch(next);
    setPage(1);
  };

  const handleAssignment = (next) => {
    setAssignment(next);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setAssignment("all");
    setPage(1);
  };

  let content;

  if (loading) {
    content = <TableSkeleton label="Loading staff members" />;
  } else if (staff.length === 0) {
    content = (
      <EmptyState
        icon={<Users size={26} />}
        title="No staff members found"
        description="Registered staff accounts will appear here."
      />
    );
  } else if (filtered.length === 0) {
    content = (
      <EmptyState
        icon={<SearchX size={26} />}
        title="No matching staff"
        description="No staff members match your search or filter."
        action={
          <Button variant="outline" onClick={clearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  } else {
    content = (
      <>
        <div className="ad-table-wrap">
          <table className="ad-table ad-table--stack ad-table--staff">
            <thead>
              <tr>
                <th scope="col">Staff member</th>
                <th scope="col">Phone</th>
                <th scope="col">Current department</th>
                <th scope="col">Assign department</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((member) => {
                const isSaving = savingStaffId === member.id;

                return (
                  <tr key={member.id}>
                    <td className="ad-cell--primary">
                      <PersonCell name={member.full_name} email={member.email} />
                    </td>
                    <td data-label="Phone">{member.phone || "—"}</td>
                    <td data-label="Department">
                      {member.department_id ? (
                        <StatusBadge
                          tone="success"
                          label={member.department_name || "Assigned"}
                          showDot={false}
                        />
                      ) : (
                        <StatusBadge tone="neutral" label="Unassigned" showDot={false} />
                      )}
                    </td>
                    <td data-label="Assign">
                      <div className="ad-inline-controls">
                        <select
                          className="ad-control ad-control--sm"
                          value={member.department_id ?? ""}
                          onChange={(event) =>
                            onAssignDepartment(member.id, event.target.value)
                          }
                          disabled={isBusy}
                          aria-label={`Department for ${member.full_name}`}
                        >
                          <option value="">Unassigned</option>
                          {departments.map((department) => (
                            <option key={department.id} value={department.id}>
                              {department.name}
                            </option>
                          ))}
                        </select>

                        <Button
                          variant="outline"
                          size="sm"
                          className="ad-danger-outline"
                          icon={<UserX size={14} />}
                          onClick={() => onAssignDepartment(member.id, null)}
                          disabled={!member.department_id || isBusy}
                          loading={isSaving}
                          title="Remove department assignment"
                          aria-label={`Remove department assignment for ${member.full_name}`}
                        >
                          {isSaving ? "Saving…" : "Remove"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Pagination
          className="ad-pagination"
          label="Staff pagination"
          page={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          onPageChange={setPage}
          hideOnSinglePage={false}
        />
      </>
    );
  }

  return (
    <Card
      id="ad-staff"
      headingLevel={2}
      className="ad-section"
      aria-label="Staff management"
      aria-busy={loading || undefined}
      title={
        <>
          Manage Staff Departments
          {!loading && staff.length > 0 && <span className="ad-count">{staff.length}</span>}
        </>
      }
      subtitle="Assign each staff member to a department or remove their current assignment."
      actions={
        <RefreshButton onClick={onRefresh} loading={refreshing} label="Refresh staff list" />
      }
    >
      {(staff.length > 0 || loading) && (
        <>
          <div className="ad-chips" role="group" aria-label="Filter by assignment">
            {ASSIGNMENT_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="ad-chip"
                aria-pressed={assignment === option.value}
                onClick={() => handleAssignment(option.value)}
                disabled={loading}
              >
                {option.label}
                <span className="ad-chip__count">{loading ? "–" : counts[option.value]}</span>
              </button>
            ))}
          </div>

          <div className="ad-toolbar">
            <SearchField
              label="Search staff"
              placeholder="Search by name, email, phone or department…"
              value={search}
              onChange={handleSearch}
            />
          </div>
        </>
      )}

      {content}
    </Card>
  );
}

export default StaffManagement;
