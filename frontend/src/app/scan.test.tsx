import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { procedure } from '../api/mocks/contract';
import { DEMO_ACCOUNTS, resetMockSession } from '../api/mocks/handlers';
import { renderAt } from '../test/render';
import { server } from '../test/server';

const ANDRES = DEMO_ACCOUNTS.find((a) => a.email === 'andres.demo@tezg.test')!;
const CHARIZARD = {
  catalogEntryId: 'ccharizard00000000000000', setId: 'cset000000000000000000000', setCode: 'MEW', setName: 'Escarlata y Púrpura—151', kind: 'card' as const,
  name: 'Charizard ex', number: '006', pokemon: 'Charizard', colour: null, style: null, artist: null, imageUrl: null,
};

// The flow walks a lazy route, an upload, a search and a publish: slower than the default 5 s on a loaded machine.
describe('/vender/escanear', { timeout: 30_000 }, () => {
  beforeEach(() => {
    resetMockSession(ANDRES);
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:scan'), revokeObjectURL: vi.fn() }));
    server.use(procedure('catalog.browse', () => ({ entries: [CHARIZARD], total: 1, facets: [] })));
  });
  afterEach(() => resetMockSession(null));

  const photo = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], 'pagina.jpg', { type: 'image/jpeg' });

  it('without a camera, a photo of a 2 × 2 page becomes four pockets to check; one picked card is published', async () => {
    const user = userEvent.setup();
    renderAt('/vender/escanear');
    await user.selectOptions(await screen.findByLabelText('¿Cómo está organizada la página?', {}, { timeout: 10_000 }), '2x2');
    expect(screen.getByText(/La cámara no está disponible/)).toBeInTheDocument();
    await user.upload(screen.getByLabelText('Tomar o subir una foto'), photo());

    // No card model is deployed: the server explains it, and every pocket waits for the seller.
    expect(await screen.findByText(/El reconocimiento automático de cartas aún no está disponible/)).toBeInTheDocument();
    const pockets = within(screen.getByRole('list', { name: 'Cartas de la página' })).getAllByRole('listitem');
    expect(pockets).toHaveLength(4);
    expect(within(pockets[3]!).getByRole('heading', { name: 'Fila 2, posición 2' })).toBeInTheDocument();

    // The page's price once, then the card of the first pocket; the three others are left out.
    await user.type(screen.getByLabelText('Precio por carta'), '45000');
    await user.click(screen.getByRole('button', { name: 'Aplicar a todas' }));
    const first = pockets[0]!;
    await user.click(within(first).getByRole('button', { name: 'Buscar carta' }));
    await user.type(within(first).getByLabelText('Carta de fila 1, posición 1'), 'Charizard');
    await user.click(within(first).getByRole('button', { name: 'Buscar' }));
    await user.click(await within(first).findByRole('button', { name: 'Elegir' }));
    expect(within(first).getByText('Charizard ex')).toBeInTheDocument();
    for (const pocket of pockets.slice(1)) await user.click(within(pocket).getByLabelText('Publicar esta carta'));

    await user.click(screen.getByRole('button', { name: 'Publicar 1 carta' }));
    expect((await screen.findAllByText('Publicaste 1 de 1 cartas.')).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Ver publicación' })).toHaveAttribute('href', '/publicacion/listing0');
  });

  it('will not publish a pocket with no card: the summary names it and links to it', async () => {
    const user = userEvent.setup();
    renderAt('/vender/escanear');
    await user.selectOptions(await screen.findByLabelText('¿Cómo está organizada la página?'), '1x1');
    await user.upload(screen.getByLabelText('Tomar o subir una foto'), photo());
    await screen.findByRole('list', { name: 'Cartas de la página' });
    await user.click(screen.getByRole('button', { name: 'Publicar 0 cartas' }));
    await waitFor(() => expect(screen.getByRole('link', { name: 'Fila 1, posición 1: Elige qué carta es.' })).toHaveAttribute('href', '#pocket-0-0'));
  });

  it('refuses a file that is not a JPG or PNG before uploading it', async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderAt('/vender/escanear');
    await user.upload(await screen.findByLabelText('Tomar o subir una foto'), new File(['%PDF'], 'doc.pdf', { type: 'application/pdf' }));
    expect(screen.getByText('La foto debe ser JPG o PNG.')).toHaveAttribute('role', 'alert');
    expect(screen.queryByRole('list', { name: 'Cartas de la página' })).not.toBeInTheDocument();
  });
});
