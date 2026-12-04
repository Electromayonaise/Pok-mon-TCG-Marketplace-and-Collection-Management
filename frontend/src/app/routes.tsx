// The route table (FRONTEND_PLAN.md §8). Every page is a lazy module, so each area is its own chunk.
// Each area mounts inside the layout it belongs to: public, signed in, the shop desk, admin, developer.
import type { ComponentType } from 'react';
import type * as AdminPagesModule from '../features/admin/AdminPages';
import type * as DevPagesModule from '../features/dev/DevPages';
import { Navigate, type RouteObject } from 'react-router';
import { t } from '../i18n/es-CO';
import { NotAvailablePage } from '../pages/NotAvailablePage';
import { RequireAdmin, RequireBusiness, RequireSession } from './guards';
import { SectionLayout } from './layouts/SectionLayout';
import { Shell } from './layouts/Shell';
import { RouteError } from './RouteError';

const SHOP_LINKS = [
  { to: '/tienda/pedidos', label: 'Pedidos' },
  { to: '/tienda/saldo', label: 'Saldo' },
  { to: '/tienda/movimientos', label: 'Movimientos' },
  { to: '/vender/publicaciones', label: 'Publicaciones' },
  { to: '/tienda/estado', label: 'Estado de la solicitud' },
  { to: '/tienda/pagos', label: 'Datos de pago' },
];

// The admin rail, in the order of EXPERIENCE.md → "D — the admin panel".
const ADMIN_LINKS = [
  { to: '/admin/solicitudes', label: 'Solicitudes' },
  { to: '/admin/recargas', label: 'Recargas' },
  { to: '/admin/moderacion', label: 'Moderación' },
  { to: '/admin/catalogo', label: 'Catálogo' },
  { to: '/admin/comisiones', label: 'Comisiones' },
  { to: '/admin/cuentas', label: 'Cuentas' },
  { to: '/admin/auditoria', label: 'Auditoría' },
  { to: '/admin/politicas', label: 'Políticas' },
  { to: '/admin/catalogo/entregas', label: 'Entregas fallidas' },
];

const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default });
const admin = (pick: (m: typeof AdminPagesModule) => ComponentType) => async () => ({ Component: pick(await import('../features/admin/AdminPages')) });
/** A named export of a lazy module, for modules that hold more than one page. */
const named = <M,>(load: () => Promise<M>, pick: (m: M) => ComponentType) => async () => ({ Component: pick(await load()) });

const dev = (pick: (m: typeof DevPagesModule) => ComponentType) => async () => ({ Component: pick(await import('../features/dev/DevPages')) });
const DEV_LINKS = [
  { to: '/dev', label: 'Índice' },
  { to: '/dev/api', label: 'Explorador de la API' },
  { to: '/dev/pedidos', label: 'Pedidos y carreras' },
  { to: '/dev/tareas', label: 'Tareas programadas' },
  { to: '/lab', label: 'Componentes' },
];

/** The developer consoles exist only in non-production builds (FRONTEND_PLAN.md §8 → Developer consoles). */
const devRoutes: RouteObject[] = import.meta.env.PROD
  ? []
  : [{
      path: 'dev',
      element: <SectionLayout label={t.shell.devTitle} banner={t.shell.devBanner} links={DEV_LINKS} />,
      children: [
        { index: true, lazy: dev((m) => m.DevIndexPage) },
        { path: 'api', lazy: dev((m) => m.ApiExplorerPage) },
        { path: 'tareas', lazy: dev((m) => m.JobsPage) },
        { path: ':module', lazy: dev((m) => m.ModuleConsolePage) },
      ],
    }, { path: 'lab', lazy: page(() => import('../pages/lab/LabPage')) }];

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    errorElement: <RouteError />,
    // The first page's lazy chunk loads before anything renders; saying so explicitly silences the router's warning.
    HydrateFallback: () => null,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          // Public
          { index: true, lazy: page(() => import('../pages/LandingPage')) },
          { path: 'ingresar', lazy: page(() => import('../pages/SignInPage')) },
          { path: 'estado', lazy: page(() => import('../pages/StatusPage')) },
          { path: 'registrarse', lazy: page(() => import('../pages/SignUpPage')) },
          { path: 'verificar-correo', lazy: page(() => import('../pages/VerifyEmailPage')) },
          { path: 'ayuda', lazy: page(() => import('../pages/HelpPage')) },
          { path: 'catalogo', lazy: page(() => import('../features/catalog/CatalogPage')) },
          { path: 'c/:catalogEntryId', lazy: page(() => import('../features/catalog/CardDetailPage')) },
          { path: 'cerca', lazy: page(() => import('../features/discovery/NearbyPage')) },
          { path: 'publicacion/:listingId', lazy: page(() => import('../features/listings/ListingPage')) },
          { path: 'perfil/:userId', lazy: page(() => import('../features/reviews/SellerProfilePage')) },

          // Signed in
          {
            element: <RequireSession />,
            children: [
              { path: 'cuenta', lazy: page(() => import('../pages/AccountPage')) },
              // Collector (Phase 4)
              { path: 'coleccion', lazy: page(() => import('../features/collections/CollectionsPage')) },
              { path: 'coleccion/deseos', lazy: page(() => import('../features/collections/WishlistPage')) },
              { path: 'coleccion/:collectionId', lazy: page(() => import('../features/collections/BinderPage')) },
              { path: 'coleccion/:collectionId/agregar', lazy: page(() => import('../features/collections/AddEntryPage')) },
              { path: 'coleccion/:collectionId/valor', lazy: named(() => import('../features/collections/ValuePages'), (m) => m.ValuePage) },
              { path: 'coleccion/:collectionId/valor/historial', lazy: named(() => import('../features/collections/ValuePages'), (m) => m.HistoryPage) },
              { path: 'actividad/sugerencias', lazy: page(() => import('../features/collections/PromptsPage')) },
              // Buyer (Phase 5)
              { path: 'comprar/:listingId', lazy: page(() => import('../features/orders/PurchasePage')) },
              { path: 'actividad/pedidos', lazy: page(() => import('../features/orders/OrdersPage')) },
              { path: 'pedidos/:orderId', lazy: page(() => import('../features/orders/OrderPage')) },
              { path: 'resenas/:targetId', lazy: page(() => import('../features/reviews/ReviewPage')) },
              { path: 'contactar/:listingId', lazy: page(() => import('../features/messaging/ContactPage')) },
              { path: 'mensajes', lazy: named(() => import('../features/messaging/MessagingPages'), (m) => m.InboxPage) },
              { path: 'mensajes/nueva/:recipientId', lazy: named(() => import('../features/messaging/MessagingPages'), (m) => m.NewConversationPage) },
              { path: 'mensajes/:conversationId', lazy: named(() => import('../features/messaging/MessagingPages'), (m) => m.ThreadPage) },
              // Trading (Phase 6)
              { path: 'ofertar/:listingId', lazy: named(() => import('../features/trading/TradingPages'), (m) => m.OfferPage) },
              { path: 'actividad/intercambios', lazy: named(() => import('../features/trading/TradingPages'), (m) => m.MyTradesPage) },
              { path: 'intercambios/:offerId', lazy: named(() => import('../features/trading/TradingPages'), (m) => m.TradePage) },
              // Selling (Phase 7)
              { path: 'vender/perfil', lazy: named(() => import('../features/selling/SellingPages'), (m) => m.SellerProfileStepPage) },
              { path: 'vender/nueva', lazy: named(() => import('../features/selling/SellingPages'), (m) => m.CreateListingPage) },
              { path: 'vender/publicaciones', lazy: named(() => import('../features/selling/SellingPages'), (m) => m.MyListingsPage) },
              { path: 'vender/escanear', lazy: named(() => import('../features/selling/ScanPage'), (m) => m.ScanPage) },
              { path: 'tienda/solicitud', lazy: page(() => import('../features/shop/ApplicationPage')) },
              { path: 'tienda/estado', lazy: named(() => import('../features/shop/ShopPages'), (m) => m.ApplicationStatusPage) },
              ...devRoutes,
            ],
          },

          // Shop desk (business accounts; the application and its status are above, open to any signed-in account)
          {
            path: 'tienda',
            element: <RequireBusiness />,
            children: [{
              element: <SectionLayout label={t.shell.shopTitle} links={SHOP_LINKS} />,
              children: [
                { index: true, element: <Navigate replace to="/tienda/pedidos" /> },
                { path: 'pedidos', lazy: named(() => import('../features/shop/ShopPages'), (m) => m.OrderDeskPage) },
                { path: 'pedidos/:orderId', lazy: named(() => import('../features/shop/ShopPages'), (m) => m.SalePage) },
                { path: 'saldo', lazy: named(() => import('../features/shop/ShopPages'), (m) => m.BalancePage) },
                { path: 'movimientos', lazy: named(() => import('../features/shop/ShopPages'), (m) => m.LedgerPage) },
                { path: 'pagos', lazy: named(() => import('../features/shop/ShopPages'), (m) => m.PaymentInstructionsPage) },
              ],
            }],
          },

          // Admin
          {
            path: 'admin',
            element: <RequireAdmin />,
            children: [{
              element: <SectionLayout label={t.shell.adminTitle} links={ADMIN_LINKS} />,
              children: [
                { index: true, element: <Navigate replace to="/admin/solicitudes" /> },
                { path: 'solicitudes', lazy: admin((m) => m.ReviewQueuePage) },
                { path: 'solicitudes/:applicationId', lazy: admin((m) => m.ApplicationReviewPage) },
                { path: 'recargas', lazy: admin((m) => m.TopUpsPage) },
                { path: 'moderacion', lazy: admin((m) => m.ModerationPage) },
                { path: 'catalogo', lazy: admin((m) => m.CatalogConsolePage) },
                { path: 'catalogo/entregas', lazy: admin((m) => m.DeliveriesPage) },
                { path: 'comisiones', lazy: admin((m) => m.CommissionsPage) },
                { path: 'cuentas', lazy: admin((m) => m.AccountsPage) },
                { path: 'auditoria', lazy: admin((m) => m.AuditPage) },
                { path: 'politicas', lazy: admin((m) => m.PoliciesPage) },
              ],
            }],
          },

          { path: '*', element: <NotAvailablePage /> },
        ],
      },
    ],
  },
];
