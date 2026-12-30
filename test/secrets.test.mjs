import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('src 와 public 에 grk_ 로 시작하는 키가 없다', () => {
  for (const dir of ['src', 'public']) {
    const root = fileURLToPath(new URL('../' + dir, import.meta.url));
    for (const f of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (!f.isFile()) continue;
      const path = join(f.parentPath, f.name);
      assert.ok(!readFileSync(path, 'latin1').includes('grk_'), path);
    }
  }
});
