import Database from 'better-sqlite3';
import path from 'path';
import { Branch, Equipment, Booking, BookingItem } from '@/types';

const dbPath = path.join(process.cwd(), 'data', 'ski-rental.db');
const db = new Database(dbPath);

// Включаем foreign keys
db.pragma('foreign_keys = ON');

// Создаем таблицы
db.exec(`
  CREATE TABLE IF NOT EXISTS branches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    location TEXT NOT NULL,
    phone TEXT NOT NULL,
    working_hours TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS equipment (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    branch_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    level TEXT NOT NULL,
    size TEXT,
    available INTEGER DEFAULT 1,
    price REAL,
    FOREIGN KEY (branch_id) REFERENCES branches(id)
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    branch_id INTEGER NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    total_days INTEGER NOT NULL,
    total_price REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_id) REFERENCES branches(id)
  );

  CREATE TABLE IF NOT EXISTS booking_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL,
    equipment_id INTEGER NOT NULL,
    equipment_type TEXT NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id)
  );
`);

// Функции для работы с филиалами
export const getBranches = (): Branch[] => {
  const stmt = db.prepare('SELECT * FROM branches');
  const rows = stmt.all() as any[];
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    address: row.address,
    location: row.location,
    phone: row.phone,
    workingHours: row.working_hours,
  }));
};

export const getBranchById = (id: number): Branch | null => {
  const stmt = db.prepare('SELECT * FROM branches WHERE id = ?');
  const row = stmt.get(id) as any;
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    location: row.location,
    phone: row.phone,
    workingHours: row.working_hours,
  };
};

// Функции для работы с оборудованием
export const getEquipment = (branchId?: number, type?: string, level?: string): Equipment[] => {
  let query = 'SELECT * FROM equipment WHERE available = 1';
  const params: any[] = [];

  if (branchId) {
    query += ' AND branch_id = ?';
    params.push(branchId);
  }
  if (type) {
    query += ' AND type = ?';
    params.push(type);
  }
  if (level) {
    query += ' AND level = ?';
    params.push(level);
  }

  const stmt = db.prepare(query);
  const rows = stmt.all(...params) as any[];
  return rows.map(row => ({
    id: row.id,
    branchId: row.branch_id,
    type: row.type as Equipment['type'],
    brand: row.brand,
    model: row.model,
    level: row.level as Equipment['level'],
    size: row.size,
    available: row.available === 1,
    price: row.price || undefined,
  }));
};

export const getEquipmentById = (id: number): Equipment | null => {
  const stmt = db.prepare('SELECT * FROM equipment WHERE id = ?');
  const row = stmt.get(id) as any;
  if (!row) return null;
  return {
    id: row.id,
    branchId: row.branch_id,
    type: row.type as Equipment['type'],
    brand: row.brand,
    model: row.model,
    level: row.level as Equipment['level'],
    size: row.size,
    available: row.available === 1,
    price: row.price || undefined,
  };
};

// Функции для работы с бронированиями
export const createBooking = (
  branchId: number,
  customerName: string,
  customerPhone: string,
  customerTelegram: string | undefined,
  startDate: string,
  endDate: string,
  totalDays: number,
  totalPrice: number,
  items: Array<{ equipmentId: number; equipmentType: string; price: number }>
): Booking => {
  const insertBooking = db.prepare(`
    INSERT INTO bookings (branch_id, customer_name, customer_phone, customer_email, start_date, end_date, total_days, total_price)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertItem = db.prepare(`
    INSERT INTO booking_items (booking_id, equipment_id, equipment_type, price)
    VALUES (?, ?, ?, ?)
  `);

  const transaction = db.transaction(() => {
    const result = insertBooking.run(
      branchId,
      customerName,
      customerPhone,
      customerTelegram || null,
      startDate,
      endDate,
      totalDays,
      totalPrice
    );

    const bookingId = result.lastInsertRowid as number;

    for (const item of items) {
      insertItem.run(bookingId, item.equipmentId, item.equipmentType, item.price);
    }

    return {
      id: bookingId,
      branchId,
      customerName,
      customerPhone,
      customerTelegram,
      startDate,
      endDate,
      totalDays,
      totalPrice,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
  });

  return transaction();
};

export const getBookingById = (id: number): Booking | null => {
  const stmt = db.prepare('SELECT * FROM bookings WHERE id = ?');
  const row = stmt.get(id) as any;
  if (!row) return null;
  return {
    id: row.id,
    branchId: row.branch_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerTelegram: row.customer_email, // Используем поле customer_email для хранения Telegram
    startDate: row.start_date,
    endDate: row.end_date,
    totalDays: row.total_days,
    totalPrice: row.total_price,
    status: row.status as Booking['status'],
    createdAt: row.created_at,
  };
};

// Инициализация данных
export const initData = () => {
  // Проверяем, есть ли уже данные
  const checkBranches = db.prepare('SELECT COUNT(*) as count FROM branches');
  const { count } = checkBranches.get() as { count: number };

  if (count === 0) {
    // Добавляем филиалы
    const insertBranch = db.prepare(`
      INSERT INTO branches (name, address, location, phone, working_hours)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertBranch.run('На "Бобровке"', 'Красноярск, ул. Свердловская 141а', 'Красноярск', '+7 (983) 507-02-74', '10:00 - 20:00');
    insertBranch.run('В Шерегеше', 'Шерегеш, ул. Спортивная 1', 'Шерегеш', '+7 (983) 507-02-74', '10:00 - 20:00');

    // Добавляем реальное оборудование из списка
    const insertEquipment = db.prepare(`
      INSERT INTO equipment (branch_id, type, brand, model, level, size, available, price)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Функция для добавления оборудования в оба филиала
    const addEquipmentToBothBranches = (type: string, brand: string, model: string, level: string, sizes: string[], price: number) => {
      sizes.forEach(size => {
        insertEquipment.run(1, type, brand, model, level, size, 1, price);
        insertEquipment.run(2, type, brand, model, level, size, 1, price);
      });
    };
    
    // Определяем цены для каждого типа оборудования (за день в рублях)
    const prices = {
      ski: {
        intermediate: 700,  // Любительский уровень
        advanced: 900,      // Продвинутый уровень
      },
      snowboard: {
        intermediate: 700,  // Любительский уровень
        advanced: 900,      // Продвинутый уровень
      },
      boots: 0,           // Ботинки (входят в комплект)
      poles: 0,           // Палки (входят в комплект или бесплатно)
      helmet: 300,        // Шлем
      suit: {
        intermediate: 700,  // Любительский уровень
        advanced: 900,      // Продвинутый уровень
      },
      goggles: 300,       // Очки
    };

    // 1. Горные лыжи
    // ЛЮБИТЕЛЬСКИЙ УРОВЕНЬ
    // Rossignol Experience - ростовки: 100, 110, 120, 130, 140, 150, 160, 170, 180
    addEquipmentToBothBranches('ski', 'Rossignol', 'Experience', 'intermediate', ['100', '110', '120', '130', '140', '150', '160', '170', '180'], prices.ski.intermediate);
    // Salomon XDR
    addEquipmentToBothBranches('ski', 'Salomon', 'XDR', 'intermediate', ['150', '160', '170', '180'], prices.ski.intermediate);
    // Atomic Cloud
    addEquipmentToBothBranches('ski', 'Atomic', 'Cloud', 'intermediate', ['150', '160', '170', '180'], prices.ski.intermediate);
    // K2 Konic
    addEquipmentToBothBranches('ski', 'K2', 'Konic', 'intermediate', ['150', '160', '170', '180'], prices.ski.intermediate);
    
    // ПРОДВИНУТЫЙ УРОВЕНЬ
    // Salomon Quest
    addEquipmentToBothBranches('ski', 'Salomon', 'Quest', 'advanced', ['150', '160', '170', '180'], prices.ski.advanced);
    // Atomic Vantage
    addEquipmentToBothBranches('ski', 'Atomic', 'Vantage', 'advanced', ['150', '160', '170', '180'], prices.ski.advanced);
    // K2 Disruption
    addEquipmentToBothBranches('ski', 'K2', 'Disruption', 'advanced', ['150', '160', '170', '180'], prices.ski.advanced);

    // 2. Сноуборды
    // ЛЮБИТЕЛЬСКИЙ УРОВЕНЬ
    // Burton Rental
    addEquipmentToBothBranches('snowboard', 'Burton', 'Rental', 'intermediate', ['110', '120', '130', '140', '145', '150', '155', '160', '165', '170', '175', '180'], prices.snowboard.intermediate);
    // Salomon Pulse
    addEquipmentToBothBranches('snowboard', 'Salomon', 'Pulse', 'intermediate', ['140', '145', '150', '155', '160', '165', '170', '175', '180'], prices.snowboard.intermediate);
    // Lib Tech Skate Banana
    addEquipmentToBothBranches('snowboard', 'Lib Tech', 'Skate Banana', 'intermediate', ['145', '150', '155', '160', '165', '170', '175', '180'], prices.snowboard.intermediate);
    // Ride Agenda
    addEquipmentToBothBranches('snowboard', 'Ride', 'Agenda', 'intermediate', ['145', '150', '155', '160', '165', '170', '175', '180'], prices.snowboard.intermediate);
    
    // ПРОДВИНУТЫЙ УРОВЕНЬ
    // Burton Custom Directional
    addEquipmentToBothBranches('snowboard', 'Burton', 'Custom Directional', 'advanced', ['110', '120', '130', '140', '145', '150', '155', '160', '165', '170', '175', '180'], prices.snowboard.advanced);
    // Salomon Sight
    addEquipmentToBothBranches('snowboard', 'Salomon', 'Sight', 'advanced', ['140', '145', '150', '155', '160', '165', '170', '175', '180'], prices.snowboard.advanced);
    // Lib Tech All-Mountain Series
    addEquipmentToBothBranches('snowboard', 'Lib Tech', 'All-Mountain Series', 'advanced', ['145', '150', '155', '160', '165', '170', '175', '180'], prices.snowboard.advanced);
    // Ride Warpig
    addEquipmentToBothBranches('snowboard', 'Ride', 'Warpig', 'advanced', ['145', '150', '155', '160', '165', '170', '175', '180'], prices.snowboard.advanced);

    // 3. Лыжные ботинки (размеры EU 36-48)
    const bootSizes = Array.from({ length: 13 }, (_, i) => (36 + i).toString());
    // ЛЮБИТЕЛЬСКИЙ УРОВЕНЬ
    addEquipmentToBothBranches('boots', 'Salomon', 'Rental Ski Boots', 'intermediate', bootSizes, prices.boots);
    addEquipmentToBothBranches('boots', 'Tecnica', 'Rental Series', 'intermediate', bootSizes, prices.boots);
    // ПРОДВИНУТЫЙ УРОВЕНЬ
    addEquipmentToBothBranches('boots', 'Nordica', 'Cruise / Rental Line', 'advanced', bootSizes, prices.boots);

    // 4. Сноубордические ботинки (размеры EU 36-48)
    // ЛЮБИТЕЛЬСКИЙ УРОВЕНЬ
    addEquipmentToBothBranches('boots', 'Burton', 'Rental / Moto', 'intermediate', bootSizes, prices.boots);
    addEquipmentToBothBranches('boots', 'ThirtyTwo', 'STW / Rental', 'intermediate', bootSizes, prices.boots);
    // ПРОДВИНУТЫЙ УРОВЕНЬ
    addEquipmentToBothBranches('boots', 'Vans', 'Hi-Standard', 'advanced', bootSizes, prices.boots);

    // 5. Лыжные палки (детские и взрослые - используем разные длины)
    const poleLengths = ['100', '110', '120', '130', '140', '150', '160', '170', '180'];
    // ЛЮБИТЕЛЬСКИЙ УРОВЕНЬ
    addEquipmentToBothBranches('poles', 'Leki', 'Rental Poles', 'intermediate', poleLengths, prices.poles);
    // ПРОДВИНУТЫЙ УРОВЕНЬ
    addEquipmentToBothBranches('poles', 'Komperdell', 'Rental Poles', 'advanced', poleLengths, prices.poles);

    // 6. Шлемы (размеры S, M, L, XL)
    const helmetSizes = ['S', 'M', 'L', 'XL'];
    // ЛЮБИТЕЛЬСКИЙ УРОВЕНЬ
    addEquipmentToBothBranches('helmet', 'Giro', 'Zone', 'intermediate', helmetSizes, prices.helmet);
    addEquipmentToBothBranches('helmet', 'Smith', 'Holt', 'intermediate', helmetSizes, prices.helmet);
    addEquipmentToBothBranches('helmet', 'POC', 'Obex', 'intermediate', helmetSizes, prices.helmet);
    addEquipmentToBothBranches('helmet', 'K2', 'Divers Helmet Series', 'intermediate', helmetSizes, prices.helmet);
    // ПРОДВИНУТЫЙ УРОВЕНЬ
    addEquipmentToBothBranches('helmet', 'Giro', 'Ratio', 'advanced', helmetSizes, prices.helmet);
    addEquipmentToBothBranches('helmet', 'Smith', 'Maze', 'advanced', helmetSizes, prices.helmet);
    addEquipmentToBothBranches('helmet', 'POC', 'Receptor', 'advanced', helmetSizes, prices.helmet);

    // 7. Очки (goggles) - универсальный размер
    // ЛЮБИТЕЛЬСКИЙ УРОВЕНЬ
    addEquipmentToBothBranches('goggles', 'Smith', 'I/O Series', 'intermediate', ['One Size'], prices.goggles);
    addEquipmentToBothBranches('goggles', 'Anon', 'M-Series', 'intermediate', ['One Size'], prices.goggles);
    // ПРОДВИНУТЫЙ УРОВЕНЬ
    addEquipmentToBothBranches('goggles', 'Oakley', 'Flight Deck', 'advanced', ['One Size'], prices.goggles);
    addEquipmentToBothBranches('goggles', 'Dragon', 'NFX / DX Series', 'advanced', ['One Size'], prices.goggles);

    // 8. Костюмы (размеры XS, S, M, L, XL)
    const suitSizes = ['XS', 'S', 'M', 'L', 'XL'];
    // ЛЮБИТЕЛЬСКИЙ УРОВЕНЬ
    addEquipmentToBothBranches('suit', 'Helly Hansen', 'Rental Ski Suit', 'intermediate', suitSizes, prices.suit.intermediate);
    addEquipmentToBothBranches('suit', 'Burton', 'Rental Outerwear Set', 'intermediate', suitSizes, prices.suit.intermediate);
    // ПРОДВИНУТЫЙ УРОВЕНЬ
    addEquipmentToBothBranches('suit', 'Columbia', 'Ski / Snowboard Suit', 'advanced', suitSizes, prices.suit.advanced);
    addEquipmentToBothBranches('suit', 'The North Face', 'Snow Suit', 'advanced', suitSizes, prices.suit.advanced);
  }
};

// Инициализируем данные при первом импорте
initData();

export default db;
