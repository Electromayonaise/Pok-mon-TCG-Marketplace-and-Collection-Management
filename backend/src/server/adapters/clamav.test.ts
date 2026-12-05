// The ClamAV scanner (decision log Impl-2 #52): the INSTREAM framing, clamd's verdict lines, the magic-bytes check, and
// the socket exchange against an in-memory fake clamd.
import { EventEmitter } from 'node:events';
import type net from 'node:net';
import { describe, expect, it } from 'vitest';
import { ClamAvScanner, instreamFrames, parseVerdict } from './clamav.js';

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);

describe('clamd protocol', () => {
  it('frames the bytes as length-prefixed chunks after the command, ending with a zero length', () => {
    const frames = instreamFrames(new Uint8Array([7, 8, 9]));
    expect(frames.subarray(0, 10).toString('latin1')).toBe('zINSTREAM\0');
    expect(frames.readUInt32BE(10)).toBe(3);
    expect([...frames.subarray(14, 17)]).toEqual([7, 8, 9]);
    expect(frames.readUInt32BE(17)).toBe(0);
    expect(frames.length).toBe(21);
    const big = instreamFrames(new Uint8Array(64 * 1024 + 1));
    expect(big.readUInt32BE(10)).toBe(64 * 1024);
  });

  it('reads OK as clean and FOUND as infected; anything else is an error', () => {
    expect(parseVerdict('stream: OK\0')).toBe('clean');
    expect(parseVerdict('stream: Win.Test.EICAR_HDB-1 FOUND\0')).toBe('infected');
    expect(() => parseVerdict('INSTREAM size limit exceeded. ERROR\0')).toThrow(/unexpected answer/);
  });
});

describe('ClamAvScanner', () => {
  /**
   * A fake clamd behind the scanner's injectable `connect` (the test network guard allows no socket but Postgres): it
   * records each request and answers `reply`, or fails the connection when `reply` is an Error.
   */
  function fakeClamd(reply: string | Error) {
    const requests: Buffer[] = [];
    const connect = () => {
      const socket = Object.assign(new EventEmitter(), {
        setTimeout: () => socket,
        end: (request: Buffer) => {
          requests.push(request);
          queueMicrotask(() => {
            socket.emit('data', Buffer.from(reply as string, 'latin1'));
            socket.emit('close', false);
          });
        },
        destroy: () => socket,
      });
      queueMicrotask(() => {
        if (reply instanceof Error) {
          socket.emit('error', reply);
          socket.emit('close', true);
        } else socket.emit('connect');
      });
      return socket as unknown as net.Socket;
    };
    return { connect, requests };
  }

  it('streams a clean file and answers clean with no rendition', async () => {
    const clamd = fakeClamd('stream: OK\0');
    expect(await new ClamAvScanner({ host: 'clamav', connect: clamd.connect }).scan(PNG, 'image/png')).toEqual({ verdict: 'clean', sanitized: null });
    expect(clamd.requests[0]!.equals(instreamFrames(PNG))).toBe(true);
  });

  it('rejects what clamd finds, and a file whose magic is not its declared type without asking clamd', async () => {
    const clamd = fakeClamd('stream: Eicar-Signature FOUND\0');
    const scanner = new ClamAvScanner({ host: 'clamav', connect: clamd.connect });
    expect(await scanner.scan(PDF, 'application/pdf')).toEqual({ verdict: 'rejected', cause: 'scanner' });
    expect(await scanner.scan(PDF, 'image/png')).toEqual({ verdict: 'rejected', cause: 'scanner' });
    expect(clamd.requests).toHaveLength(1);
  });

  it('throws when clamd answers an error or cannot be reached', async () => {
    await expect(new ClamAvScanner({ host: 'clamav', connect: fakeClamd('INSTREAM size limit exceeded. ERROR\0').connect }).scan(PNG, 'image/png')).rejects.toThrow(/unexpected answer/);
    const refused = fakeClamd(Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }));
    await expect(new ClamAvScanner({ host: 'clamav', connect: refused.connect }).scan(PNG, 'image/png')).rejects.toThrow('clamd unreachable');
  });
});
