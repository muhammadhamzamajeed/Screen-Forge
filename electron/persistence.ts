/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';

export class AtomicJsonStore {
  private readonly filePath: string;
  private readonly backupPath: string;

  constructor(baseDir: string, filename = 'screenforge-state.json') {
    const resolvedDir = path.resolve(baseDir);
    const candidate = path.resolve(resolvedDir, filename);
    if (!candidate.startsWith(resolvedDir + path.sep)) {
      throw new Error('Invalid store path outside userData directory.');
    }
    this.filePath = candidate;
    this.backupPath = `${candidate}.bak`;
  }

  read(): unknown | null {
    for (const p of [this.filePath, this.backupPath]) {
      try {
        if (!fs.existsSync(p)) continue;
        const text = fs.readFileSync(p, 'utf8');
        if (text.length > 2_000_000) continue;
        return JSON.parse(text);
      } catch {
        // try backup
      }
    }
    return null;
  }

  write(data: unknown): boolean {
    try {
      const encoded = JSON.stringify(data, null, 2);
      if (encoded.length > 2_000_000) return false;
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmp = `${this.filePath}.tmp`;
      fs.writeFileSync(tmp, encoded, 'utf8');
      if (fs.existsSync(this.filePath)) {
        fs.copyFileSync(this.filePath, this.backupPath);
      }
      fs.renameSync(tmp, this.filePath);
      return true;
    } catch {
      return false;
    }
  }
}
