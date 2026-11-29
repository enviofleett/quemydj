import { spawn } from 'node:child_process';
import assert from 'node:assert';

class BrowserAgent {
  constructor(options = {}) {
    this.port = options.port || 9222;
    this.chromePath = options.chromePath || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    this.chromeProcess = null;
    this.ws = null;
    this.messageId = 1;
    this.callbacks = new Map();
  }

  async launch() {
    const userDir = `/tmp/chrome-test-profile-${this.port}-${Date.now()}`;
    this.chromeProcess = spawn(this.chromePath, [
      '--headless=new',
      `--remote-debugging-port=${this.port}`,
      `--user-data-dir=${userDir}`,
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1280,900',
    ]);

    // Poll until Chrome DevTools port responds
    let connected = false;
    for (let i = 0; i < 20; i++) {
      try {
        const res = await fetch(`http://localhost:${this.port}/json/version`);
        if (res.ok) {
          connected = true;
          break;
        }
      } catch {
        await new Promise(r => setTimeout(r, 200));
      }
    }

    if (!connected) {
      throw new Error('Failed to launch and connect to local Chrome instance');
    }

    // Connect to target page
    const listRes = await fetch(`http://localhost:${this.port}/json/list`);
    const pages = await listRes.json();
    let targetPage = pages.find(p => p.type === 'page');

    if (!targetPage) {
      const newTabRes = await fetch(`http://localhost:${this.port}/json/new?about:blank`, { method: 'PUT' });
      targetPage = await newTabRes.json();
    }

    await this.connectWs(targetPage.webSocketDebuggerUrl);
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('DOM.enable');
  }

  connectWs(url) {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(url);
      this.ws.onopen = () => resolve();
      this.ws.onerror = (err) => reject(err);
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const { res, rej } = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) rej(msg.error);
          else res(msg.result);
        }
      };
    });
  }

  send(method, params = {}) {
    return new Promise((res, rej) => {
      const id = this.messageId++;
      this.callbacks.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async navigate(url, waitMs = 1500) {
    await this.send('Page.navigate', { url });
    await new Promise(r => setTimeout(r, waitMs));
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails) {
      const desc = result.exceptionDetails.exception?.description || result.exceptionDetails.text;
      throw new Error(`Eval Error: ${desc}`);
    }
    return result.result?.value;
  }

  async close() {
    if (this.ws) {
      try { this.ws.close(); } catch {}
    }
    if (this.chromeProcess) {
      try { this.chromeProcess.kill(); } catch {}
    }
  }
}

export { BrowserAgent };
