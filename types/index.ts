export type EquipmentType = 'ski' | 'snowboard' | 'boots' | 'poles' | 'helmet' | 'suit' | 'goggles';
export type EquipmentLevel = 'intermediate' | 'advanced';
export type DayOfWeek = 'weekday' | 'weekend';

export interface Branch {
  id: number;
  name: string;
  address: string;
  location: string;
  phone: string;
  workingHours: string;
}

export interface Equipment {
  id: number;
  branchId: number;
  type: EquipmentType;
  brand: string;
  model: string;
  level: EquipmentLevel;
  size?: string;
  available: boolean;
  price?: number; // Цена за день в рублях
}

export interface Booking {
  id: number;
  branchId: number;
  customerName: string;
  customerPhone: string;
  customerTelegram?: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface BookingItem {
  id: number;
  bookingId: number;
  equipmentId: number;
  equipmentType: EquipmentType;
  price: number;
}

export interface CartItem {
  equipmentId: number;
  equipmentType: EquipmentType;
  equipment: Equipment;
  price: number;
}

export interface PriceConfig {
  weekday: number;
  weekend: number;
  helmet: number;
  suit: number;
}
