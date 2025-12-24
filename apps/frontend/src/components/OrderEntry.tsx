
"use client";
import { useState } from 'react';
import api from '@/lib/api';

interface OrderEntryProps {
    symbol: string;
}

export default function OrderEntry({ symbol }: OrderEntryProps) {
    const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
    const [type, setType] = useState<'MARKET' | 'LIMIT'>('MARKET');
    const [quantity, setQuantity] = useState('0.001');
    const [price, setPrice] = useState('40000');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post('/api/trading/orders', {
                symbol,
                side,
                type,
                quantity: parseFloat(quantity),
                price: type === 'LIMIT' ? parseFloat(price) : undefined
            });
            // Show toast or success UI (handled by event stream update ideally)
        } catch (err) {
            console.error(err);
            alert('Order failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-80 bg-gray-900/50 backdrop-blur-sm border-r border-gray-800 flex flex-col h-[calc(100vh-64px)] p-4">
            <h2 className="text-lg font-bold text-white mb-4">Place Order</h2>

            <div className="flex bg-gray-800 rounded-lg p-1 mb-6">
                <button
                    onClick={() => setSide('BUY')}
                    className={`flex-1 py-2 rounded-md font-semibold text-sm transition-all ${side === 'BUY' ? 'bg-green-500 text-white shadow-lg shadow-green-500/20' : 'text-gray-400 hover:text-white'}`}
                >
                    Buy
                </button>
                <button
                    onClick={() => setSide('SELL')}
                    className={`flex-1 py-2 rounded-md font-semibold text-sm transition-all ${side === 'SELL' ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' : 'text-gray-400 hover:text-white'}`}
                >
                    Sell
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 flex-1">
                <div>
                    <label className="text-xs text-gray-400 uppercase font-semibold mb-1 block">Type</label>
                    <select
                        value={type}
                        onChange={(e) => setType(e.target.value as any)}
                        className="w-full bg-gray-950 border border-gray-800 rounded p-2 text-white outline-none focus:border-blue-500 transition-colors"
                    >
                        <option value="MARKET">Market</option>
                        <option value="LIMIT">Limit</option>
                    </select>
                </div>

                {type === 'LIMIT' && (
                    <div>
                        <label className="text-xs text-gray-400 uppercase font-semibold mb-1 block">Price</label>
                        <div className="relative">
                            <input
                                type="number"
                                value={price}
                                onChange={e => setPrice(e.target.value)}
                                className="w-full bg-gray-950 border border-gray-800 rounded p-2 text-white outline-none focus:border-blue-500 transition-colors pr-12"
                            />
                            <span className="absolute right-3 top-2 text-gray-500 text-sm">USDT</span>
                        </div>
                    </div>
                )}

                <div>
                    <label className="text-xs text-gray-400 uppercase font-semibold mb-1 block">Amount</label>
                    <div className="relative">
                        <input
                            type="number"
                            step="0.00001"
                            value={quantity}
                            onChange={e => setQuantity(e.target.value)}
                            className="w-full bg-gray-950 border border-gray-800 rounded p-2 text-white outline-none focus:border-blue-500 transition-colors pr-12"
                        />
                        <span className="absolute right-3 top-2 text-gray-500 text-sm">{symbol.replace('USDT', '')}</span>
                    </div>
                </div>

                <div className="pt-4">
                    <div className="flex justify-between text-sm text-gray-400 mb-2">
                        <span>Available</span>
                        <span>0.00 USDT</span>
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-3 rounded-lg font-bold text-white shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] ${side === 'BUY'
                                ? 'bg-gradient-to-r from-green-500 to-emerald-600 shadow-green-500/20'
                                : 'bg-gradient-to-r from-red-500 to-rose-600 shadow-red-500/20'
                            }`}
                    >
                        {loading ? 'Processing...' : `${side} ${symbol.replace('USDT', '')}`}
                    </button>
                </div>
            </form>
        </div>
    );
}
