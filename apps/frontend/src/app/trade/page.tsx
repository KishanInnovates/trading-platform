
"use client";
import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import OrderEntry from '@/components/OrderEntry';
import TradingChart from '@/components/TradingChart';
import PositionsTable from '@/components/PositionsTable';
import { useRouter } from 'next/navigation';

export default function TradePage() {
    const [symbol, setSymbol] = useState('BTCUSDT'); // Default
    const router = useRouter();

    useEffect(() => {
        // Simple auth check
        if (typeof window !== 'undefined' && !localStorage.getItem('token')) {
            router.push('/login');
        }
    }, []);

    return (
        <div className="min-h-screen bg-gray-950 text-gray-300 flex flex-col font-sans overflow-hidden">
            <Header />
            <main className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
                {/* Left Panel */}
                <div className="w-full md:w-80 border-r border-gray-800 bg-gray-900/30 flex flex-col z-20">
                    <div className="p-4 border-b border-gray-800">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Symbol</label>
                        <select
                            value={symbol}
                            onChange={e => setSymbol(e.target.value)}
                            className="w-full bg-gray-950 border border-gray-800 p-2 rounded text-white font-mono focus:border-blue-500 outline-none"
                        >
                            <option value="BTCUSDT">BTC/USDT</option>
                            <option value="ETHUSDT">ETH/USDT</option>
                            <option value="BNBUSDT">BNB/USDT</option>
                            <option value="SOLUSDT">SOL/USDT</option>
                        </select>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                        <OrderEntry symbol={symbol} />
                    </div>
                </div>

                {/* Right Panel */}
                <div className="flex-1 flex flex-col min-w-0 bg-gray-950 relative">
                    <div className="h-[60vh] border-b border-gray-800 relative w-full">
                        <TradingChart symbol={symbol} timeframe="1m" />

                        {/* Overlay Info */}
                        <div className="absolute top-4 left-4 z-10 pointer-events-none">
                            <div className="bg-gray-900/80 backdrop-blur px-4 py-2 rounded-lg border border-gray-800 flex items-center gap-4">
                                <div>
                                    <div className="text-lg font-bold text-white">{symbol}</div>
                                    <div className="text-xs text-gray-400">1m Interval</div>
                                </div>
                                <div className="h-8 w-px bg-gray-700"></div>
                                <div>
                                    <div className="text-sm font-medium text-green-500">Live Data</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 flex flex-col min-h-0 bg-gray-900/20">
                        <PositionsTable />
                    </div>
                </div>
            </main>
        </div>
    );
}
