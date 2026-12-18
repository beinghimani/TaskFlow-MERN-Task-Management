import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskCard from './TaskCard';

const baseTask = {
  _id: 'task-1',
  title: 'Write docs',
  description: 'Document the API',
  priority: 'High',
  status: 'Pending',
  dueDate: '2020-01-01T00:00:00.000Z',
};

describe('TaskCard', () => {
  it('renders task details and overdue state', () => {
    render(
      <TaskCard
        task={baseTask}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onStatusChange={vi.fn()}
        busy={false}
      />
    );

    expect(screen.getByText('Write docs')).toBeInTheDocument();
    expect(screen.getByText('Document the API')).toBeInTheDocument();
    expect(screen.getByText('High')).toHaveClass('badge-high');
    expect(screen.getByText(/Overdue:/)).toBeInTheDocument();
  });

  it('calls edit, delete, and status change handlers', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const onStatusChange = vi.fn();

    render(
      <TaskCard
        task={baseTask}
        onEdit={onEdit}
        onDelete={onDelete}
        onStatusChange={onStatusChange}
        busy={false}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Edit Write docs' }));
    await user.click(screen.getByRole('button', { name: 'Delete Write docs' }));
    await user.selectOptions(
      screen.getByLabelText('Change status for Write docs'),
      'Completed'
    );

    expect(onEdit).toHaveBeenCalledWith(baseTask);
    expect(onDelete).toHaveBeenCalledWith(baseTask);
    expect(onStatusChange).toHaveBeenCalledWith(baseTask, 'Completed');
  });

  it('does not show overdue for completed tasks', () => {
    render(
      <TaskCard
        task={{ ...baseTask, status: 'Completed' }}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onStatusChange={vi.fn()}
        busy={false}
      />
    );

    expect(screen.queryByText(/Overdue:/)).not.toBeInTheDocument();
  });
});
