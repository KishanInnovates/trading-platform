
import Link from 'next/link';
import { LogOut, User, BarChart2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function Header() {
    const router = useRouter();

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/login');
    };

    return (
        <header className="h-16 border-b border-gray-800 bg-gray-900/50 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-50">
            <div className="flex items-center gap-2 text-blue-500">
                <BarChart2 className="w-8 h-8" />
                <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                    NovaTrade
                </span>
            </div>

            <div className="flex items-center gap-6">
                <div className="flex items-center gap-2 text-sm text-gray-400">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                    Testnet Active
                </div>
                <div className="h-6 w-px bg-gray-800"></div>
                <button onClick={handleLogout} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm font-medium">
                    <LogOut className="w-4 h-4" />
                    Logout
                </button>
            </div>
        </header>
    );
}
