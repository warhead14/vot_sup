'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Equipment, CartItem, Branch } from '@/types';
import { formatDateShort, calculatePrice, calculateEquipmentPrice, calculateRentalDays } from '@/lib/pricing';
import { PRICE_CONFIG, HELMET_PRICES, SUIT_PRICES, ADVANCED_PRICES } from '@/lib/pricing';

export default function EquipmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const branchId = parseInt(searchParams.get('branchId') || '0');
  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';
  const startTime = searchParams.get('startTime') || '10:00';
  const endTime = searchParams.get('endTime') || '20:00';

  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [branch, setBranch] = useState<Branch | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  
  // Сохраняем параметры отдельно для каждого типа оборудования
  const [parameters, setParameters] = useState<Record<string, { height: string; weight: string; shoeSize: string; suitSize: string; gender: string }>>({
    ski: { height: '', weight: '', shoeSize: '', suitSize: '', gender: '' },
    snowboard: { height: '', weight: '', shoeSize: '', suitSize: '', gender: '' },
    suit: { height: '', weight: '', shoeSize: '', suitSize: '', gender: '' }
  });
  
  // Получаем текущие параметры для выбранного типа
  const currentParams = parameters[selectedType] || { height: '', weight: '', shoeSize: '', suitSize: '', gender: '' };
  const height = currentParams.height;
  const weight = currentParams.weight;
  const shoeSize = currentParams.shoeSize;
  const suitSize = currentParams.suitSize;
  const gender = currentParams.gender;
  
  const [needPoles, setNeedPoles] = useState<Record<number, boolean>>({});
  const [needHelmet, setNeedHelmet] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  // Функции для обновления параметров
  const setHeight = (value: string) => {
    setParameters(prev => ({
      ...prev,
      [selectedType]: { ...prev[selectedType] || { height: '', weight: '', shoeSize: '', suitSize: '', gender: '' }, height: value }
    }));
  };
  
  const setWeight = (value: string) => {
    setParameters(prev => ({
      ...prev,
      [selectedType]: { ...prev[selectedType] || { height: '', weight: '', shoeSize: '', suitSize: '', gender: '' }, weight: value }
    }));
  };
  
  const setShoeSize = (value: string) => {
    setParameters(prev => ({
      ...prev,
      [selectedType]: { ...prev[selectedType] || { height: '', weight: '', shoeSize: '', suitSize: '', gender: '' }, shoeSize: value }
    }));
  };
  
  const setSuitSize = (value: string) => {
    setParameters(prev => ({
      ...prev,
      [selectedType]: { ...prev[selectedType] || { height: '', weight: '', shoeSize: '', suitSize: '', gender: '' }, suitSize: value }
    }));
  };
  
  const setGender = (value: string) => {
    setParameters(prev => ({
      ...prev,
      [selectedType]: { ...prev[selectedType] || { height: '', weight: '', shoeSize: '', suitSize: '', gender: '' }, gender: value }
    }));
  };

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

    // Загружаем оборудование
    fetch(`/api/equipment?branchId=${branchId}`)
      .then(res => res.json())
      .then(data => {
        setEquipment(data);
        
        // Загружаем корзину из localStorage
        const savedCart = localStorage.getItem('cart');
        if (savedCart) {
          try {
            const cartItems = JSON.parse(savedCart);
            // Проверяем, что оборудование из корзины все еще доступно
            const validCart = cartItems.filter((item: CartItem) => 
              data.some((eq: Equipment) => eq.id === item.equipmentId && eq.available)
            );
            setCart(validCart);
            if (validCart.length !== cartItems.length) {
              localStorage.setItem('cart', JSON.stringify(validCart));
            }
          } catch (e) {
            console.error('Error loading cart:', e);
          }
        }
        
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching equipment:', err);
        setLoading(false);
      });
  }, [branchId, startDate, endDate, router]);

  // Генерируем опции для выпадающих списков
  const heightOptions = Array.from({ length: 51 }, (_, i) => 145 + i); // 145-195
  const weightOptions = Array.from({ length: 91 }, (_, i) => 40 + i); // 40-130
  const shoeSizeOptions = Array.from({ length: 12 }, (_, i) => 35 + i); // 35-46
  const suitSizeOptions = ['XS', 'S', 'M', 'L', 'XL']; // Размеры костюмов

  const filteredEquipment = useMemo(() => {
    return equipment.filter(item => {
      // Исключаем ботинки из отображаемого списка
      if (item.type === 'boots') return false;
      
      if (selectedType !== 'all' && item.type !== selectedType) return false;
      // Фильтр по уровню не применяется для костюмов
      if (selectedType !== 'suit' && selectedLevel !== 'all' && item.level !== selectedLevel) return false;
      
      // Для лыж и сноубордов применяем фильтры по росту, весу и размеру обуви
      if (item.type === 'ski' || item.type === 'snowboard') {
        if (height && item.size) {
          // Размер в БД хранится как длина лыж/сноуборда
          const itemSize = parseInt(item.size);
          const selectedHeight = parseInt(height);
          // Лыжи и сноуборды должны быть на 5-15 см меньше роста
          // Размер должен быть в диапазоне: (рост - 15) <= размер <= (рост - 5)
          if (itemSize < selectedHeight - 15 || itemSize > selectedHeight - 5) {
            return false;
          }
        }
      }
      
      // Для ботинок применяем фильтр по размеру обуви
      if (item.type === 'boots' && shoeSize) {
        if (item.size !== shoeSize) return false;
      }
      
      // Для костюмов применяем фильтр по размеру
      if (item.type === 'suit' && suitSize) {
        if (item.size !== suitSize) return false;
      }
      
      return true;
    });
  }, [equipment, selectedType, selectedLevel, height, shoeSize, suitSize]);

  const addToCart = (item: Equipment) => {
    // Для лыж и сноубордов добавляем комплект (лыжи/сноуборд + ботинки)
    if (item.type === 'ski' || item.type === 'snowboard') {
      // Ищем подходящие ботинки
      const boots = equipment.find(
        e => e.type === 'boots' && e.level === item.level && e.available
      );

      if (boots) {
        // Используем цену из базы данных (цена за день в будни)
        const basePrice = item.price || 0;
        // Рассчитываем цену с учетом будней/выходных по фактическим суткам
        const totalPrice = calculateEquipmentPrice(startDate, endDate, startTime, endTime, basePrice, item.level, item.type);
        
        setCart(prev => {
          const newCart = [
            ...prev,
            { equipmentId: item.id, equipmentType: item.type, equipment: item, price: totalPrice },
            { equipmentId: boots.id, equipmentType: 'boots', equipment: boots, price: 0 },
          ];
          
          // Если выбраны палки для лыж, добавляем их
          if (item.type === 'ski' && needPoles[item.id]) {
            const poles = equipment.find(
              e => e.type === 'poles' && e.level === item.level && e.available
            );
            if (poles) {
              newCart.push({ equipmentId: poles.id, equipmentType: 'poles', equipment: poles, price: 0 });
            }
          }
          
          // Если выбран шлем для лыж или сноуборда, добавляем его
          if (needHelmet[item.id]) {
            const helmet = equipment.find(
              e => e.type === 'helmet' && e.level === item.level && e.available
            );
            if (helmet) {
              // Рассчитываем цену шлема с учетом будней/выходных по фактическим суткам
              const helmetBasePrice = helmet.price || HELMET_PRICES.weekday;
              const helmetTotalPrice = calculateEquipmentPrice(startDate, endDate, startTime, endTime, helmetBasePrice, helmet.level, 'helmet');
              newCart.push({ equipmentId: helmet.id, equipmentType: 'helmet', equipment: helmet, price: helmetTotalPrice });
            }
          }
          
          localStorage.setItem('cart', JSON.stringify(newCart));
          return newCart;
        });
      }
    } else {
      // Используем цену из базы данных (цена за день в будни)
      // Если цены нет в базе, используем fallback
      let basePrice = item.price || 0;
      if (!basePrice && item.type === 'helmet') {
        basePrice = HELMET_PRICES.weekday;
      } else if (!basePrice && item.type === 'suit') {
        basePrice = SUIT_PRICES.weekday;
      }
      
      // Рассчитываем цену с учетом будней/выходных по фактическим суткам
      const totalPrice = calculateEquipmentPrice(startDate, endDate, startTime, endTime, basePrice, item.level, item.type);
      
      setCart(prev => {
        const newCart = [
          ...prev,
          { equipmentId: item.id, equipmentType: item.type, equipment: item, price: totalPrice },
        ];
        localStorage.setItem('cart', JSON.stringify(newCart));
        return newCart;
      });
    }
  };

  const updateHelmetInCart = (equipmentId: number, addHelmet: boolean) => {
    setCart(prev => {
      const mainItem = prev.find(i => i.equipmentId === equipmentId);
      if (!mainItem || (mainItem.equipmentType !== 'ski' && mainItem.equipmentType !== 'snowboard')) {
        return prev;
      }

      // Находим шлем в корзине для этого товара
      const existingHelmet = prev.find(i => 
        i.equipmentType === 'helmet' && 
        i.equipment.brand === mainItem.equipment.brand &&
        i.equipment.level === mainItem.equipment.level
      );

      let newCart = [...prev];

      if (addHelmet && !existingHelmet) {
        // Добавляем шлем
        const helmet = equipment.find(
          e => e.type === 'helmet' && e.level === mainItem.equipment.level && e.available
        );
        if (helmet) {
          const helmetBasePrice = helmet.price || HELMET_PRICES.weekday;
          const helmetTotalPrice = calculateEquipmentPrice(startDate, endDate, startTime, endTime, helmetBasePrice, helmet.level, 'helmet');
          newCart.push({ equipmentId: helmet.id, equipmentType: 'helmet', equipment: helmet, price: helmetTotalPrice });
        }
      } else if (!addHelmet && existingHelmet) {
        // Удаляем шлем
        newCart = newCart.filter(i => i.equipmentId !== existingHelmet.equipmentId);
      }

      localStorage.setItem('cart', JSON.stringify(newCart));
      return newCart;
    });
  };

  const removeFromCart = (equipmentId: number) => {
    setCart(prev => {
      const item = prev.find(i => i.equipmentId === equipmentId);
      // Если удаляем лыжи/сноуборд, удаляем и ботинки, и палки, и шлем
      let newCart;
      if (item && (item.equipmentType === 'ski' || item.equipmentType === 'snowboard')) {
        newCart = prev.filter(i => 
          i.equipmentId !== equipmentId && 
          !(i.equipmentType === 'boots' && i.equipment.id === item.equipment.id) &&
          !(i.equipmentType === 'poles' && i.equipment.id === item.equipment.id) &&
          !(i.equipmentType === 'helmet' && i.equipment.id === item.equipment.id)
        );
        // Сбрасываем выбор палок и шлема
        setNeedPoles(prev => {
          const newPoles = { ...prev };
          delete newPoles[equipmentId];
          return newPoles;
        });
        setNeedHelmet(prev => {
          const newHelmet = { ...prev };
          delete newHelmet[equipmentId];
          return newHelmet;
        });
      } else {
        newCart = prev.filter(i => i.equipmentId !== equipmentId);
      }
      localStorage.setItem('cart', JSON.stringify(newCart));
      return newCart;
    });
  };

  const getDays = () => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  };

  const getTotalPrice = () => {
    if (cart.length === 0) return 0;
    // Суммируем цены из корзины (цена уже рассчитана за весь период аренды)
    return cart.reduce((total, item) => {
      return total + item.price;
    }, 0);
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    // Сохраняем корзину в localStorage перед переходом
    localStorage.setItem('cart', JSON.stringify(cart));
    router.push(`/checkout?branchId=${branchId}&startDate=${startDate}&endDate=${endDate}&startTime=${startTime}&endTime=${endTime}`);
  };

  const handleClearCart = () => {
    setCart([]);
    setNeedPoles({});
    setNeedHelmet({});
    localStorage.removeItem('cart');
  };

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      // Получаем первую видимую карточку
      const cards = container.querySelectorAll('[data-card-item]');
      if (cards.length === 0) return;
      
      let targetCard: Element | null = null;
      const containerLeft = container.scrollLeft;
      
      // Находим первую полностью видимую карточку
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i] as HTMLElement;
        const cardLeft = card.offsetLeft - container.offsetLeft;
        const cardRight = cardLeft + card.offsetWidth;
        
        // Если карточка полностью видна или частично видна слева
        if (cardLeft >= containerLeft - 10) {
          // Ищем предыдущую карточку
          if (i > 0) {
            targetCard = cards[i - 1];
          } else {
            targetCard = cards[0];
          }
          break;
        }
      }
      
      if (targetCard) {
        (targetCard as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
      }
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      // Получаем все карточки
      const cards = container.querySelectorAll('[data-card-item]');
      if (cards.length === 0) return;
      
      let targetCard: Element | null = null;
      const containerLeft = container.scrollLeft;
      const containerWidth = container.offsetWidth;
      
      // Находим последнюю видимую карточку
      for (let i = cards.length - 1; i >= 0; i--) {
        const card = cards[i] as HTMLElement;
        const cardLeft = card.offsetLeft - container.offsetLeft;
        const cardRight = cardLeft + card.offsetWidth;
        
        // Если карточка видна (даже частично)
        if (cardRight <= containerLeft + containerWidth + 10) {
          // Ищем следующую карточку
          if (i < cards.length - 1) {
            targetCard = cards[i + 1];
          } else {
            targetCard = cards[i];
          }
          break;
        }
      }
      
      if (targetCard) {
        (targetCard as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
      }
    }
  };

  const typeLabels: Record<string, string> = {
    all: 'Все типы',
    ski: 'Горные лыжи',
    snowboard: 'Сноуборды',
    boots: 'Ботинки',
    poles: 'Палки',
    helmet: 'Шлемы',
    suit: 'Костюмы',
    goggles: 'Очки',
  };

  // Labels для отображения на кнопках
  const typeButtonLabels: Record<string, string> = {
    ski: 'Горные Лыжи + Ботинки',
    snowboard: 'Сноуборд + Ботинки',
    boots: 'Ботинки',
    helmet: 'Шлемы',
    suit: 'Костюмы',
  };

  const levelLabels: Record<string, string> = {
    all: 'Все уровни',
    intermediate: 'Любительский',
    advanced: 'Продвинутый',
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      {/* Background Image with Overlay */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: 'url(/inventory.jpeg)',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-blue-900/75 via-blue-900/65 to-white/95"></div>
      </div>

      {/* Content */}
      <div className="relative z-10">
      <header className="bg-white/98 backdrop-blur-sm shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.push('/')}
              className="hover:opacity-80"
              style={{ color: 'rgba(168, 225, 255, 1)' }}
            >
              ← Назад
            </button>
            <h1 
              className="text-xl font-bold"
              style={{ 
                color: 'rgba(168, 226, 255, 1)',
                backgroundClip: 'unset',
                WebkitBackgroundClip: 'unset'
              }}
            >
              Вот Сап
            </h1>
            <div className="w-20"></div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Заголовок и информация о бронировании */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4 drop-shadow-lg">
            Выберите ваше оборудование
          </h1>
          {branch && (
            <p className="text-xl text-white/90 drop-shadow-md mb-6">
              {branch.id === 1 ? 'Зимний прокат' : branch.id === 2 ? 'Летний прокат' : branch.name} • {formatDateShort(startDate)} {startTime} - {formatDateShort(endDate)} {endTime}
            </p>
          )}
          
          {/* Баннер со скидкой */}
          <div className="bg-primary-600 text-white rounded-lg shadow-lg p-4 mb-8 inline-block">
            <p className="text-lg font-semibold">
              🎿 Катайтесь с полной уверенностью! Бронируйте онлайн!
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Filters and Equipment List */}
          <div className="lg:col-span-2">
            {/* Форма выбора оборудования в стиле Skiset */}
            <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Выберите ваше оборудование</h2>
              
              <div className="space-y-6">
                {/* Шаг 1: Тип оборудования */}
                <div>
                  <label className="block text-base font-semibold text-gray-900 mb-3">
                    1. Тип оборудования
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {Object.entries(typeLabels)
                      .filter(([value]) => value !== 'all' && value !== 'poles' && value !== 'helmet' && value !== 'boots' && value !== 'goggles')
                      .map(([value, label]) => (
                        <button
                          key={value}
                          onClick={() => {
                            setSelectedType(value);
                            // Параметры сохраняются автоматически для каждого типа
                          }}
                          className={`px-4 py-3 rounded-lg font-medium transition-all border-2 ${
                            selectedType === value
                              ? 'bg-primary-600 text-white border-primary-600 shadow-md'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-primary-400 hover:bg-primary-50'
                          }`}
                        >
                          {typeButtonLabels[value] || label}
                        </button>
                      ))}
                  </div>
                </div>

                {/* Шаг 2: Параметры для лыж и сноубордов */}
                {(selectedType === 'ski' || selectedType === 'snowboard') && (
                  <div className="pt-6 border-t border-gray-200">
                    <label className="block text-base font-semibold text-gray-900 mb-4">
                      2. Ваши параметры
                    </label>
                    
                    {/* Выбор пола */}
                    <div className="mb-4">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setGender('male')}
                          className={`px-4 py-2 rounded-lg font-medium transition-all border-2 ${
                            gender === 'male'
                              ? 'bg-primary-600 text-white border-primary-600 shadow-md'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-primary-400 hover:bg-primary-50'
                          }`}
                        >
                          Мужчина
                        </button>
                        <button
                          type="button"
                          onClick={() => setGender('female')}
                          className={`px-4 py-2 rounded-lg font-medium transition-all border-2 ${
                            gender === 'female'
                              ? 'bg-primary-600 text-white border-primary-600 shadow-md'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-primary-400 hover:bg-primary-50'
                          }`}
                        >
                          Женщина
                        </button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Рост (см)
                        </label>
                        <select
                          value={height}
                          onChange={(e) => setHeight(e.target.value)}
                          className="w-full p-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                        >
                          <option value="">Выберите рост</option>
                          {heightOptions.map(h => (
                            <option key={h} value={h.toString()}>{h} см</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Вес (кг)
                        </label>
                        <select
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          className="w-full p-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                        >
                          <option value="">Выберите вес</option>
                          {weightOptions.map(w => (
                            <option key={w} value={w.toString()}>{w} кг</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Размер обуви
                        </label>
                        <select
                          value={shoeSize}
                          onChange={(e) => setShoeSize(e.target.value)}
                          className="w-full p-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                        >
                          <option value="">Выберите размер</option>
                          {shoeSizeOptions.map(s => (
                            <option key={s} value={s.toString()}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Шаг 2: Параметры для костюмов */}
                {selectedType === 'suit' && (
                  <div className="pt-6 border-t border-gray-200">
                    <label className="block text-base font-semibold text-gray-900 mb-4">
                      2. Ваши параметры
                    </label>
                    
                    {/* Выбор пола */}
                    <div className="mb-4">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setGender('male')}
                          className={`px-4 py-2 rounded-lg font-medium transition-all border-2 ${
                            gender === 'male'
                              ? 'bg-primary-600 text-white border-primary-600 shadow-md'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-primary-400 hover:bg-primary-50'
                          }`}
                        >
                          Мужчина
                        </button>
                        <button
                          type="button"
                          onClick={() => setGender('female')}
                          className={`px-4 py-2 rounded-lg font-medium transition-all border-2 ${
                            gender === 'female'
                              ? 'bg-primary-600 text-white border-primary-600 shadow-md'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-primary-400 hover:bg-primary-50'
                          }`}
                        >
                          Женщина
                        </button>
                      </div>
                    </div>
                    
                    {/* Выбор размера */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Размер
                      </label>
                      <div className="max-w-xs">
                        <select
                          value={suitSize}
                          onChange={(e) => setSuitSize(e.target.value)}
                          className="w-full p-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                        >
                          <option value="">Выберите размер</option>
                          {suitSizeOptions.map(size => (
                            <option key={size} value={size}>{size}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Шаг 3: Уровень (только для лыж и сноубордов) */}
                {selectedType !== 'suit' && (
                  <div className="pt-6 border-t border-gray-200">
                    <label className="block text-base font-semibold text-gray-900 mb-3">
                      {selectedType === 'ski' || selectedType === 'snowboard' ? '3. ' : '2. '}Уровень катания
                    </label>
                    <div className="flex flex-wrap gap-3">
                      {Object.entries(levelLabels).map(([value, label]) => (
                        <button
                          key={value}
                          onClick={() => setSelectedLevel(value)}
                          className={`px-6 py-3 rounded-lg font-medium transition-all border-2 ${
                            selectedLevel === value
                              ? 'bg-primary-600 text-white border-primary-600 shadow-md'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-primary-400 hover:bg-primary-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Список доступного оборудования */}
            {filteredEquipment.length > 0 && (
              <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-gray-900">Доступное оборудование</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={scrollLeft}
                      className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                      aria-label="Прокрутить влево"
                    >
                      <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <button
                      onClick={scrollRight}
                      className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                      aria-label="Прокрутить вправо"
                    >
                      <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div 
                  ref={scrollContainerRef}
                  className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100" 
                  style={{ scrollbarWidth: 'thin' }}
                >
                  {filteredEquipment.map(item => {
                    const inCart = cart.some(c => c.equipmentId === item.id);
                    return (
                      <div
                        key={item.id}
                        data-card-item
                        className="border-2 border-gray-200 rounded-lg p-3 hover:border-primary-400 transition-colors min-w-[200px] max-w-[200px] flex-shrink-0 flex flex-col"
                      >
                        <div className="flex-1">
                          <div className="mb-2">
                            <h4 className="font-semibold text-gray-900 text-base leading-tight">
                              {item.brand} {item.model}
                            </h4>
                            <p className="text-sm text-gray-600 mt-1">
                              {typeLabels[item.type]}
                              {item.type !== 'suit' && ` • ${levelLabels[item.level]}`}
                              {item.size && ` • ${item.size}`}
                            </p>
                          </div>
                          {/* Чекбоксы для дополнительного оборудования */}
                          {(item.type === 'ski' || item.type === 'snowboard') && (
                            <div className="mt-2 space-y-1.5">
                              {item.type === 'ski' && (
                                <label className="flex items-center cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={needPoles[item.id] || false}
                                    onChange={(e) => {
                                      setNeedPoles(prev => ({
                                        ...prev,
                                        [item.id]: e.target.checked
                                      }));
                                    }}
                                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                                  />
                                  <span className="ml-2 text-sm text-gray-700">Палки</span>
                                </label>
                              )}
                              <label className="flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={needHelmet[item.id] || false}
                                  onChange={(e) => {
                                    const isChecked = e.target.checked;
                                    setNeedHelmet(prev => ({
                                      ...prev,
                                      [item.id]: isChecked
                                    }));
                                    // Если товар уже в корзине, обновляем корзину сразу
                                    if (cart.some(c => c.equipmentId === item.id)) {
                                      updateHelmetInCart(item.id, isChecked);
                                    }
                                  }}
                                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                                />
                                <span className="ml-2 text-sm text-gray-700">Шлем</span>
                              </label>
                            </div>
                          )}
                          {/* Цены для будних и выходных дней */}
                          {item.price !== undefined && item.price > 0 && (() => {
                            // Определяем цены для будних и выходных дней
                            let weekdayPrice = item.price;
                            let weekendPrice = item.price;
                            
                            if (item.type === 'helmet') {
                              weekdayPrice = HELMET_PRICES.weekday;
                              weekendPrice = HELMET_PRICES.weekend;
                            } else if (item.type === 'suit') {
                              weekdayPrice = SUIT_PRICES.weekday;
                              weekendPrice = SUIT_PRICES.weekend;
                            } else if (item.type === 'ski' || item.type === 'snowboard') {
                              if (item.level === 'advanced') {
                                weekdayPrice = ADVANCED_PRICES.weekday;
                                weekendPrice = ADVANCED_PRICES.weekend;
                              } else {
                                weekdayPrice = PRICE_CONFIG.weekday;
                                weekendPrice = PRICE_CONFIG.weekend;
                              }
                            }
                            
                            // Если выбран шлем, добавляем его цену
                            const helmetWeekdayPrice = needHelmet[item.id] ? HELMET_PRICES.weekday : 0;
                            const helmetWeekendPrice = needHelmet[item.id] ? HELMET_PRICES.weekend : 0;
                            
                            return (
                              <div className="mt-2 pt-2 border-t border-gray-200">
                                <div className="text-sm text-gray-600">
                                  <div className="font-medium">Будни: <span className="font-bold text-primary-600">{(weekdayPrice + helmetWeekdayPrice).toLocaleString('ru-RU')} ₽</span></div>
                                  <div className="font-medium mt-0.5">Выходные: <span className="font-bold text-primary-600">{(weekendPrice + helmetWeekendPrice).toLocaleString('ru-RU')} ₽</span></div>
                                </div>
                                <div className="text-xs text-gray-500 mt-0.5">за сутки</div>
                                {needHelmet[item.id] && (
                                  <div className="text-xs text-green-600 mt-0.5">+ шлем</div>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                        <button
                          onClick={() => inCart ? removeFromCart(item.id) : addToCart(item)}
                          className={`mt-3 w-full px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                            inCart
                              ? 'bg-red-100 text-red-700 hover:bg-red-200 border-2 border-red-300'
                              : 'bg-primary-600 text-white hover:bg-primary-700 border-2 border-primary-600'
                          }`}
                        >
                          {inCart ? 'Удалить' : 'В корзину'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {filteredEquipment.length === 0 && selectedType !== 'all' && (
              <div className="bg-white rounded-lg shadow-lg p-8 text-center">
                <p className="text-gray-500 text-lg">
                  {selectedType === 'ski' || selectedType === 'snowboard' 
                    ? 'Выберите параметры выше, чтобы увидеть доступное оборудование'
                    : 'Оборудование не найдено. Попробуйте изменить фильтры.'}
                </p>
              </div>
            )}

          </div>

          {/* Cart */}
          <div className="lg:col-span-1 sticky top-4 self-start">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Корзина</h3>
              {cart.length === 0 ? (
                <p className="text-gray-500 text-sm">Корзина пуста</p>
              ) : (
                <>
                  <div className="space-y-2 mb-4">
                    {cart.map((item, index) => {
                      // Рассчитываем количество будних и выходных суток только для платных товаров
                      let calculationText = '';
                      if (item.price > 0) {
                        const rentalDays = calculateRentalDays(startDate, endDate, startTime, endTime);
                        const daysText = [];
                        if (rentalDays.weekday > 0) {
                          const weekdayWord = rentalDays.weekday === 1 ? 'будний' : 'будних';
                          daysText.push(`${rentalDays.weekday} ${weekdayWord}`);
                        }
                        if (rentalDays.weekend > 0) {
                          const weekendWord = rentalDays.weekend === 1 ? 'выходной' : 'выходных';
                          daysText.push(`${rentalDays.weekend} ${weekendWord}`);
                        }
                        calculationText = daysText.join(' + ');
                      }
                      
                      return (
                        <div key={index} className="text-sm">
                          <div className="flex justify-between items-start">
                            <span className="text-gray-700">
                              {typeLabels[item.equipmentType]}
                            </span>
                            {item.price > 0 && (
                              <span className="text-gray-900 font-medium">
                                {item.price.toLocaleString('ru-RU')} ₽
                              </span>
                            )}
                          </div>
                          <div className="flex justify-between items-start mt-1">
                            <div className="text-xs text-gray-500">
                              {item.equipment.brand} {item.equipment.model}
                            </div>
                            {calculationText && (
                              <div className="text-xs text-gray-500">
                                {calculationText}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="border-t pt-4 mb-4">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Итого:</span>
                      <span>{getTotalPrice().toLocaleString('ru-RU')} ₽</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <button
                      onClick={handleCheckout}
                      className="w-full bg-primary-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-primary-700"
                    >
                      Оформить заказ
                    </button>
                    <button
                      onClick={handleClearCart}
                      className="w-full bg-gray-200 text-gray-700 py-2 px-6 rounded-lg font-medium hover:bg-gray-300"
                    >
                      Очистить корзину
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
