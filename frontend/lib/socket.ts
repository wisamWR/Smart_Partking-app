const WS_BASE_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/ws/parking";

export interface WsController {
  close: () => void;
}

export function connectParkingWebSocket(
  onMessage: (data: any) => void,
): WsController {
  let ws: WebSocket | null = null;
  let destroyed = false;
  let retryDelay = 1000;

  function connect() {
    if (destroyed) return;
    ws = new WebSocket(WS_BASE_URL);

    ws.onopen = () => {
      console.log("WebSocket connected:", WS_BASE_URL);
      retryDelay = 1000;
    };

    ws.onmessage = (event) => {
      try {
        onMessage(JSON.parse(event.data));
      } catch (e) {
        console.error("WS parse error:", e);
      }
    };

    ws.onclose = () => {
      if (!destroyed) {
        console.log(`WS closed - reconnect in ${retryDelay}ms`);
        setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 30_000);
      }
    };

    ws.onerror = () => ws?.close();
  }

  connect();

  return {
    close: () => {
      destroyed = true;
      ws?.close();
    },
  };
}
