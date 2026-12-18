import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskForm from './TaskForm';

describe('TaskForm', () => {
  it('requires a title and does not submit empty form', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<TaskForm task={null} onSave={onSave} onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Create Task' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('submits a new task with all fields', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<TaskForm task={null} onSave={onSave} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Title'), 'Finish report');
    await user.type(screen.getByLabelText('Description'), 'Quarterly summary');
    await user.selectOptions(screen.getByLabelText('Priority'), 'High');
    await user.selectOptions(screen.getByLabelText('Status'), 'In Progress');
    fireEvent.change(screen.getByLabelText('Due Date'), { target: { value: '2026-12-31' } });
    await user.click(screen.getByRole('button', { name: 'Create Task' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith({
      title: 'Finish report',
      description: 'Quarterly summary',
      priority: 'High',
      status: 'In Progress',
      dueDate: '2026-12-31',
    });
  });

  it('pre-populates fields when editing and submits changes', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const task = {
      _id: 'task-1',
      title: 'Old title',
      description: 'Old description',
      priority: 'Low',
      status: 'Pending',
      dueDate: '2026-11-15T00:00:00.000Z',
    };

    render(<TaskForm task={task} onSave={onSave} onClose={vi.fn()} />);

    expect(screen.getByLabelText('Title')).toHaveValue('Old title');
    expect(screen.getByLabelText('Description')).toHaveValue('Old description');
    expect(screen.getByLabelText('Priority')).toHaveValue('Low');
    expect(screen.getByLabelText('Status')).toHaveValue('Pending');
    expect(screen.getByLabelText('Due Date')).toHaveValue('2026-11-15');

    await user.clear(screen.getByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'Updated title');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Updated title', dueDate: '2026-11-15' })
    );
  });

  it('displays an error when saving fails', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValue({
      response: { data: { message: 'Server error' } },
    });
    render(<TaskForm task={null} onSave={onSave} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Title'), 'Will fail');
    await user.click(screen.getByRole('button', { name: 'Create Task' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Server error');
  });
});
