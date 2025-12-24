"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const redis_1 = require("redis");
const client_1 = require("@prisma/client");
const axios_1 = __importDefault(require("axios"));
const crypto_1 = __importDefault(require("crypto"));
const prisma = new client_1.PrismaClient();
const redisSubscriber = (0, redis_1.createClient)({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
const redisPublisher = (0, redis_1.createClient)({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
redisSubscriber.on('error', (err) => console.log('Redis Subscriber Error', err));
redisPublisher.on('error', (err) => console.log('Redis Publisher Error', err));
async function main() {
    await redisSubscriber.connect();
    await redisPublisher.connect();
    console.log('Execution Service Started');
    await redisSubscriber.subscribe('commands:order:submit', async (message) => {
        console.log('Received order command:', message);
        try {
            const command = JSON.parse(message);
            await processOrder(command);
        }
        catch (error) {
            console.error('Error processing order command:', error);
        }
    });
}
async function processOrder(command) {
    const { orderId, userId, symbol, side, orderType, quantity, price } = command.data;
    // 1. Fetch user API keys
    const user = await prisma.user.findUnique({
        where: { id: parseInt(userId) }
    });
    if (!user || !user.binanceApiKey || !user.binanceSecretKey) {
        console.error(`User ${userId} not found or missing API keys`);
        await updateOrderState(orderId, 'REJECTED');
        // TODO: Publish REJECTED event
        return;
    }
    // 2. Prepare Binance API Request
    const endpoint = 'https://testnet.binance.vision/api/v3/order';
    const timestamp = Date.now();
    let queryString = `symbol=${symbol}&side=${side}&type=${orderType}&quantity=${quantity}&timestamp=${timestamp}`;
    if (orderType === 'LIMIT') {
        queryString += `&timeInForce=GTC&price=${price}`;
    }
    const signature = crypto_1.default
        .createHmac('sha256', user.binanceSecretKey)
        .update(queryString)
        .digest('hex');
    const fullQueryString = `${queryString}&signature=${signature}`;
    try {
        console.log(`Sending order to Binance: ${queryString}`);
        // 3. Call Binance API
        const response = await axios_1.default.post(`${endpoint}?${fullQueryString}`, null, {
            headers: {
                'X-MBX-APIKEY': user.binanceApiKey
            }
        });
        console.log('Binance Response:', response.data);
        // 4. Update DB and Publish Event
        const status = response.data.status === 'FILLED' ? 'FILLED' : 'PARTIALLY_FILLED'; // Simplify for demo. Real status might be NEW or PARTIALLY_FILLED
        // Note: Market orders on testnet usually fill immediately. Limit orders might constitute NEW.
        // For this assignment, let's map Binance status to our status.
        // Binance statuses: NEW, PARTIALLY_FILLED, FILLED, CANCELED, PENDING_CANCEL, REJECTED, EXPIRED
        let ourStatus = 'PENDING';
        if (response.data.status === 'FILLED')
            ourStatus = 'FILLED';
        else if (response.data.status === 'NEW')
            ourStatus = 'PENDING'; // Just placed
        else if (response.data.status === 'PARTIALLY_FILLED')
            ourStatus = 'PARTIALLY_FILLED';
        else
            ourStatus = 'REJECTED';
        // Update DB
        await updateOrderState(orderId, ourStatus);
        // Publish Event
        const event = {
            type: 'ORDER_UPDATE',
            data: {
                orderId,
                userId,
                status: ourStatus,
                symbol,
                side,
                quantity, // In reality, use executedQty
                price: price, // In reality, use avgPrice
                timestamp: new Date().toISOString()
            }
        };
        if (response.data.executedQty) {
            event.data.quantity = parseFloat(response.data.executedQty);
        }
        if (response.data.cummulativeQuoteQty && response.data.executedQty > 0) {
            event.data.price = parseFloat(response.data.cummulativeQuoteQty) / parseFloat(response.data.executedQty);
        }
        await redisPublisher.publish('events:order:status', JSON.stringify(event));
        console.log('Published event:', event);
    }
    catch (error) {
        console.error('Binance API Error:', error.response?.data || error.message);
        await updateOrderState(orderId, 'REJECTED');
        const event = {
            type: 'ORDER_UPDATE',
            data: {
                orderId,
                userId,
                status: 'REJECTED',
                symbol,
                side,
                quantity,
                timestamp: new Date().toISOString()
            }
        };
        await redisPublisher.publish('events:order:status', JSON.stringify(event));
    }
}
async function updateOrderState(orderId, status) {
    try {
        await prisma.order.update({
            where: { id: orderId },
            data: {
                status: status,
                events: {
                    create: {
                        status: status
                    }
                }
            }
        });
    }
    catch (e) {
        console.error(`Failed to update order ${orderId} in DB`, e);
    }
}
main();
