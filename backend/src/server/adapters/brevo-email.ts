// Driven adapter: EmailSender on Brevo's transactional email API (decision log Impl-2 #70; AD-IDN-3). Brevo sends from a
// single verified sender address, with no domain of our own, which Resend (#52) needs; it serves until TEZG has its
// domain. One POST per message with the verification link; the address and the URL carry the one-time token, so neither
// is ever logged, and a failure says only the status Brevo answered.
import type { EmailSender } from '../../shared-kernel/external.js';
import { passwordResetMessage, verificationMessage } from './resend-email.js';

export interface BrevoOptions {
  apiKey: string;
  /** The sender, an address verified in Brevo: `TEZG <tezg.app@gmail.com>` or the bare address. */
  from: string;
  fetch?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
}

/** `Name <address>` or a bare address, as Brevo's `sender` object; null when it is neither. */
export function parseSender(from: string): { name?: string; email: string } | null {
  const named = /^\s*([^<>]*?)\s*<\s*([^<>\s]+@[^<>\s]+)\s*>\s*$/.exec(from);
  if (named) return named[1] ? { name: named[1], email: named[2]! } : { email: named[2]! };
  const bare = /^\s*([^<>\s]+@[^<>\s]+)\s*$/.exec(from);
  return bare ? { email: bare[1]! } : null;
}

export class BrevoEmailSender implements EmailSender {
  private readonly sender: { name?: string; email: string };

  constructor(private readonly options: BrevoOptions) {
    const sender = parseSender(options.from);
    if (!sender) throw new Error('brevo sender must be "Name <address>" or an address');
    this.sender = sender;
  }

  async sendVerificationEmail({ to, url }: { to: string; url: string }): Promise<void> {
    await this.send(to, verificationMessage(url));
  }

  async sendPasswordResetEmail({ to, url }: { to: string; url: string }): Promise<void> {
    await this.send(to, passwordResetMessage(url));
  }

  private async send(to: string, { subject, text, html }: { subject: string; text: string; html: string }): Promise<void> {
    const fetchImpl = this.options.fetch ?? globalThis.fetch;
    const base = (this.options.baseUrl ?? 'https://api.brevo.com/v3').replace(/\/$/, '');
    let response: Response;
    try {
      response = await fetchImpl(`${base}/smtp/email`, {
        method: 'POST',
        headers: { 'api-key': this.options.apiKey, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: this.sender, to: [{ email: to }], subject, textContent: text, htmlContent: html }),
        signal: AbortSignal.timeout(this.options.timeoutMs ?? 15_000),
      });
    } catch (error) {
      throw new Error('brevo unreachable', { cause: error });
    }
    if (!response.ok) throw new Error(`brevo answered ${response.status}`);
  }
}
