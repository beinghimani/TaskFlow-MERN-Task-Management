import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListTodo, Plus, RotateCcw, Search } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';
import {
  createTask,
  deleteTask,
  getErrorMessage,
  getTasks,
  TOKEN_KEY,
  updateTask,
} from '../services/api';

function Dashboard() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function fetchTasks() {
      try {
        const data = await getTasks();
        if (!ignore) {
          setTasks(data);
          setError('');
        }
      } catch (err) {
        if (!ignore) {
          setError(getErrorMessage(err, 'Failed to load tasks'));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchTasks();
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const retryLoad = () => {
    setLoading(true);
    setError('');
    setReloadKey((key) => key + 1);
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    navigate('/login', { replace: true });
  };

  const handleNewTask = () => {
    setEditingTask(null);
    setFormOpen(true);
  };

  const handleEdit = (task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingTask(null);
  };

  const handleSave = async (values) => {
    if (editingTask) {
      const updated = await updateTask(editingTask._id, values);
      setTasks((prev) => prev.map((task) => (task._id === updated._id ? updated : task)));
    } else {
      const created = await createTask(values);
      setTasks((prev) => [created, ...prev]);
    }
    handleCloseForm();
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    setBusyTaskId(task._id);
    setError('');
    try {
      await deleteTask(task._id);
      setTasks((prev) => prev.filter((item) => item._id !== task._id));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete task'));
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleStatusChange = async (task, status) => {
    if (status === task.status) return;
    setBusyTaskId(task._id);
    setError('');
    try {
      const updated = await updateTask(task._id, { status });
      setTasks((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update task status'));
    } finally {
      setBusyTaskId(null);
    }
  };

  const statusCounts = useMemo(() => {
    const counts = { All: tasks.length, Pending: 0, 'In Progress': 0, Completed: 0 };
    tasks.forEach((task) => {
      counts[task.status] = (counts[task.status] || 0) + 1;
    });
    return counts;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesStatus = statusFilter === 'All' || task.status === statusFilter;
      const matchesPriority = priorityFilter === 'All' || task.priority === priorityFilter;
      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description || '').toLowerCase().includes(query);
      return matchesStatus && matchesPriority && matchesSearch;
    });
  }, [tasks, search, statusFilter, priorityFilter]);

  const hasFilters = search.trim() !== '' || statusFilter !== 'All' || priorityFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setPriorityFilter('All');
  };

  return (
    <div className="dashboard">
      <Navbar onNewTask={handleNewTask} onLogout={handleLogout} />

      <div className="dashboard-body">
        <Sidebar
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          priorityFilter={priorityFilter}
          onPriorityFilterChange={setPriorityFilter}
          statusCounts={statusCounts}
        />

        <main className="dashboard-main">
          <div className="dashboard-heading">
            <div>
              <h1>My Tasks</h1>
              <p className="dashboard-subtitle">
                {tasks.length === 0
                  ? 'No tasks yet. Create your first task to get started.'
                  : `${statusCounts.Completed} of ${tasks.length} tasks completed`}
              </p>
            </div>
          </div>

          <div className="toolbar">
            <div className="search-box">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search tasks..."
                aria-label="Search tasks"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {hasFilters && (
              <button type="button" className="btn btn-ghost" onClick={clearFilters}>
                <RotateCcw size={16} aria-hidden="true" />
                Clear filters
              </button>
            )}
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
              <button type="button" className="btn btn-small" onClick={retryLoad}>
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="empty-state">
              <p>Loading tasks...</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="empty-state">
              <ListTodo size={40} aria-hidden="true" />
              <h2>{tasks.length === 0 ? 'No tasks yet' : 'No matching tasks'}</h2>
              <p>
                {tasks.length === 0
                  ? 'Click "New Task" to add your first task.'
                  : 'Try adjusting your search or filters.'}
              </p>
              {tasks.length === 0 ? (
                <button type="button" className="btn btn-primary" onClick={handleNewTask}>
                  <Plus size={18} aria-hidden="true" />
                  New Task
                </button>
              ) : (
                <button type="button" className="btn btn-ghost" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="task-grid">
              {filteredTasks.map((task) => (
                <TaskCard
                  key={task._id}
                  task={task}
                  busy={busyTaskId === task._id}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {formOpen && (
        <TaskForm
          key={editingTask?._id || 'new-task'}
          task={editingTask}
          onSave={handleSave}
          onClose={handleCloseForm}
        />
      )}
    </div>
  );
}

export default Dashboard;
