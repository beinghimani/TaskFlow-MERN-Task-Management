import { ClipboardList, Filter } from 'lucide-react';

const STATUSES = ['All', 'Pending', 'In Progress', 'Completed'];
const PRIORITIES = ['All', 'High', 'Medium', 'Low'];

function Sidebar({
  statusFilter,
  onStatusFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  statusCounts,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <h2 className="sidebar-heading">
          <ClipboardList size={16} aria-hidden="true" />
          Status
        </h2>
        <ul className="sidebar-list">
          {STATUSES.map((status) => (
            <li key={status}>
              <button
                type="button"
                className={`sidebar-item${statusFilter === status ? ' active' : ''}`}
                onClick={() => onStatusFilterChange(status)}
              >
                <span>{status === 'All' ? 'All Tasks' : status}</span>
                <span className="sidebar-count">{statusCounts[status] ?? 0}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="sidebar-section">
        <h2 className="sidebar-heading">
          <Filter size={16} aria-hidden="true" />
          Priority
        </h2>
        <div className="priority-filters">
          {PRIORITIES.map((priority) => (
            <button
              key={priority}
              type="button"
              className={`chip${priorityFilter === priority ? ' active' : ''}`}
              onClick={() => onPriorityFilterChange(priority)}
            >
              {priority}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
