
"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';

export default function RegisterPage() {
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        binanceApiKey: '',
        binanceSecretKey: ''
    });
    const router = useRouter();
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await api.post('/auth/register', formData);
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            router.push('/trade');
        } catch (err: any) {
            setError(err.response?.data?.error || 'Registration failed');
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-950 text-white">
            <div className="w-full max-w-md p-8 rounded-2xl bg-gray-900 border border-gray-800 shadow-xl">
                <h1 className="text-3xl font-bold mb-6 text-center bg-gradient-to-r from-green-400 to-blue-500 bg-clip-text text-transparent">Register</h1>
                {error && <div className="bg-red-500/10 border border-red-500 text-red-500 p-3 rounded mb-4">{error}</div>}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-gray-400">Email</label>
                        <input
                            type="email"
                            className="w-full bg-gray-950 border border-gray-800 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none"
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-gray-400">Password</label>
                        <input
                            type="password"
                            className="w-full bg-gray-950 border border-gray-800 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none"
                            value={formData.password}
                            onChange={e => setFormData({ ...formData, password: e.target.value })}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-gray-400">Binance Testnet API Key</label>
                        <input
                            type="text"
                            className="w-full bg-gray-950 border border-gray-800 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none"
                            value={formData.binanceApiKey}
                            onChange={e => setFormData({ ...formData, binanceApiKey: e.target.value })}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-gray-400">Binance Testnet Secret Key</label>
                        <input
                            type="password"
                            className="w-full bg-gray-950 border border-gray-800 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none"
                            value={formData.binanceSecretKey}
                            onChange={e => setFormData({ ...formData, binanceSecretKey: e.target.value })}
                            required
                        />
                    </div>
                    <button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded font-semibold transition-colors">
                        Create Account
                    </button>
                </form>
                <div className="mt-4 text-center text-sm text-gray-500">
                    Already have an account? <Link href="/login" className="text-green-400 hover:text-green-300">Login</Link>
                </div>
            </div>
        </div>
    );
}
