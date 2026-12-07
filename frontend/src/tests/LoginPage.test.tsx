import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LoginPage } from '../pages/auth/LoginPage';

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    login: vi.fn(),
  }),
}));

vi.mock('../contexts/ToastContext', () => ({
  useToast: () => ({
    showToast: vi.fn(),
  }),
}));

describe('LoginPage', () => {
  it('renders login form and fills demo credentials on click', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Sign in to NEXORA')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Fill Demo Credentials'));

    const emailInput = screen.getByLabelText('Work Email') as HTMLInputElement;
    expect(emailInput.value).toBe('elena.vance@nexora.io');
  });
});
