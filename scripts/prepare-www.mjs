// يجهّز مجلد www اللي Capacitor بيحزمه (نسخة من ملفات الويب في الجذر)
import { mkdirSync, copyFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = ['index.html', 'styles.css', 'app.js', 'version.js', 'version.json', 'manifest.webmanifest', 'sw.js'];
mkdirSync('www', { recursive: true });
for (const f of files) copyFileSync(f, join('www', f));
mkdirSync('www/icons', { recursive: true });
for (const f of readdirSync('icons')) {
  if (statSync(join('icons', f)).isFile()) copyFileSync(join('icons', f), join('www/icons', f));
}
console.log('www ready');
