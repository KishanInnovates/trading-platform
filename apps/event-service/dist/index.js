"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const ws_1 = require("ws");
const redis_1 = require("redis");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const PORT = 3002;
const JWT_SECRET = process.env.JWT_SECRET || 'test_secret';
const wss = new ws_1.WebSocketServer({ port: PORT });
const redisSubscriber = (0, redis_1.createClient)({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
// Map userId -> Set of WebSockets (user might have multiple tabs)
const userConnections = new Map();
redisSubscriber.on('error', (err) => console.log('Redis Subscriber Error', err));
async function main() {
    await redisSubscriber.connect();
    // Subscribe to Order Events
    await redisSubscriber.subscribe('events:order:status', (message) => {
        try {
            const event = JSON.parse(message);
            const { userId } = event.data;
            console.log(`Received event for user ${userId}:`, event.data.status);
            const connections = userConnections.get(userId);
            if (connections) {
                connections.forEach(ws => {
                    if (ws.readyState === ws_1.WebSocket.OPEN) {
                        ws.send(JSON.stringify(event));
                    }
                });
            }
        }
        catch (e) {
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
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        const userId = decoded.id.toString();
        if (!userConnections.has(userId)) {
            userConnections.set(userId, new Set());
        }
        userConnections.get(userId).add(ws);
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
    }
    catch (e) {
        ws.close(1008, 'Invalid token');
    }
});
main();
