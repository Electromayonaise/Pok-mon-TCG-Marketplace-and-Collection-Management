// Driven adapter: EmailSender on Resend's HTTP API (decision log Impl-2 #52; AD-IDN-3). One POST per message with the
// verification link; the address and the URL carry the one-time token, so neither is ever logged, and a failure says
// only the status Resend answered.
import type { EmailSender } from '../../shared-kernel/external.js';

export interface ResendOptions {
  apiKey: string;
  /** The sender, on a domain verified in Resend: `TEZG <no-responder@tezg.co>`. */
  from: string;
  fetch?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The es-CO verification message, as plain text and as minimal HTML. */
export function verificationMessage(url: string): { subject: string; text: string; html: string } {
  const subject = 'Confirma tu correo en TEZG';
  const text = `Hola.\n\nPara terminar de crear tu cuenta en TEZG, abre este enlace:\n${url}\n\nSi no fuiste tú, ignora este mensaje.`;
  const link = escapeHtml(url);
  const html = `<p>Hola.</p><p>Para terminar de crear tu cuenta en TEZG, abre este enlace:</p><p><a href="${link}">Confirmar mi correo</a></p><p>Si no fuiste tú, ignora este mensaje.</p>`;
  return { subject, text, html };
}

/** The es-CO password reset message (QA 2026-12, BL-32): the link works for an hour, once. */
export function passwordResetMessage(url: string): { subject: string; text: string; html: string } {
  const subject = 'Cambia tu contraseña de TEZG';
  const text = `Hola.\n\nPediste cambiar la contraseña de tu cuenta en TEZG. Abre este enlace para elegir una nueva:\n${url}\n\nEl enlace sirve una sola vez durante una hora. Si no lo pediste, ignora este mensaje: tu contraseña sigue igual.`;
  const link = escapeHtml(url);
  const html = `<p>Hola.</p><p>Pediste cambiar la contraseña de tu cuenta en TEZG. Abre este enlace para elegir una nueva:</p><p><a href="${link}">Elegir una contraseña nueva</a></p><p>El enlace sirve una sola vez durante una hora. Si no lo pediste, ignora este mensaje: tu contraseña sigue igual.</p>`;
  return { subject, text, html };
}

export class ResendEmailSender implements EmailSender {
  constructor(private readonly options: ResendOptions) {}

  async sendVerificationEmail({ to, url }: { to: string; url: string }): Promise<void> {
    await this.send(to, verificationMessage(url));
  }

  async sendPasswordResetEmail({ to, url }: { to: string; url: string }): Promise<void> {
    await this.send(to, passwordResetMessage(url));
  }

  private async send(to: string, message: { subject: string; text: string; html: string }): Promise<void> {
    const fetchImpl = this.options.fetch ?? globalThis.fetch;
    const base = (this.options.baseUrl ?? 'https://api.resend.com').replace(/\/$/, '');
    let response: Response;
    try {
      response = await fetchImpl(`${base}/emails`, {
        method: 'POST',
        headers: { authorization: `Bearer ${this.options.apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: this.options.from, to: [to], ...message }),
        signal: AbortSignal.timeout(this.options.timeoutMs ?? 15_000),
      });
    } catch (error) {
      throw new Error('resend unreachable', { cause: error });
    }
    if (!response.ok) throw new Error(`resend answered ${response.status}`);
  }
}
