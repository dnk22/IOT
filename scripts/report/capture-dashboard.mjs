import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const dashboardUrl = process.argv[2] ?? 'http://localhost:5173/';
const outputPath = process.argv[3] ?? 'dashboard-overview.png';
const debugPort = 9223;

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--no-first-run',
  '--no-default-browser-check',
  `--remote-debugging-port=${debugPort}`,
  '--user-data-dir=/tmp/iot-dashboard-capture-profile',
  '--window-size=1920,2400',
  dashboardUrl,
], { stdio: 'ignore' });

let socket;
let messageId = 0;
const pending = new Map();

async function findPage() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      const targets = await response.json();
      const page = targets.find((target) => target.type === 'page');
      if (page) return page;
    } catch {
      // Chrome may still be starting.
    }
    await delay(200);
  }
  throw new Error('Chrome DevTools endpoint did not become available.');
}

function send(method, params = {}) {
  const id = ++messageId;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
  });
}

try {
  const page = await findPage();
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 2400,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send('Runtime.evaluate', {
    expression: `localStorage.setItem('iot-smart-room.controls-visible', 'false'); location.reload();`,
  });
  await delay(5000);
  await send('Runtime.evaluate', {
    expression: `(() => {
      const wifiStatus = [...document.querySelectorAll('span')]
        .find((element) => element.textContent?.includes('dBm'));
      if (!wifiStatus) return;
      for (const node of wifiStatus.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) node.textContent = ' Wi-Fi đã kết nối ';
      }
    })();`,
  });

  const metrics = await send('Page.getLayoutMetrics');
  const width = Math.min(1920, Math.ceil(metrics.cssContentSize.width));
  const height = Math.ceil(metrics.cssContentSize.height);
  const screenshot = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    fromSurface: true,
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  await writeFile(outputPath, Buffer.from(screenshot.data, 'base64'));
} finally {
  socket?.close();
  chrome.kill('SIGTERM');
}
