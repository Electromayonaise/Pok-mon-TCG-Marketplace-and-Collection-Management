import { setupServer } from 'msw/node';
import { handlers } from '../api/mocks/handlers';

/** The MSW server of the tests. A test adds its own handlers with `server.use(...)`; they are reset after it. */
export const server = setupServer(...handlers);
