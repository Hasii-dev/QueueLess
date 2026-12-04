import { useMemo, useState } from "react";
import { SearchX, Trash2, Users } from "lucide-react";

import { Button, Card, EmptyState, Pagination } from "../ui";
import { formatDate } from "../../utils/format";
import { formatStatusLabel } from "../../utils/status";
import { matchesSearch, paginate } from "../../utils/adminMetrics";
import {
  PersonCell,
  RefreshButton,
  SearchField,
  TableSkeleton,
} from "./AdminParts";

const ROLE_FILTERS = [
  { value: "all", label: "All roles" },
  { value: "student", label: "Students" },
  { value: "staff", label: "Staff" },
  { value: "admin", label: "Administrators" },
];

const ROLE_OPTIONS = ["student", "staff", "admin"];

/**
 * UserManagement
 *
 * Search + role filter + pagination over the users the dashboard already
 * loaded. Changing a role or deleting a user does not call the API itself: it
 * asks the dashboard (onRequestRoleChange / onRequestDelete), which confirms
 * with the user first and then runs the existing handlers.
 */
function UserManagement({
  users,
  currentUserId,
  loading,
  refreshing,
  actionLoading,
  onRefresh,
  onRequestRoleChange,
  onRequestDelete,
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [page, setPage] = useState(1);

  const filtered = useMemo(
    () =>
      users.filter(
        (user) =>
          (roleFilter === "all" || user.role === roleFilter) &&
          matchesSearch(search, [user.id, user.full_name, user.email, user.phone]),
      ),
    [users, search, roleFilter],
  );

  const { pageItems, totalPages, currentPage } = paginate(filtered, page);
  const isFiltering = search.trim() !== "" || roleFilter !== "all";

  const handleSearch = (next) => {
    setSearch(next);
    setPage(1);
  };

  const handleRoleFilter = (next) => {
    setRoleFilter(next);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setRoleFilter("all");
    setPage(1);
  };

  let content;

  if (loading) {
    content = <TableSkeleton label="Loading users" />;
  } else if (users.length === 0) {
    content = (
      <EmptyState
        icon={<Users size={26} />}
        title="No users found"
        description="Registered users will appear here."
      />
    );
  } else if (filtered.length === 0) {
    content = (
      <EmptyState
        icon={<SearchX size={26} />}
        title="No matching users"
        description="No users match your search or role filter."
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
          <table className="ad-table ad-table--stack ad-table--users">
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Phone</th>
                <th scope="col">Joined</th>
                <th scope="col">Role</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((adminUser) => {
                const isSelf = adminUser.id === currentUserId;

                return (
                  <tr key={adminUser.id}>
                    <td className="ad-cell--primary">
                      <PersonCell
                        name={adminUser.full_name}
                        email={adminUser.email}
                        isCurrentUser={isSelf}
                      />
                    </td>
                    <td data-label="Phone">{adminUser.phone || "—"}</td>
                    <td data-label="Joined">{formatDate(adminUser.created_at)}</td>
                    <td data-label="Role">
                      <select
                        className="ad-control ad-control--sm"
                        value={adminUser.role}
                        onChange={(event) =>
                          onRequestRoleChange(adminUser, event.target.value)
                        }
                        disabled={actionLoading || isSelf}
                        aria-label={`Role for ${adminUser.full_name}`}
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>
                            {formatStatusLabel(role)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td data-label="Actions">
                      {isSelf ? (
                        <span className="ad-muted">Current account</span>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="ad-danger-outline"
                          icon={<Trash2 size={14} />}
                          onClick={() => onRequestDelete(adminUser)}
                          disabled={actionLoading}
                          aria-label={`Delete ${adminUser.full_name}`}
                        >
                          Delete
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Pagination
          className="ad-pagination"
          label="Users pagination"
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
      id="ad-users"
      headingLevel={2}
      className="ad-section"
      aria-label="User management"
      aria-busy={loading || undefined}
      title={
        <>
          All Registered Users
          {!loading && users.length > 0 && (
            <span className="ad-count">{users.length}</span>
          )}
        </>
      }
      subtitle="View users, manage their roles, and remove accounts."
      actions={
        <RefreshButton
          onClick={onRefresh}
          loading={refreshing}
          label="Refresh users"
        />
      }
    >
      {(users.length > 0 || loading) && (
        <div className="ad-toolbar">
          <SearchField
            label="Search users"
            placeholder="Search by name, email, phone or ID…"
            value={search}
            onChange={handleSearch}
          />
          <select
            className="ad-control"
            value={roleFilter}
            onChange={(event) => handleRoleFilter(event.target.value)}
            aria-label="Filter by role"
            disabled={loading}
          >
            {ROLE_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {content}
      {isFiltering && !loading && filtered.length > 0 && (
        <p className="ad-muted ad-filter-note">
          Showing {filtered.length} of {users.length} users.
        </p>
      )}
    </Card>
  );
}

export default UserManagement;
