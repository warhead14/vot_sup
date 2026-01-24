import { NextResponse } from 'next/server';
import { initData } from '@/lib/db';

export async function GET() {
    try {
        await initData();
        return NextResponse.json({ message: 'Database initialized successfully' });
    } catch (error) {
        console.error('Database initialization failed:', error);
        return NextResponse.json(
            { error: 'Failed to initialize database', details: String(error) },
            { status: 500 }
        );
    }
}
