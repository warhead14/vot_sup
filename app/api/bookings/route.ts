import { NextResponse } from 'next/server';
import { createBooking, getBookingById } from '@/lib/db';

export const dynamic = 'force-dynamic';
import { z } from 'zod';

const bookingSchema = z.object({
  branchId: z.number(),
  customerName: z.string().min(1),
  customerPhone: z.string().min(1),
  customerTelegram: z.string().optional(),
  startDate: z.string(),
  endDate: z.string(),
  items: z.array(z.object({
    equipmentId: z.number(),
    equipmentType: z.string(),
    price: z.number(),
  })),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validated = bookingSchema.parse(body);

    // Calculate total days
    const start = new Date(validated.startDate);
    const end = new Date(validated.endDate);
    const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    if (totalDays < 1 || totalDays > 10) {
      return NextResponse.json(
        { error: 'Срок аренды должен быть от 1 до 10 дней' },
        { status: 400 }
      );
    }

    // Calculate total price - суммируем цены из items (уже рассчитаны с учетом будней/выходных)
    const totalPrice = validated.items.reduce((sum, item) => sum + item.price, 0);

    const booking = await createBooking(
      validated.branchId,
      validated.customerName,
      validated.customerPhone,
      validated.customerTelegram,
      validated.startDate,
      validated.endDate,
      totalDays,
      totalPrice,
      validated.items
    );

    return NextResponse.json(booking);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Error creating booking:', error);
    return NextResponse.json(
      { error: 'Failed to create booking' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      const booking = await getBookingById(parseInt(id));
      if (!booking) {
        return NextResponse.json(
          { error: 'Booking not found' },
          { status: 404 }
        );
      }
      return NextResponse.json(booking);
    }

    return NextResponse.json(
      { error: 'Booking ID is required' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error fetching booking:', error);
    return NextResponse.json(
      { error: 'Failed to fetch booking' },
      { status: 500 }
    );
  }
}
