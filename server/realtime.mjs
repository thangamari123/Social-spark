const clients = new Set();

export function addSseClient(res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, time: new Date().toISOString() })}\n\n`);

  const heartbeat = setInterval(() => {
    try {
      res.write(`: ping\n\n`);
    } catch {
      clearInterval(heartbeat);
      clients.delete(client);
    }
  }, 25000);

  const client = { res, heartbeat };
  clients.add(client);

  return () => {
    clearInterval(heartbeat);
    clients.delete(client);
  };
}

export function broadcastSseEvent(eventName, payload) {
  const message = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) {
    try {
      client.res.write(message);
    } catch {
      clearInterval(client.heartbeat);
      clients.delete(client);
    }
  }
}

export function getSseClientCount() {
  return clients.size;
}
