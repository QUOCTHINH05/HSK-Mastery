import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { posix as path } from 'node:path';
import test from 'node:test';

// Check the Git index so local-only files cannot mask a missing Pages dependency.
function git(...args) {
    return execFileSync('git', args, { cwd: new URL('../', import.meta.url), encoding: 'utf8' });
}

test('GitHub Pages includes all local styles, scripts and static imports for both entry pages', () => {
    const tracked = new Set(git('ls-files', '-z').split('\0'));
    const pending = new Set(['index.html', 'app.html']);
    const missing = [];

    for (const file of pending) {
        const source = git('show', ':' + file);
        const pattern = file.endsWith('.html')
            ? /<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi
            : /^\s*import\s+(?:[^'";]+?\s+from\s+)?["']([^"']+)["']/gm;
        for (const [, url] of source.matchAll(pattern)) {
            if (/^(?:https?:)?\/\//i.test(url)) continue;
            const target = path.join(path.dirname(file), url.split(/[?#]/)[0]);
            if (!tracked.has(target)) missing.push(file + ' -> ' + target);
            else if (target.endsWith('.js')) pending.add(target);
        }
    }
    assert.deepEqual(missing, []);
});
