'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Branch, CartItem } from '@/types';
import { formatDateShort, calculatePrice } from '@/lib/pricing';

export default function CheckoutPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const branchId = parseInt(searchParams.get('branchId') || '0');
  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';
  const startTime = searchParams.get('startTime') || '10:00';
  const endTime = searchParams.get('endTime') || '20:00';

  const [branch, setBranch] = useState<Branch | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    customerTelegram: '',
  });

  useEffect(() => {
    if (!branchId || !startDate || !endDate) {
      router.push('/');
      return;
    }

    // Загружаем филиал
    fetch('/api/branches')
      .then(res => res.json())
      .then(data => {
        const found = data.find((b: Branch) => b.id === branchId);
        setBranch(found || null);
      });

    // Загружаем корзину из localStorage
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
    setLoading(false);
  }, [branchId, startDate, endDate, router]);

  const getTotalPrice = () => {
    if (cart.length === 0) return 0;
    // Суммируем цены из корзины (цены уже рассчитаны с учетом будней/выходных)
    return cart.reduce((total, item) => {
      return total + item.price;
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          branchId,
          customerName: formData.customerName,
          customerPhone: formData.customerPhone,
          customerTelegram: formData.customerTelegram || undefined,
          startDate,
          endDate,
          items: cart.map(item => ({
            equipmentId: item.equipmentId,
            equipmentType: item.equipmentType,
            price: item.price,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error('Ошибка при создании бронирования');
      }

      const booking = await response.json();
      
      // Очищаем корзину
      localStorage.removeItem('cart');
      
      // Переходим на страницу подтверждения
      router.push(`/confirmation?id=${booking.id}`);
    } catch (error) {
      console.error('Error creating booking:', error);
      alert('Произошла ошибка при оформлении заказа. Пожалуйста, попробуйте еще раз.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Загрузка...</div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Корзина пуста</p>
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
      <header className="bg-gray-900 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.back()}
              className="text-white hover:text-gray-300"
            >
              ← Назад
            </button>
            <h1 className="text-xl font-bold text-white">Вот Сап</h1>
            <div className="w-20"></div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-8">Оформление заказа</h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ФИО <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Иванов Иван Иванович"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Телефон <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="+7 (999) 123-45-67"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ник в Telegram
                </label>
                <input
                  type="text"
                  value={formData.customerTelegram}
                  onChange={(e) => setFormData({ ...formData, customerTelegram: e.target.value })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="@username"
                />
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Детали бронирования</h3>
                {branch && (
                  <p className="text-sm text-gray-600 mb-1">
                    <span className="font-medium">Филиал:</span> {branch.id === 1 ? 'Зимний прокат' : branch.id === 2 ? 'Летний прокат' : branch.name}
                  </p>
                )}
                <p className="text-sm text-gray-600 mb-1">
                  <span className="font-medium">Даты:</span> {formatDateShort(startDate)} {startTime} - {formatDateShort(endDate)} {endTime}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Количество дней:</span>{' '}
                  {Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1}
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                {submitting ? 'Оформление...' : 'Подтвердить заказ'}
              </button>
            </form>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-6 sticky top-4">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Ваш заказ</h3>
              <div className="space-y-2 mb-4">
                {cart.map((item, index) => (
                  <div key={index} className="text-sm border-b pb-2">
                    <div className="font-medium text-gray-900">
                      {item.equipment.brand} {item.equipment.model}
                    </div>
                    <div className="text-gray-600 text-xs mt-1">
                      {item.equipmentType === 'ski' ? 'Горные лыжи' :
                       item.equipmentType === 'snowboard' ? 'Сноуборд' :
                       item.equipmentType === 'boots' ? 'Ботинки' :
                       item.equipmentType === 'helmet' ? 'Шлем' :
                       item.equipmentType === 'suit' ? 'Костюм' :
                       item.equipmentType === 'poles' ? 'Палки' : item.equipmentType}
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between text-lg font-bold">
                  <span>Итого:</span>
                  <span>{getTotalPrice().toLocaleString('ru-RU')} ₽</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
