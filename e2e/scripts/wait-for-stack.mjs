const endpoints = [
  {
    name: 'fileapi',
    url: process.env.FILE_API_HEALTH_URL || 'http://localhost:8000/',
  },
  {
    name: 'backend-web',
    url: process.env.WEB_HEALTH_URL || 'http://localhost:8080/api/hello',
  },
];

const timeoutMs = Number(process.env.WAIT_TIMEOUT_MS || 420_000);
const pollIntervalMs = Number(process.env.WAIT_POLL_MS || 3_000);
const deadline = Date.now() + timeoutMs;

async function isReady(url) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5_000);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    return response.ok;
  } catch {
    return false;
  }
}

async function main() {
  for (const endpoint of endpoints) {
    process.stdout.write(`Waiting for ${endpoint.name} (${endpoint.url})...`);
    while (Date.now() < deadline) {
      if (await isReady(endpoint.url)) {
        process.stdout.write(' ready!\n');
        break;
      }
      process.stdout.write('.');
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
    }

    if (!(await isReady(endpoint.url))) {
      process.stderr.write(
        `\nTimed out waiting for ${endpoint.name} at ${endpoint.url} after ${timeoutMs}ms\n`,
      );
      process.exit(1);
    }
  }
}

main();
