// The app's own es-CO text (FRONTEND_PLAN.md §5 → Text). One locale, one typed dictionary, no i18n library.
//
// Refusals are NOT here: the server writes their text (`decision.humanMessage`) and the app renders it as
// is. This file holds only what the app says on its own: labels, headings, transport failures, and the
// sign-in copy Better Auth does not write. Sources: backend/_bmad-output/planning-artifacts/ux/
// microcopy-es-CO.md and EXPERIENCE.md → Voice and Tone (tú on buyer and seller surfaces).
export const t = {
  brand: 'TEZG',
  skipToContent: 'Saltar al contenido',

  nav: {
    label: 'Principal',
    catalog: 'Catálogo',
    nearby: 'Cerca de ti',
    collection: 'Mi colección',
    activity: 'Actividad',
    account: 'Cuenta',
    signIn: 'Ingresar',
    signOut: 'Salir',
    shopDesk: 'Mi tienda',
    admin: 'Administración',
    dev: 'Consolas de desarrollo',
    scan: 'Escanear cartas para vender',
  },

  look: {
    label: 'Apariencia',
    theme: 'Estilo',
    classic: 'Clásico',
    crt: 'CRT / VHS',
    mode: 'Modo',
    light: 'Claro',
    dark: 'Oscuro',
    system: 'Como el dispositivo',
    effects: 'Efectos',
    effectsFull: 'Completos',
    effectsReduced: 'Reducidos',
    effectsOff: 'Sin efectos',
  },

  state: {
    loading: 'Cargando…',
    stillWorking: 'Sigue en proceso…',
    retry: 'Reintentar',
    offline: 'Estás sin conexión. Lo que hagas no se enviará hasta que vuelva la conexión.',
  },

  transport: {
    /** "{what}" names the thing that failed to load: "tus pedidos", "esta página". */
    offline: (what: string) => `No pudimos cargar ${what} porque se perdió la conexión. Revisa tu conexión y vuelve a intentarlo.`,
    timeout: (what: string) => `No pudimos cargar ${what} porque el servidor tardó demasiado en responder. Vuelve a intentarlo.`,
    server: (what: string) => `No pudimos cargar ${what} por un problema de nuestro lado. Ya quedó registrado; vuelve a intentarlo en unos segundos.`,
  },

  form: {
    summary: (n: number) => (n === 1 ? 'Revisa 1 campo antes de continuar:' : `Revisa ${n} campos antes de continuar:`),
    /** The same summary on usted surfaces: the business application and the admin panel (microcopy-es-CO.md §1). */
    summaryUsted: (n: number) => (n === 1 ? 'Revise 1 campo antes de continuar:' : `Revise ${n} campos antes de continuar:`),
    required: (field: string) => `Escribe ${field}.`,
  },

  signIn: {
    title: 'Ingresar',
    lead: 'Ingresa con el correo y la contraseña de tu cuenta de TEZG.',
    email: 'Correo electrónico',
    emailField: 'tu correo electrónico',
    password: 'Contraseña',
    passwordField: 'tu contraseña',
    submit: 'Ingresar',
    pending: 'Ingresando…',
    wrongCredentials: 'El correo o la contraseña no coinciden. Revísalos e inténtalo de nuevo.',
    throttled: (hora: string | null) => hora
      ? `Hubo demasiados intentos de ingreso seguidos. Por seguridad, podrás intentarlo de nuevo a las ${hora}.`
      : 'Hubo demasiados intentos de ingreso seguidos. Por seguridad, espera unos minutos antes de intentarlo de nuevo.',
    lostConnection: 'No sabemos si pudiste ingresar porque se perdió la conexión. Revisa tu conexión y vuelve a intentarlo.',
    serverError: 'No pudimos iniciar tu sesión en este momento. Ya quedó registrado; vuelve a intentarlo en unos segundos.',
    returnNotice: 'Inicia sesión para continuar. Te traeremos de vuelta a esta página.',
  },

  account: {
    title: 'Cuenta',
    greeting: (name: string) => `Hola, ${name}.`,
    email: 'Correo',
    emailVerified: 'Confirmado',
    emailUnverified: 'Sin confirmar',
    emailUnverifiedHint: 'Para comprar, ofertar o escribir a vendedores, primero confirma tu correo.',
    soon: 'Aquí vas a encontrar tu perfil, tus ventas y tus reseñas.',
  },

  landing: {
    title: 'Tu colección Pokémon TCG, en pesos y en un solo lugar',
    lead: 'Organiza tus cartas, mira cuánto valen en pesos colombianos y compra, vende o intercambia con coleccionistas y tiendas verificadas.',
    explore: 'Explorar el catálogo',
    start: 'Crear mi colección',
  },

  status: {
    title: 'Estado del servicio',
    lead: 'Si algo no carga, aquí puedes ver si el servicio está funcionando.',
    live: 'Servidor',
    ready: 'Listo para atender',
    database: 'Base de datos',
    migrations: 'Esquema de datos',
    ok: 'Funcionando',
    down: 'Sin respuesta',
    notReady: 'Todavía no está listo',
    unknown: 'Sin información',
    checkedAt: (hora: string) => `Revisado a las ${hora}.`,
    check: 'Volver a revisar',
  },

  notAvailable: {
    title: 'No disponible',
    page: 'No encontramos esta página en tu cuenta.',
    home: 'Ir al inicio',
  },

  shell: {
    shopTitle: 'Mi tienda',
    adminTitle: 'Administración',
    devTitle: 'Consolas de desarrollo',
    devBanner: 'Consola de desarrollo · datos de prueba',
    sectionSoon: 'Esta sección todavía no tiene contenido.',
  },
} as const;
