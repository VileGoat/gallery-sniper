// Optional back end: serves the game and relays messages between players.
const http = require('http');
const fs = require('fs');
const path = require('path');
const Aedes = require('aedes');
const { WebSocketServer, createWebSocketStream } = require('ws');

const ROOT = path.join(__dirname, '..');
const PORT = process.env.PORT || 3000;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg' };
const relay = Aedes();

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/js/config.js') {                       // point the game at this server
    res.writeHead(200, { 'Content-Type': 'text/javascript' });
    return res.end("window.RELAY_URL=(location.protocol==='https:'?'wss://':'ws://')+location.host+'/mqtt';");
  }
  if (/^\/[A-Za-z0-9]{5}\/?$/.test(url)) {                 // a room link, handled the same way as on GitHub Pages
    res.writeHead(404, { 'Content-Type': 'text/html' });
    return res.end(fs.readFileSync(path.join(ROOT, '404.html')));
  }
  const name = url === '/' ? 'index.html' : url.slice(1);
  if (!/^(index\.html|test\.html|(css|js|vendor|sounds)(\/[\w-]+)*\/[\w-]+(\.[\w-]+)+)$/.test(name)) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(path.join(ROOT, name), (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(name)] });
    res.end(data);
  });
});

new WebSocketServer({ server, path: '/mqtt', maxPayload: 64 * 1024 })
  .on('connection', socket => relay.handle(createWebSocketStream(socket)));

server.listen(PORT, () => console.log(`Gallery Sniper running on http://localhost:${PORT}`));
