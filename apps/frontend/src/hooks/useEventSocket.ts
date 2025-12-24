
import { useEffect, useRef, useState } from 'react';

export function useEventSocket() {
    const [status, setStatus] = useState('disconnected');
    const [messages, setMessages] = useState<any[]>([]);
    const wsRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) return;

        const ws = new WebSocket(`ws://localhost:3002?token=${token}`);
        wsRef.current = ws;

        ws.onopen = () => {
            setStatus('connected');
            console.log('Connected to Event Service');
        };

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            console.log('Event received:', data);
            setMessages(prev => [data, ...prev]);
        };

        ws.onclose = () => {
            setStatus('disconnected');
            console.log('Disconnected from Event Service');
        };

        return () => {
            ws.close();
        };
    }, []);

    return { status, messages, ws: wsRef.current };
}
