'use client';

import { format, addDays } from 'date-fns';

interface DateSelectorProps {
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  onStartTimeChange: (time: string) => void;
  onEndTimeChange: (time: string) => void;
}

// Генерируем список времени от 10:00 до 20:00 с шагом 30 минут
const generateTimeOptions = (): string[] => {
  const options: string[] = [];
  for (let hour = 10; hour <= 20; hour++) {
    options.push(`${hour.toString().padStart(2, '0')}:00`);
    if (hour < 20) {
      options.push(`${hour.toString().padStart(2, '0')}:30`);
    }
  }
  return options;
};

const timeOptions = generateTimeOptions();

export default function DateSelector({
  startDate,
  endDate,
  startTime,
  endTime,
  onStartDateChange,
  onEndDateChange,
  onStartTimeChange,
  onEndTimeChange,
}: DateSelectorProps) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const maxDate = format(addDays(new Date(), 365), 'yyyy-MM-dd');
  const minEndDate = startDate || today;

  return (
    <div className="space-y-4">
      {/* Даты */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Дата начала</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              onStartDateChange(e.target.value);
              if (e.target.value > endDate) {
                onEndDateChange('');
              }
            }}
            onKeyDown={(e) => {
              // Блокируем ручной ввод, разрешаем только выбор из календаря
              e.preventDefault();
              (e.target as HTMLInputElement).showPicker?.();
            }}
            min={today}
            max={maxDate}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent cursor-pointer"
            onClick={(e) => {
              // Открываем календарь при клике на поле
              (e.target as HTMLInputElement).showPicker?.();
            }}
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Дата окончания</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            onKeyDown={(e) => {
              if (startDate) {
                // Блокируем ручной ввод, разрешаем только выбор из календаря
                e.preventDefault();
                (e.target as HTMLInputElement).showPicker?.();
              }
            }}
            min={minEndDate}
            max={maxDate}
            disabled={!startDate}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed cursor-pointer"
            onClick={(e) => {
              if (startDate) {
                // Открываем календарь при клике на поле
                (e.target as HTMLInputElement).showPicker?.();
              }
            }}
          />
        </div>
      </div>

      {/* Время */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Время начала аренды</label>
          <select
            value={startTime}
            onChange={(e) => onStartTimeChange(e.target.value)}
            disabled={!startDate}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            {timeOptions.map((time) => (
              <option key={time} value={time}>
                {time}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Время завершения аренды</label>
          <select
            value={endTime}
            onChange={(e) => onEndTimeChange(e.target.value)}
            disabled={!endDate}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            {timeOptions.map((time) => (
              <option key={time} value={time}>
                {time}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
