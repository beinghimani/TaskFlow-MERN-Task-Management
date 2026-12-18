import { CheckSquare, LogOut, Plus } from 'lucide-react';

function Navbar({ onNewTask, onLogout }) {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        <CheckSquare size={26} aria-hidden="true" />
        <span>TaskFlow</span>
      </div>
      <div className="topbar-actions">
        <button type="button" className="btn btn-primary" onClick={onNewTask}>
          <Plus size={18} aria-hidden="true" />
          <span>New Task</span>
        </button>
        <button type="button" className="btn btn-ghost" onClick={onLogout}>
          <LogOut size={18} aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}

export default Navbar;
