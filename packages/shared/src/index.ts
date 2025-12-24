export type OrderSide = "BUY" | "SELL";
export type OrderType = "MARKET" | "LIMIT";
export type OrderStatus = "PENDING" | "FILLED" | "REJECTED" | "PARTIALLY_FILLED";

export interface User {
    id: number;
    email: string;
    binanceApiKey?: string;
    binanceSecretKey?: string;
}

export interface OrderCommand {
    type: "ORDER_SUBMIT";
    data: {
        orderId: string;
        userId: string;
        symbol: string;
        side: OrderSide;
        orderType: OrderType;
        quantity: number;
        price?: number; // Optional for Market orders
        timestamp: string;
    };
}

export interface OrderEvent {
    type: "ORDER_UPDATE";
    data: {
        orderId: string;
        userId: string;
        status: OrderStatus;
        symbol: string;
        side: OrderSide;
        quantity: number;
        price?: number;
        timestamp: string;
    };
}

export interface WebSocketMessage {
    type: "ORDER_UPDATE" | "connection_ack";
    data: any;
}
