import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';

describe('DUO Application End-to-End Flows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders sketch-faithful homepage with Aparna left, Shreya right, and overlapping comparison circle', () => {
    render(<App />);

    expect(screen.getByText('APARNA / APPEY')).toBeInTheDocument();
    expect(screen.getByText('Cybersecurity Student')).toBeInTheDocument();
    expect(screen.getByText('SHREYA')).toBeInTheDocument();
    expect(screen.getByText('Data Science Student')).toBeInTheDocument();

    expect(screen.getByTestId('participant-area-aparna')).toBeInTheDocument();
    expect(screen.getByTestId('participant-area-shreya')).toBeInTheDocument();
    expect(screen.getByTestId('central-comparison-circle')).toBeInTheDocument();

    expect(screen.getByTestId('total-time-aparna')).toHaveTextContent('0 hours');
    expect(screen.getByTestId('total-time-shreya')).toHaveTextContent('0 hours');
  });

  it('allows both participants to add multiple tasks on the same date without overwriting and updates central circle', async () => {
    render(<App />);

    // Aparna adds Task 1 (9:00 - 11:00 -> 2 hours) without entering question counts (theory)
    fireEvent.click(screen.getByTestId('add-task-btn-aparna'));
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Computer Networks/i), {
      target: { value: 'Computer Networks' },
    });
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Subnetting/i), {
      target: { value: 'Subnetting' },
    });
    const timeInputs = document.querySelectorAll('input[type="time"]');
    fireEvent.change(timeInputs[0], { target: { value: '09:00' } });
    fireEvent.change(timeInputs[1], { target: { value: '11:00' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Study Task/i }));

    expect(await screen.findByText('Computer Networks')).toBeInTheDocument();
    expect(screen.getByTestId('total-time-aparna')).toHaveTextContent('2 hours');
    expect(screen.getByTestId('circle-aparna-duration')).toHaveTextContent('2 hours');

    // Aparna adds Task 2 on the same date (14:00 - 15:30 -> 1 hr 30 min)
    fireEvent.click(screen.getByTestId('add-task-btn-aparna'));
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Computer Networks/i), {
      target: { value: 'Cryptography' },
    });
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Subnetting/i), {
      target: { value: 'RSA Proofs' },
    });
    const timeInputs2 = document.querySelectorAll('input[type="time"]');
    fireEvent.change(timeInputs2[0], { target: { value: '14:00' } });
    fireEvent.change(timeInputs2[1], { target: { value: '15:30' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Study Task/i }));

    expect(await screen.findByText('Cryptography')).toBeInTheDocument();
    expect(screen.getByText('Computer Networks')).toBeInTheDocument();
    expect(screen.getByTestId('total-time-aparna')).toHaveTextContent('3 hrs 30 min');

    // Shreya adds Task 1 (10:00 - 12:00 -> 2 hours)
    fireEvent.click(screen.getByTestId('add-task-btn-shreya'));
    fireEvent.change(screen.getByPlaceholderText('e.g. SQL'), {
      target: { value: 'SQL' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. SQL Joins'), {
      target: { value: 'SQL Joins' },
    });
    const timeInputs3 = document.querySelectorAll('input[type="time"]');
    fireEvent.change(timeInputs3[0], { target: { value: '10:00' } });
    fireEvent.change(timeInputs3[1], { target: { value: '12:00' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Study Task/i }));

    expect(await screen.findByText('SQL')).toBeInTheDocument();
    expect(screen.getByTestId('circle-shreya-duration')).toHaveTextContent('2 hours');
    expect(screen.getByTestId('circle-comparison-summary')).toHaveTextContent(
      'Aparna studied 1 hr 30 min more.'
    );
  });

  it('triggers overlap warning when new task overlaps an existing session on the same date', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('add-task-btn-aparna'));
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Computer Networks/i), {
      target: { value: 'OS Security' },
    });
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Subnetting/i), {
      target: { value: 'Capabilities' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Study Task/i }));

    expect(await screen.findByText('OS Security')).toBeInTheDocument();

    // Reopen with overlapping default 14:00 - 16:00
    fireEvent.click(screen.getByTestId('add-task-btn-aparna'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Time overlap detected/i);
  });

  it('enforces private goals by default and selective sharing + revocation', async () => {
    render(<App />);

    // Switch to Shreya
    const switcher = screen.getByRole('group', { name: /Active workspace profile/i });
    fireEvent.click(within(switcher).getByRole('button', { name: /Shreya/i }));

    // Navigate to My Goals
    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    fireEvent.click(within(nav).getByRole('button', { name: /My Goals/i }));

    // Create a private goal
    fireEvent.click(screen.getByTestId('create-goal-btn'));
    fireEvent.change(screen.getByPlaceholderText(/Complete 150 SQL Questions/i), {
      target: { value: 'Complete 150 SQL Questions' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Create Goal$/i }));

    expect(await screen.findByText('Complete 150 SQL Questions')).toBeInTheDocument();

    // Switch to Aparna and verify she CANNOT see Shreya's private goal in Shared Goals
    fireEvent.click(within(switcher).getByRole('button', { name: /Aparna/i }));
    fireEvent.click(within(nav).getByRole('button', { name: /Shared Goals/i }));
    expect(
      screen.getByText(/Shreya has not shared any goals with you yet/i)
    ).toBeInTheDocument();

    // Switch back to Shreya, share the goal
    fireEvent.click(within(switcher).getByRole('button', { name: /Shreya/i }));
    fireEvent.click(within(nav).getByRole('button', { name: /My Goals/i }));
    fireEvent.click(screen.getByRole('button', { name: /Share Goal/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Share/i }));

    // Switch to Aparna -> now visible read-only in Shared Goals!
    fireEvent.click(within(switcher).getByRole('button', { name: /Aparna/i }));
    fireEvent.click(within(nav).getByRole('button', { name: /Shared Goals/i }));
    expect(await screen.findByText('Complete 150 SQL Questions')).toBeInTheDocument();
    expect(screen.getByText('Read-Only')).toBeInTheDocument();

    // Switch back to Shreya and revoke sharing
    fireEvent.click(within(switcher).getByRole('button', { name: /Shreya/i }));
    fireEvent.click(within(nav).getByRole('button', { name: /My Goals/i }));
    fireEvent.click(screen.getByRole('button', { name: /Revoke/i }));

    fireEvent.click(within(switcher).getByRole('button', { name: /Aparna/i }));
    fireEvent.click(within(nav).getByRole('button', { name: /Shared Goals/i }));
    expect(
      screen.getByText(/Shreya has not shared any goals with you yet/i)
    ).toBeInTheDocument();
  });

  it('clearly indicates LOCAL ONLY mode instead of false LIVE SYNC when Supabase is not configured', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: /LOCAL ONLY/i })).toBeInTheDocument();
    expect(screen.getByTestId('local-mode-banner')).toHaveTextContent(/Local Browser Mode/i);

    fireEvent.click(screen.getByRole('button', { name: /Setup Live Sync/i }));
    expect(
      screen.getByRole('heading', { name: /Two-Way Live Sync Mode/i })
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText('https://xxxxx.supabase.co')).toBeInTheDocument();
  });
});
