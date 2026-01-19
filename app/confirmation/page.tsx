'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Booking, Branch } from '@/types';
import { formatDateShort } from '@/lib/pricing';

export default function ConfirmationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookingId = searchParams.get('id');

  const [booking, setBooking] = useState<Booking | null>(null);
  const [branch, setBranch] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) {
      router.push('/');
      return;
    }

    async function loadData() {
      try {
        const bookingRes = await fetch(`/api/bookings?id=${bookingId}`);
        const bookingData = await bookingRes.json();
        setBooking(bookingData);

        const branchesRes = await fetch('/api/branches');
        const branchesData = await branchesRes.json();
        const found = branchesData.find((b: Branch) => b.id === bookingData.branchId);
        setBranch(found || null);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching data:', err);
        setLoading(false);
      }
    }

    loadData();
  }, [bookingId, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Загрузка...</div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Бронирование не найдено</p>
          <button
            onClick={() => router.push('/')}
            className="text-primary-600 hover:text-primary-700"
          >
            Вернуться на главную
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-gray-900">Вот Сап</h1>
            <button
              onClick={() => router.push('/')}
              className="text-primary-600 hover:text-primary-700"
            >
              На главную
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Бронирование подтверждено!
          </h2>
          <p className="text-gray-600 mb-8">
            Ваш заказ успешно оформлен. Мы свяжемся с вами для подтверждения.
          </p>

          <div className="bg-gray-50 rounded-lg p-6 text-left space-y-4 mb-6">
            <div>
              <span className="text-sm text-gray-500">Номер бронирования:</span>
              <p className="font-semibold text-gray-900">#{booking.id}</p>
            </div>

            {branch && (
              <div>
                <span className="text-sm text-gray-500">Филиал:</span>
                <p className="font-semibold text-gray-900">{branch.id === 1 ? 'Зимний прокат' : branch.id === 2 ? 'Летний прокат' : branch.name}</p>
                <p className="text-sm text-gray-600">{branch.address}</p>
                <p className="text-sm text-gray-600">Телефон: {branch.phone}</p>
              </div>
            )}

            <div>
              <span className="text-sm text-gray-500">Даты проката:</span>
              <p className="font-semibold text-gray-900">
                {formatDateShort(booking.startDate)} - {formatDateShort(booking.endDate)}
              </p>
              <p className="text-sm text-gray-600">
                Количество дней: {booking.totalDays}
              </p>
            </div>

            <div>
              <span className="text-sm text-gray-500">Контактные данные:</span>
              <p className="font-semibold text-gray-900">{booking.customerName}</p>
              <p className="text-sm text-gray-600">{booking.customerPhone}</p>
              {booking.customerTelegram && (
                <p className="text-sm text-gray-600">Telegram: {booking.customerTelegram}</p>
              )}
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Сумма к оплате:</span>
                <span className="text-2xl font-bold text-primary-600">
                  {booking.totalPrice.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-blue-800">
              <strong>Важно:</strong> Пожалуйста, сохраните номер бронирования. 
              При получении оборудования вам нужно будет назвать его и предъявить документ, удостоверяющий личность.
            </p>
          </div>

          <button
            onClick={() => router.push('/')}
            className="w-full bg-primary-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-primary-700"
          >
            Вернуться на главную
          </button>
        </div>
      </div>
    </div>
  );
}
