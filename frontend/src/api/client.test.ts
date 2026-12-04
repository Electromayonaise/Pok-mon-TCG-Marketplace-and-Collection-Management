import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { server } from '../test/server';
import { call } from './client';
import { Refusal, TransportError } from './errors';
import { procedure, refusal } from './mocks/contract';

describe('call: the tRPC wire', () => {
  it('sends a query as GET with the JSON input in ?input=', async () => {
    let seen: URL | null = null;
    server.use(http.get('*/api/trpc/catalog.browse', ({ request }) => {
      seen = new URL(request.url);
      return HttpResponse.json({ result: { data: { rows: [], total: 0 } } });
    }));
    const input = { filters: {}, page: 1, pageSize: 24 };
    await expect(call('catalog.browse', input)).resolves.toEqual({ rows: [], total: 0 });
    expect(JSON.parse(seen!.searchParams.get('input')!)).toEqual(input);
  });

  it('sends a mutation as a POST of the JSON input', async () => {
    let body: unknown = null;
    server.use(http.post('*/api/trpc/orders.confirmPaid', async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ result: { data: { ok: true } } });
    }));
    await call('orders.confirmPaid', { orderId: 'o1' });
    expect(body).toEqual({ orderId: 'o1' });
  });

  it('sends no ?input= for a procedure that takes none', async () => {
    let search = 'unset';
    server.use(http.get('*/api/trpc/orders.supportContact.get', ({ request }) => {
      search = new URL(request.url).search;
      return HttpResponse.json({ result: { data: null } });
    }));
    await call('orders.supportContact.get');
    expect(search).toBe('');
  });

  it('types a mock from the contract', async () => {
    server.use(procedure('collections.list', () => ({ collections: [] }) as never));
    await expect(call('collections.list', {} as never)).resolves.toEqual({ collections: [] });
  });
});

describe('call: refusals and transport failures are different things', () => {
  it('throws a Refusal carrying the server\'s ErrorBody and its es-CO text', async () => {
    server.use(http.post('*/api/trpc/orders.confirmPaid', () => refusal('OrderNoLongerActive', 409, 'Este pedido venció.')));
    const error = await call('orders.confirmPaid', { orderId: 'o1' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Refusal);
    expect((error as Refusal).code).toBe('OrderNoLongerActive');
    expect((error as Refusal).message).toBe('Este pedido venció.');
    expect((error as Refusal).status).toBe(409);
  });

  it('keeps the field issues of a validation refusal', async () => {
    server.use(http.post('*/api/trpc/orders.confirmPaid', () => refusal('RequestValidationFailed', 400, 'Revisa 1 campo.', { issues: [{ field: 'orderId', issue: 'es obligatorio' }] })));
    const error = (await call('orders.confirmPaid', { orderId: '' }).catch((e: unknown) => e)) as Refusal;
    expect(error.issues).toEqual([{ field: 'orderId', issue: 'es obligatorio' }]);
  });

  it('treats a 5xx as a transport failure, even with an ErrorBody', async () => {
    server.use(http.post('*/api/trpc/orders.confirmPaid', () => refusal('Unexpected', 500, 'Algo falló.')));
    const error = await call('orders.confirmPaid', { orderId: 'o1' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TransportError);
    expect((error as TransportError).failure).toBe('server');
  });

  it('treats a body that is not the contract\'s as malformed', async () => {
    server.use(http.post('*/api/trpc/orders.confirmPaid', () => HttpResponse.text('<html>proxy error</html>', { status: 404 })));
    const error = await call('orders.confirmPaid', { orderId: 'o1' }).catch((e: unknown) => e);
    expect((error as TransportError).failure).toBe('malformed');
  });

  it('treats a lost connection as offline', async () => {
    server.use(http.post('*/api/trpc/orders.confirmPaid', () => HttpResponse.error()));
    const error = await call('orders.confirmPaid', { orderId: 'o1' }).catch((e: unknown) => e);
    expect((error as TransportError).failure).toBe('offline');
  });
});
