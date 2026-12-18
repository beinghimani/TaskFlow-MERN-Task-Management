import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Dashboard from './Dashboard';
import {
  createTask,
  deleteTask,
  getTasks,
  TOKEN_KEY,
  updateTask,
} from '../services/api';

vi.mock('../services/api', () => ({
  TOKEN_KEY: 'taskflow_token',
  getErrorMessage: (err, fallback) => err?.response?.data?.message || fallback,
  getTasks: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
}));

const taskOne = {
  _id: 'task-1',
  title: 'Task one',
  description: 'First task',
  priority: 'High',
  status: 'Pending',
  dueDate: null,
};

const taskTwo = {
  _id: 'task-2',
  title: 'Task two',
  description: 'Second task',
  priority: 'Low',
  status: 'Completed',
  dueDate: null,
};

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem(TOKEN_KEY, 'test-token');
    getTasks.mockResolvedValue([taskOne, taskTwo]);
  });

  it('loads and displays tasks with completion summary', async () => {
    renderDashboard();

    expect(await screen.findByText('Task one')).toBeInTheDocument();
    expect(screen.getByText('Task two')).toBeInTheDocument();
    expect(screen.getByText('1 of 2 tasks completed')).toBeInTheDocument();
  });

  it('filters tasks by status', async () => {
    const user = userEvent.setup();
    renderDashboard();
    await screen.findByText('Task one');

    await user.click(screen.getByRole('button', { name: /^Completed/ }));

    expect(screen.queryByText('Task one')).not.toBeInTheDocument();
    expect(screen.getByText('Task two')).toBeInTheDocument();
  });

  it('creates a new task from the form', async () => {
    const user = userEvent.setup();
    const newTask = { ...taskOne, _id: 'task-3', title: 'Brand new task', status: 'Pending' };
    createTask.mockResolvedValue(newTask);
    renderDashboard();
    await screen.findByText('Task one');

    await user.click(screen.getByRole('button', { name: /New Task/ }));
    await user.type(screen.getByLabelText('Title'), 'Brand new task');
    await user.click(screen.getByRole('button', { name: 'Create Task' }));

    await waitFor(() => expect(createTask).toHaveBeenCalledTimes(1));
    expect(createTask).toHaveBeenCalledWith({
      title: 'Brand new task',
      description: '',
      priority: 'Medium',
      status: 'Pending',
      dueDate: null,
    });
    expect(await screen.findByText('Brand new task')).toBeInTheDocument();
  });

  it('updates task status and deletes a task', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    updateTask.mockResolvedValue({ ...taskOne, status: 'In Progress' });
    deleteTask.mockResolvedValue({ message: 'Task deleted successfully' });
    renderDashboard();
    await screen.findByText('Task one');

    await user.selectOptions(
      screen.getByLabelText('Change status for Task one'),
      'In Progress'
    );
    await waitFor(() =>
      expect(updateTask).toHaveBeenCalledWith('task-1', { status: 'In Progress' })
    );

    await user.click(screen.getByRole('button', { name: 'Delete Task one' }));
    await waitFor(() => expect(deleteTask).toHaveBeenCalledWith('task-1'));
    await waitFor(() => expect(screen.queryByText('Task one')).not.toBeInTheDocument());
  });

  it('shows an error and retries loading', async () => {
    const user = userEvent.setup();
    getTasks.mockRejectedValueOnce({ response: { data: { message: 'Failed to load' } } });
    renderDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load');
    getTasks.mockResolvedValueOnce([taskOne]);
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Task one')).toBeInTheDocument();
  });

  it('logs out and redirects to login', async () => {
    const user = userEvent.setup();
    renderDashboard();
    await screen.findByText('Task one');

    await user.click(screen.getByRole('button', { name: /Logout/ }));

    expect(await screen.findByText('Login Page')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });
});
