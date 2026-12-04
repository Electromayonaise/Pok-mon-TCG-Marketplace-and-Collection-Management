import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS, resetMockSession } from '../api/mocks/handlers';
import { renderAt } from '../test/render';

describe('route guards', () => {
  it('shows the same Not available page for an admin area as for a missing page, with no "access denied"', async () => {
    resetMockSession(DEMO_ACCOUNTS[0]!);
    renderAt('/admin');
    expect(await screen.findByRole('heading', { level: 1, name: 'No disponible' })).toBeInTheDocument();
    expect(screen.getByText('No encontramos esta página en tu cuenta.')).toBeInTheDocument();
    expect(screen.queryByText(/denegado|permiso/i)).not.toBeInTheDocument();
  });

  it('shows Not available for an unknown route', async () => {
    renderAt('/no-existe');
    expect(await screen.findByRole('heading', { level: 1, name: 'No disponible' })).toBeInTheDocument();
  });

  it('sends a signed-out visitor of the shop desk to sign-in first', async () => {
    const { router } = renderAt('/tienda');
    await waitFor(() => expect(router.state.location.pathname).toBe('/ingresar'));
    expect(router.state.location.search).toBe('?siguiente=%2Ftienda');
  });

  it('signs out from the header and drops the account from the screen', async () => {
    resetMockSession(DEMO_ACCOUNTS[1]!);
    const user = userEvent.setup();
    const { router } = renderAt('/cuenta');
    expect(await screen.findByText('Hola, Camila.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Salir' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    // The landing page is a lazy route; the previous screen stays until it has loaded.
    await waitFor(() => expect(screen.queryByText('Hola, Camila.')).not.toBeInTheDocument());
    expect(await screen.findByRole('link', { name: 'Ingresar' })).toBeInTheDocument();
  });

  it('shows the look switch in every page', async () => {
    renderAt('/');
    expect(await screen.findByText('Apariencia')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'CRT / VHS' })).toBeChecked();
  });
});
