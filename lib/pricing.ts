import { format, isWeekend, parseISO, eachDayOfInterval, getDay, addHours, isAfter, isBefore } from 'date-fns';
import { ru } from 'date-fns/locale';
import { PriceConfig, DayOfWeek } from '@/types';

export const PRICE_CONFIG: PriceConfig = {
  weekday: 700,      // Любительский уровень в будни
  weekend: 900,      // Любительский уровень в выходные
  helmet: 300,        // Шлем в будни
  suit: 700,          // Костюм в будни
};

// Цены для продвинутого уровня
export const ADVANCED_PRICES = {
  weekday: 900,       // Продвинутый уровень в будни
  weekend: 1100,      // Продвинутый уровень в выходные
};

// Цены для шлема
export const HELMET_PRICES = {
  weekday: 300,
  weekend: 400,
};

// Цены для костюма
export const SUIT_PRICES = {
  weekday: 700,
  weekend: 900,
};

export const getDayType = (date: Date): DayOfWeek => {
  return isWeekend(date) ? 'weekend' : 'weekday';
};

export const calculatePrice = (
  startDate: string,
  endDate: string,
  items: Array<{ type: string; price?: number }>
): number => {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const days = eachDayOfInterval({ start, end });

  let totalPrice = 0;

  for (const day of days) {
    const dayType = getDayType(day);
    const basePrice = dayType === 'weekend' ? PRICE_CONFIG.weekend : PRICE_CONFIG.weekday;

    for (const item of items) {
      if (item.type === 'helmet') {
        const helmetPrice = dayType === 'weekend' ? HELMET_PRICES.weekend : HELMET_PRICES.weekday;
        totalPrice += helmetPrice;
      } else if (item.type === 'suit') {
        const suitPrice = dayType === 'weekend' ? SUIT_PRICES.weekend : SUIT_PRICES.weekday;
        totalPrice += suitPrice;
      } else if (item.type === 'ski' || item.type === 'snowboard') {
        // Комплект лыжи/сноуборд + ботинки
        totalPrice += basePrice;
      }
      // Палки обычно идут в комплекте, не считаем отдельно
    }
  }

  return totalPrice;
};

// Функция для определения, будний или выходной день для сутки
// Сутки считается выходным, если:
// - Начинается в пятницу после 11:00 и заканчивается в субботу после 11:00
// - Начинается в субботу (всегда выходной)
// - Начинается в воскресенье (всегда выходной)
// Сутки считается будним, если:
// - Начинается в пятницу до 11:00 и заканчивается в субботу до 11:00
const isWeekendRental = (periodStart: Date, periodEnd: Date): boolean => {
  const startDay = getDay(periodStart); // 0 = воскресенье, 5 = пятница, 6 = суббота
  const endDay = getDay(periodEnd);
  const startHour = periodStart.getHours();
  const endHour = periodEnd.getHours();
  const startMinutes = periodStart.getMinutes();
  const endMinutes = periodEnd.getMinutes();
  
  const startTime = startHour * 60 + startMinutes; // время в минутах от начала дня
  const endTime = endHour * 60 + endMinutes;
  const cutoffTime = 11 * 60; // 11:00 в минутах (660 минут)
  
  // Если начало в пятницу до 11:00 и окончание в субботу до 11:00 - будний
  if (startDay === 5 && endDay === 6 && startTime < cutoffTime && endTime < cutoffTime) {
    return false;
  }
  
  // Если начало в пятницу после 11:00 и окончание в субботу после 11:00 - выходной
  if (startDay === 5 && endDay === 6 && startTime >= cutoffTime && endTime >= cutoffTime) {
    return true;
  }
  
  // Суббота (день 6) - всегда выходной, кроме случая выше
  if (startDay === 6) {
    return true;
  }
  
  // Воскресенье (день 0) - всегда выходной
  if (startDay === 0) {
    return true;
  }
  
  // Для остальных случаев определяем по дню недели начала сутки
  return isWeekend(periodStart);
};

// Функция для расчета цены оборудования с учетом будней/выходных по фактическим суткам
export const calculateEquipmentPrice = (
  startDate: string,
  endDate: string,
  startTime: string,
  endTime: string,
  basePrice: number, // Цена за сутки в будни
  level: 'intermediate' | 'advanced',
  type: 'ski' | 'snowboard' | 'suit' | 'helmet'
): number => {
  // Парсим даты и время
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);
  
  const start = parseISO(startDate);
  start.setHours(startHour, startMin, 0, 0);
  
  const end = parseISO(endDate);
  end.setHours(endHour, endMin, 0, 0);
  
  // Вычисляем общее время аренды в миллисекундах
  const totalMs = end.getTime() - start.getTime();
  const totalHours = totalMs / (1000 * 60 * 60);
  
  // Определяем количество суток (каждые 24 часа = 1 сутки)
  const days = Math.ceil(totalHours / 24);
  
  let totalPrice = 0;
  
  // Для каждой сутки определяем цену
  for (let i = 0; i < days; i++) {
    const periodStart = addHours(start, i * 24);
    const periodEnd = addHours(periodStart, 24);
    
    // Если это последняя сутки, используем фактическое время окончания
    const actualEnd = i === days - 1 ? end : (periodEnd.getTime() > end.getTime() ? end : periodEnd);
    
    // Определяем, будний или выходной день
    const isWeekend = isWeekendRental(periodStart, actualEnd);
    
    // Определяем цену для этой сутки
    let dayPrice = basePrice;
    
    if (type === 'helmet') {
      dayPrice = isWeekend ? HELMET_PRICES.weekend : HELMET_PRICES.weekday;
    } else if (type === 'suit') {
      dayPrice = isWeekend ? SUIT_PRICES.weekend : SUIT_PRICES.weekday;
    } else if (type === 'ski' || type === 'snowboard') {
      if (level === 'advanced') {
        dayPrice = isWeekend ? ADVANCED_PRICES.weekend : ADVANCED_PRICES.weekday;
      } else {
        dayPrice = isWeekend ? PRICE_CONFIG.weekend : PRICE_CONFIG.weekday;
      }
    }
    
    totalPrice += dayPrice;
  }
  
  return totalPrice;
};

// Функция для расчета количества будних и выходных суток
export const calculateRentalDays = (
  startDate: string,
  endDate: string,
  startTime: string,
  endTime: string
): { weekday: number; weekend: number } => {
  // Парсим даты и время
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);
  
  const start = parseISO(startDate);
  start.setHours(startHour, startMin, 0, 0);
  
  const end = parseISO(endDate);
  end.setHours(endHour, endMin, 0, 0);
  
  // Вычисляем общее время аренды в миллисекундах
  const totalMs = end.getTime() - start.getTime();
  const totalHours = totalMs / (1000 * 60 * 60);
  
  // Определяем количество суток (каждые 24 часа = 1 сутки)
  const days = Math.ceil(totalHours / 24);
  
  let weekdayCount = 0;
  let weekendCount = 0;
  
  // Для каждой сутки определяем тип (будний/выходной)
  for (let i = 0; i < days; i++) {
    const periodStart = addHours(start, i * 24);
    const periodEnd = addHours(periodStart, 24);
    
    // Если это последняя сутки, используем фактическое время окончания
    const actualEnd = i === days - 1 ? end : (periodEnd.getTime() > end.getTime() ? end : periodEnd);
    
    // Определяем, будний или выходной день
    const isWeekend = isWeekendRental(periodStart, actualEnd);
    
    if (isWeekend) {
      weekendCount++;
    } else {
      weekdayCount++;
    }
  }
  
  return { weekday: weekdayCount, weekend: weekendCount };
};

export const formatDate = (date: string): string => {
  return format(parseISO(date), 'd MMMM yyyy', { locale: ru });
};

export const formatDateShort = (date: string): string => {
  return format(parseISO(date), 'dd.MM.yyyy', { locale: ru });
};
