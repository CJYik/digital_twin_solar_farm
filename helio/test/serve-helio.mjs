import {readFileSync} from 'node:fs';

export function serveHelio(pathname, res) {
  const html = pathname === '/helio.html';
  if (!html && !/^\/helio-assets\/[\w-]+\.js$/.test(pathname)) return false;
  const file = new URL('../out' + (html ? '/index.html' : pathname), import.meta.url);
  try {
    const body = readFileSync(file);
    res.writeHead(200, {'content-type':html ? 'text/html' : 'application/javascript'});
    res.end(body);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    res.writeHead(404); res.end();
  }
  return true;
}
