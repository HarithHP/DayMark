import { scrubBuffer } from '../crypto/engine.js';

class SessionManager {
  private dek: Buffer | null = null;
  private lastActivity = 0;
  private autoLockMs = 10 * 60 * 1000; // Default 10 minutes

  setAutoLockMinutes(minutes: number): void {
    const clamped = Math.max(1, Math.min(120, minutes));
    this.autoLockMs = clamped * 60 * 1000;
  }

  getAutoLockMinutes(): number {
    return Math.round(this.autoLockMs / 60_000);
  }

  unlock(dek: Buffer): void {
    this.lock();
    this.dek = Buffer.from(dek);
    this.lastActivity = Date.now();
  }

  lock(): void {
    if (this.dek) {
      scrubBuffer(this.dek);
      this.dek = null;
    }
    this.lastActivity = 0;
  }

  touch(): void {
    if (this.dek) {
      this.lastActivity = Date.now();
    }
  }

  isUnlocked(): boolean {
    if (!this.dek) return false;
    if (Date.now() - this.lastActivity > this.autoLockMs) {
      this.lock();
      return false;
    }
    return true;
  }

  getDEK(): Buffer {
    if (!this.isUnlocked() || !this.dek) {
      throw new Error('VAULT_LOCKED');
    }
    this.touch();
    return this.dek;
  }

  getRemainingLockSeconds(): number {
    if (!this.isUnlocked()) return 0;
    const elapsed = Date.now() - this.lastActivity;
    return Math.max(0, Math.ceil((this.autoLockMs - elapsed) / 1000));
  }
}

export const sessionManager = new SessionManager();
