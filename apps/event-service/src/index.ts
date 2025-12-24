
import { WebSocketServer, WebSocket } from 'ws';
import { createClient } from 'redis';
import jwt from 'jsonwebtoken';
import { OrderEvent } from '@repo/shared';

const PORT = 3002;
const JWT_SECRET = process.env.JWT_SECRET || 'test_secret';

const wss = new WebSocketServer({ port: PORT });
const redisSubscriber = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });

// Map userId -> Set of WebSockets (user might have multiple tabs)
const userConnections = new Map<string, Set<WebSocket>>();

redisSubscriber.on('error', (err) => console.log('Redis Subscriber Error', err));

async function main() {
    await redisSubscriber.connect();

    // Subscribe to Order Events
    await redisSubscriber.subscribe('events:order:status', (message) => {
        try {
            const event: OrderEvent = JSON.parse(message);
            const { userId } = event.data;

            console.log(`Received event for user ${userId}:`, event.data.status);

            const connections = userConnections.get(userId);
            if (connections) {
                connections.forEach(ws => {
                    if (ws.readyState === WebSocket.OPEN) {
                        ws.send(JSON.stringify(event));
                    }
                });
            }
        } catch (e) {
            console.error('Error processing Redis message', e);
        }
    });

    console.log(`Event Service running on port ${PORT}`);
}

wss.on('connection', (ws, req) => {
    // Extract token from query string
    const url = new URL(req.url || '', `http://localhost:${PORT}`);
    const token = url.searchParams.get('token');

    if (!token) {
        ws.close(1008, 'Token required');
        return;
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as { id: number, email: string };
        const userId = decoded.id.toString();

        if (!userConnections.has(userId)) {
            userConnections.set(userId, new Set());
        }
        userConnections.get(userId)!.add(ws);

        console.log(`User ${userId} connected`);

        ws.send(JSON.stringify({ type: 'connection_ack', data: { status: 'connected', userId } }));

        ws.on('close', () => {
            const connections = userConnections.get(userId);
            if (connections) {
                connections.delete(ws);
                if (connections.size === 0) {
                    userConnections.delete(userId);
                }
            }
            console.log(`User ${userId} disconnected`);
        });

    } catch (e) {
        ws.close(1008, 'Invalid token');
    }
});

main();
