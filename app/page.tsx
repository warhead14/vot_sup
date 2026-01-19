'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import BranchSelector from '@/components/BranchSelector';
import DateSelector from '@/components/DateSelector';
import { Branch } from '@/types';

export default function Home() {
  const router = useRouter();
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [startTime, setStartTime] = useState<string>('10:00');
  const [endTime, setEndTime] = useState<string>('20:00');

  const handleContinue = () => {
    if (selectedBranch && startDate && endDate) {
      const params = new URLSearchParams({
        branchId: selectedBranch.id.toString(),
        startDate,
        endDate,
        startTime: startTime || '10:00',
        endTime: endTime || '20:00',
      });
      router.push(`/equipment?${params.toString()}`);
    }
  };

  return (
    <div className="min-h-screen relative">
      {/* Background Image with Overlay */}
      <div 
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: 'url(/mountains.jpg)',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-blue-900/60 via-blue-800/50 to-white/90"></div>
      </div>

      {/* Content */}
      <div className="relative z-10">
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-sm shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-primary-700">Вот Сап</h1>
            </div>
            <div className="text-sm text-gray-600">
              <a href="tel:+79835070274" className="hover:text-primary-600">
                +7 (983) 507-02-74
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-white mb-4 drop-shadow-lg">
            Зимний и летний прокат в Красноярске!
          </h2>
        </div>

        {/* Booking Form */}
        <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-lg p-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Какой прокат интересует?
              </label>
              <BranchSelector
                selectedBranch={selectedBranch}
                onSelect={setSelectedBranch}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Даты и время проката
              </label>
              <DateSelector
                startDate={startDate}
                endDate={endDate}
                startTime={startTime}
                endTime={endTime}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
                onStartTimeChange={setStartTime}
                onEndTimeChange={setEndTime}
              />
            </div>

            <button
              onClick={handleContinue}
              disabled={!selectedBranch || !startDate || !endDate}
              className="w-full bg-primary-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              Выбрать оборудование
            </button>
          </div>
        </div>

        {/* Features */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="text-center bg-white/90 backdrop-blur-sm rounded-lg p-6 shadow-lg">
            <div className="text-3xl mb-4">🏔️</div>
            <h3 className="font-semibold text-gray-900 mb-2">Рядом с подъемниками</h3>
            <p className="text-sm text-gray-600">
              2 магазина в шаговой доступности от склонов
            </p>
          </div>
          <div className="text-center bg-white/90 backdrop-blur-sm rounded-lg p-6 shadow-lg">
            <div className="text-3xl mb-4">🎿</div>
            <h3 className="font-semibold text-gray-900 mb-2">Экспертиза</h3>
            <p className="text-sm text-gray-600">
              Настоящие профессионалы гор помогут с выбором
            </p>
          </div>
          <div className="text-center bg-white/90 backdrop-blur-sm rounded-lg p-6 shadow-lg">
            <div className="text-3xl mb-4">✨</div>
            <h3 className="font-semibold text-gray-900 mb-2">Инновации</h3>
            <p className="text-sm text-gray-600">
              Последние новинки для лучшего оснащения
            </p>
          </div>
          <div className="text-center bg-white/90 backdrop-blur-sm rounded-lg p-6 shadow-lg">
            <div className="text-3xl mb-4">⭐</div>
            <h3 className="font-semibold text-gray-900 mb-2">Качество</h3>
            <p className="text-sm text-gray-600">
              Обслуживаемое оборудование для качественного опыта
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900/95 backdrop-blur-sm text-white mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="font-bold text-lg mb-4">Вот Сап</h3>
              <p className="text-gray-400 text-sm">
                Прокат горных лыж и сноубордов в Красноярске и Шерегеше
              </p>
            </div>
            <div>
              <h3 className="font-bold text-lg mb-4">Контакты</h3>
              <p className="text-gray-400 text-sm">
                Телефон: <a href="tel:+79835070274" className="hover:text-white">+7 (983) 507-02-74</a>
              </p>
              <p className="text-gray-400 text-sm mt-2">
                Адрес: Красноярск, ул. Свердловская 141а
              </p>
            </div>
            <div>
              <h3 className="font-bold text-lg mb-4">Часы работы</h3>
              <p className="text-gray-400 text-sm">10:00 - 20:00</p>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-800 text-center text-gray-400 text-sm">
            © 2024 Вот Сап. Все права защищены.
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
