import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from './Login';
import { loginUser } from '../services/api';

vi.mock('../services/api', () => ({
  TOKEN_KEY: 'taskflow_token',
  loginUser: vi.fn(),
  getErrorMessage: (err, fallback) => err?.response?.data?.message || fallback,
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<div>Dashboard Home</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates required fields before calling the API', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Email and password are required');
    expect(loginUser).not.toHaveBeenCalled();
  });

  it('shows the API error message on failed login', async () => {
    const user = userEvent.setup();
    loginUser.mockRejectedValue({ response: { data: { message: 'Invalid credentials' } } });
    renderLogin();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
  });

  it('stores the token and navigates to the dashboard on success', async () => {
    const user = userEvent.setup();
    loginUser.mockResolvedValue({ token: 'jwt-token' });
    renderLogin();

    await user.type(screen.getByLabelText('Email'), '  test@example.com  ');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('Dashboard Home')).toBeInTheDocument();
    expect(loginUser).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'secret123',
    });
    expect(localStorage.getItem('taskflow_token')).toBe('jwt-token');
  });
});
