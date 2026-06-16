const WS_BASE_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/ws/parking';

export function connectParkingWebSocket(onMessage: (data: any) => void): WebSocket {
  const ws = new WebSocket(WS_BASE_URL);

  ws.onopen = () => {
    console.log('WebSocket Connected to:', WS_BASE_URL);
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  };

  ws.onclose = (event) => {
    console.log('WebSocket Connection Closed:', event.reason);
  };

  ws.onerror = (error) => {
    console.error('WebSocket Error:', error);
  };

  return ws;
}
