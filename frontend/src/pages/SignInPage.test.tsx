import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS, resetMockSession } from '../api/mocks/handlers';
import { renderAt } from '../test/render';
import { server } from '../test/server';

describe('/ingresar', () => {
  it('lists every missing field at once after submit, linked to its input', async () => {
    const user = userEvent.setup();
    renderAt('/ingresar');
    await user.click(await screen.findByRole('button', { name: 'Ingresar' }));
    const summary = await screen.findByRole('group', { name: 'Revisa 2 campos antes de continuar:' });
    expect(summary).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Escribe tu correo electrónico.' })).toHaveAttribute('href', '#signin-email');
    expect(screen.getByLabelText('Correo electrónico')).toHaveAccessibleDescription('Escribe tu correo electrónico.');
  });

  it('keeps the typed values and explains a wrong password above the button', async () => {
    const user = userEvent.setup();
    renderAt('/ingresar');
    await user.type(await screen.findByLabelText('Correo electrónico'), 'julian.e2e@tezg.test');
    await user.type(screen.getByLabelText('Contraseña'), 'no-es-esta');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));
    const message = 'El correo o la contraseña no coinciden. Revísalos e inténtalo de nuevo.';
    expect((await screen.findAllByText(message)).length).toBeGreaterThan(0);
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('julian.e2e@tezg.test');
  });

  it('says it does not know whether sign-in worked when the connection drops', async () => {
    server.use(http.post('*/api/auth/sign-in/email', () => HttpResponse.error()));
    const user = userEvent.setup();
    renderAt('/ingresar');
    await user.type(await screen.findByLabelText('Correo electrónico'), 'julian.e2e@tezg.test');
    await user.type(screen.getByLabelText('Contraseña'), 'x');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No sabemos si pudiste ingresar');
  });

  it('sends a signed-out deep link to sign-in and back to the same page', async () => {
    const user = userEvent.setup();
    const { router } = renderAt('/cuenta');
    await waitFor(() => expect(router.state.location.pathname).toBe('/ingresar'));
    expect(router.state.location.search).toBe('?siguiente=%2Fcuenta');
    expect(await screen.findByText('Inicia sesión para continuar. Te traeremos de vuelta a esta página.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Correo electrónico'), 'julian.e2e@tezg.test');
    await user.type(screen.getByLabelText('Contraseña'), 'clave-segura-de-julian');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Cuenta' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/cuenta');
    expect(screen.getByText('Hola, Julián.')).toBeInTheDocument();
  });

  it('sends a signed-in visitor straight on', async () => {
    resetMockSession(DEMO_ACCOUNTS[0]!);
    const { router } = renderAt('/ingresar');
    await waitFor(() => expect(router.state.location.pathname).toBe('/cuenta'));
  });
});
