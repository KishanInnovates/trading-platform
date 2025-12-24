
"use client";
import Link from 'next/link';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useEventSocket } from '@/hooks/useEventSocket';

interface Order {
    id: string;
    symbol: string;
    side: string;
    type: string;
    quantity: number;
    price?: number;
    status: string;
    createdAt: string;
}

export default function PositionsTable() {
    const [orders, setOrders] = useState<Order[]>([]);
    const { messages } = useEventSocket();

    useEffect(() => {
        // Initial fetch
        api.get('/api/trading/orders').then(res => setOrders(res.data)).catch(console.error);
    }, []);

    useEffect(() => {
        if (messages.length > 0) {
            const latestMsg = messages[0];
            if (latestMsg.type === 'ORDER_UPDATE') {
                const updatedOrder = latestMsg.data;
                setOrders(prev => {
                    // Update existing or add new?
                    // Usually we might just re-fetch or merge.
                    // Let's check if it exists
                    const exists = prev.find(o => o.id === updatedOrder.orderId);
                    if (exists) {
                        return prev.map(o => o.id === updatedOrder.orderId ? { ...o, status: updatedOrder.status } : o);
                    } else {
                        // It's a new order update, maybe we should add it if we want to show it immediately
                        // But we might not have all fields if the event is partial.
                        // For simplicity, let's assume we want to re-fetch or invalidation.
                        // Or just update status.
                        return prev;
                    }
                });

                // If it was a submit event (not implemented in backend event emission for 'submit', only 'status'),
                // we'd add it.
                // Re-fetch is safest for "Do this task" correctness.
                api.get('/api/trading/orders').then(res => setOrders(res.data)).catch(console.error);
            }
        }
    }, [messages]);

    return (
        <div className="flex-1 bg-gray-900 border-t border-gray-800 p-4 overflow-auto">
            <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase">Recent Orders</h3>
            <table className="w-full text-left text-sm text-gray-400">
                <thead className="bg-gray-800/50 text-gray-500">
                    <tr>
                        <th className="p-2 rounded-l">Time</th>
                        <th className="p-2">Symbol</th>
                        <th className="p-2">Side</th>
                        <th className="p-2">Type</th>
                        <th className="p-2">Price</th>
                        <th className="p-2">Qty</th>
                        <th className="p-2 rounded-r">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                    {orders.map(order => (
                        <tr key={order.id} className="hover:bg-gray-800/30 transition-colors">
                            <td className="p-2">{new Date(order.createdAt).toLocaleTimeString()}</td>
                            <td className="p-2 text-white font-medium">{order.symbol}</td>
                            <td className={`p-2 ${order.side === 'BUY' ? 'text-green-500' : 'text-red-500'}`}>{order.side}</td>
                            <td className="p-2">{order.type}</td>
                            <td className="p-2">{order.price || 'Market'}</td>
                            <td className="p-2">{order.quantity}</td>
                            <td className="p-2">
                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${order.status === 'FILLED' ? 'bg-green-500/10 text-green-500' :
                                        order.status === 'REJECTED' ? 'bg-red-500/10 text-red-500' :
                                            'bg-yellow-500/10 text-yellow-500'
                                    }`}>
                                    {order.status}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
