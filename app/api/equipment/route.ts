import { NextResponse } from 'next/server';
import { getEquipment } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const branchId = searchParams.get('branchId');
    const type = searchParams.get('type');
    const level = searchParams.get('level');

    const equipment = await getEquipment(
      branchId ? parseInt(branchId) : undefined,
      type || undefined,
      level || undefined
    );

    return NextResponse.json(equipment);
  } catch (error) {
    console.error('Error fetching equipment:', error);
    return NextResponse.json(
      { error: 'Failed to fetch equipment' },
      { status: 500 }
    );
  }
}
