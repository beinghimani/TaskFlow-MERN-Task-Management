import { Calendar, Clock, Pencil, Trash2 } from 'lucide-react';

const STATUSES = ['Pending', 'In Progress', 'Completed'];

function formatDueDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function TaskCard({ task, onEdit, onDelete, onStatusChange, busy }) {
  const dueLabel = formatDueDate(task.dueDate);
  const isOverdue =
    task.dueDate && task.status !== 'Completed' && new Date(task.dueDate) < new Date();

  return (
    <article className={`task-card${task.status === 'Completed' ? ' completed' : ''}`}>
      <div className="task-card-header">
        <h3 className="task-title">{task.title}</h3>
        <span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority}</span>
      </div>

      {task.description && <p className="task-description">{task.description}</p>}

      <div className="task-meta">
        <span className={`status-dot status-${task.status.replace(/\s+/g, '-').toLowerCase()}`}>
          <Clock size={14} aria-hidden="true" />
          {task.status}
        </span>
        {dueLabel && (
          <span className={`task-due${isOverdue ? ' overdue' : ''}`}>
            <Calendar size={14} aria-hidden="true" />
            {isOverdue ? 'Overdue: ' : 'Due: '}
            {dueLabel}
          </span>
        )}
      </div>

      <div className="task-card-footer">
        <label className="status-select-label">
          <span className="sr-only">Change status for {task.title}</span>
          <select
            className="status-select"
            value={task.status}
            onChange={(e) => onStatusChange(task, e.target.value)}
            disabled={busy}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <div className="task-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEdit(task)}
            aria-label={`Edit ${task.title}`}
            disabled={busy}
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={() => onDelete(task)}
            aria-label={`Delete ${task.title}`}
            disabled={busy}
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default TaskCard;
