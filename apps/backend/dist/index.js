"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const redis_1 = require("redis");
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const middleware_1 = require("./middleware");
const app = (0, express_1.default)();
const prisma = new client_1.PrismaClient();
const redis = (0, redis_1.createClient)({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
redis.on('error', (err) => console.log('Redis Client Error', err));
redis.connect();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
const JWT_SECRET = process.env.JWT_SECRET || 'test_secret';
// Auth Routes
app.post('/auth/register', async (req, res) => {
    const { email, password, binanceApiKey, binanceSecretKey } = req.body;
    try {
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                binanceApiKey,
                binanceSecretKey
            }
        });
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email }, JWT_SECRET);
        res.json({ token, user: { id: user.id, email: user.email } });
    }
    catch (e) {
        res.status(400).json({ error: 'User already exists or processing failed' });
    }
});
app.post('/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
        return res.status(400).json({ error: 'User not found' });
    if (await bcrypt_1.default.compare(password, user.password)) {
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email }, JWT_SECRET);
        res.json({ token, user: { id: user.id, email: user.email } });
    }
    else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});
// Trading Routes
app.post('/api/trading/orders', middleware_1.authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const { symbol, side, type, quantity, price } = req.body;
    const orderId = crypto.randomUUID();
    const command = {
        type: 'ORDER_SUBMIT',
        data: {
            orderId,
            userId: userId.toString(),
            symbol,
            side,
            orderType: type,
            quantity: Number(quantity),
            price: price ? Number(price) : undefined,
            timestamp: new Date().toISOString()
        }
    };
    console.log('Publishing command:', command);
    await redis.publish('commands:order:submit', JSON.stringify(command));
    res.json({ orderId, status: 'PENDING' });
});
app.get('/api/trading/orders', middleware_1.authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const orders = await prisma.order.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: { events: true }
    });
    res.json(orders);
});
// Mock/Simplified positions endpoint
app.get('/api/trading/positions', middleware_1.authenticateToken, async (req, res) => {
    const userId = req.user.id;
    // In a real system, you'd aggregate filled orders.
    // Here we return a simple calculation or mock data based on recent filled orders for demonstration.
    const filledOrders = await prisma.order.findMany({
        where: { userId, status: 'FILLED' }
    });
    // Simple aggregation
    const positions = {};
    filledOrders.forEach(o => {
        if (!positions[o.symbol])
            positions[o.symbol] = { symbol: o.symbol, size: 0, pnl: 0 };
        if (o.side === 'BUY')
            positions[o.symbol].size += o.quantity;
        else
            positions[o.symbol].size -= o.quantity;
    });
    res.json(Object.values(positions));
});
const PORT = 3001;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
