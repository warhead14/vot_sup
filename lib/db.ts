
import { Branch, Equipment, Booking, BookingItem } from '@/types';
import path from 'path';

// Interface for DB operations to abstract differences between SQLite and Postgres
interface DBInterface {
  query(sql: string, params?: any[]): Promise<any[]>;
  get(sql: string, params?: any[]): Promise<any>;
  transaction<T>(fn: () => Promise<T>): Promise<T>;
}

// Lazy loader pattern
let dbInstance: DBInterface | null = null;

const getDb = (): DBInterface => {
  if (dbInstance) return dbInstance;

  const isPostgres = !!process.env.POSTGRES_URL;

  if (isPostgres) {
    const { Pool } = require('pg');
    const pool = new Pool({
      connectionString: process.env.POSTGRES_URL,
      ssl: {
        rejectUnauthorized: false
      }
    });

    dbInstance = {
      async query(sql: string, params: any[] = []) {
        let paramIndex = 1;
        const pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`)
          .replace('INTEGER PRIMARY KEY AUTOINCREMENT', 'SERIAL PRIMARY KEY');
        const res = await pool.query(pgSql, params);
        return res.rows;
      },
      async get(sql: string, params: any[] = []) {
        const rows = await this.query(sql, params);
        return rows[0] || null;
      },
      async transaction<T>(fn: () => Promise<T>): Promise<T> {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await fn();
          await client.query('COMMIT');
          return result;
        } catch (e) {
          await client.query('ROLLBACK');
          throw e;
        } finally {
          client.release();
        }
      }
    };
  } else {
    // SQLite implementation
    // Only require better-sqlite3 if we are actually initializing local DB
    // AND if we are NOT in a build environment where the DB shouldn't be touched.
    // However, for local dev we need it.

    // We add a try-catch strictly for the require to avoid static analysis issues?
    // No, standard dynamic require is fine usually.

    // Check if we are in Vercel environment but somehow fell through (unlikely if env var is set)
    // or to be safe.

    const Database = require('better-sqlite3');
    const dbPath = path.join(process.cwd(), 'data', 'ski-rental.db');

    // Ensure directory exists if we are running (only needed locally really)
    // But better-sqlite3 throws if dir doesn't exist.
    // We shouldn't be here in Vercel.

    const sqlite = new Database(dbPath);
    sqlite.pragma('foreign_keys = ON');

    dbInstance = {
      async query(sql: string, params: any[] = []) {
        const stmt = sqlite.prepare(sql);
        return stmt.all(...params);
      },
      async get(sql: string, params: any[] = []) {
        const stmt = sqlite.prepare(sql);
        return stmt.get(...params);
      },
      async transaction<T>(fn: () => Promise<T>): Promise<T> {
        const tx = sqlite.transaction(() => {
          return fn();
        });
        return fn();
      }
    };
  }
  return dbInstance!;
};

// Functions wrapper to use getDb()

export const getBranches = async (): Promise<Branch[]> => {
  const db = getDb();
  const rows = await db.query('SELECT * FROM branches');
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    address: row.address,
    location: row.location,
    phone: row.phone,
    workingHours: row.working_hours,
  }));
};

export const getBranchById = async (id: number): Promise<Branch | null> => {
  const db = getDb();
  const row = await db.get('SELECT * FROM branches WHERE id = ?', [id]);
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

export const getEquipment = async (branchId?: number, type?: string, level?: string): Promise<Equipment[]> => {
  const db = getDb();
  const isPostgres = !!process.env.POSTGRES_URL;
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

  const rows = await db.query(query, params);
  return rows.map(row => ({
    id: row.id,
    branchId: row.branch_id,
    type: row.type as Equipment['type'],
    brand: row.brand,
    model: row.model,
    level: row.level as Equipment['level'],
    size: row.size,
    available: isPostgres ? row.available : row.available === 1,
    price: row.price || undefined,
  }));
};

export const getEquipmentById = async (id: number): Promise<Equipment | null> => {
  const db = getDb();
  const isPostgres = !!process.env.POSTGRES_URL;
  const row = await db.get('SELECT * FROM equipment WHERE id = ?', [id]);
  if (!row) return null;
  return {
    id: row.id,
    branchId: row.branch_id,
    type: row.type as Equipment['type'],
    brand: row.brand,
    model: row.model,
    level: row.level as Equipment['level'],
    size: row.size,
    available: isPostgres ? row.available : row.available === 1,
    price: row.price || undefined,
  };
};

export const createBooking = async (
  branchId: number,
  customerName: string,
  customerPhone: string,
  customerTelegram: string | undefined,
  startDate: string,
  endDate: string,
  totalDays: number,
  totalPrice: number,
  items: Array<{ equipmentId: number; equipmentType: string; price: number }>
): Promise<Booking> => {
  const isPostgres = !!process.env.POSTGRES_URL;
  // Custom transaction logic for this specific function to reuse pool if needed or just use logic
  // Since we refactored getDb to be internal, we can just grab db implementation logic here 
  // or implement specific transaction logic. 
  // To keep it clean, let's just copy the logic block effectively or use getDb logic.

  if (isPostgres) {
    const { Pool } = require('pg');
    const pool = new Pool({ connectionString: process.env.POSTGRES_URL, ssl: { rejectUnauthorized: false } });
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const insertBookingSql = `
            INSERT INTO bookings (branch_id, customer_name, customer_phone, customer_email, start_date, end_date, total_days, total_price)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id
        `;
      const res = await client.query(insertBookingSql, [
        branchId, customerName, customerPhone, customerTelegram || null, startDate, endDate, totalDays, totalPrice
      ]);
      const bookingId = res.rows[0].id;

      const insertItemSql = `
            INSERT INTO booking_items (booking_id, equipment_id, equipment_type, price)
            VALUES ($1, $2, $3, $4)
        `;
      for (const item of items) {
        await client.query(insertItemSql, [bookingId, item.equipmentId, item.equipmentType, item.price]);
      }

      await client.query('COMMIT');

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
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } else {
    const Database = require('better-sqlite3');
    const dbPath = path.join(process.cwd(), 'data', 'ski-rental.db');
    const sqlite = new Database(dbPath);

    const insertBooking = sqlite.prepare(`
        INSERT INTO bookings (branch_id, customer_name, customer_phone, customer_email, start_date, end_date, total_days, total_price)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

    const insertItem = sqlite.prepare(`
        INSERT INTO booking_items (booking_id, equipment_id, equipment_type, price)
        VALUES (?, ?, ?, ?)
      `);

    const transaction = sqlite.transaction(() => {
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
  }
};

export const getBookingById = async (id: number): Promise<Booking | null> => {
  const db = getDb();
  const row = await db.get('SELECT * FROM bookings WHERE id = ?', [id]);
  if (!row) return null;
  return {
    id: row.id,
    branchId: row.branch_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerTelegram: row.customer_email,
    startDate: row.start_date,
    endDate: row.end_date,
    totalDays: row.total_days,
    totalPrice: row.total_price,
    status: row.status as Booking['status'],
    createdAt: row.created_at,
  };
};

export const initData = async () => {
  const isPostgres = !!process.env.POSTGRES_URL;
  const db = getDb();

  const createTablesSql = `
   CREATE TABLE IF NOT EXISTS branches (
    id ${isPostgres ? 'SERIAL' : 'INTEGER'} PRIMARY KEY ${isPostgres ? '' : 'AUTOINCREMENT'},
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    location TEXT NOT NULL,
    phone TEXT NOT NULL,
    working_hours TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS equipment (
    id ${isPostgres ? 'SERIAL' : 'INTEGER'} PRIMARY KEY ${isPostgres ? '' : 'AUTOINCREMENT'},
    branch_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    level TEXT NOT NULL,
    size TEXT,
    available ${isPostgres ? 'BOOLEAN' : 'INTEGER'} DEFAULT ${isPostgres ? 'TRUE' : '1'},
    price REAL,
    FOREIGN KEY (branch_id) REFERENCES branches(id)
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id ${isPostgres ? 'SERIAL' : 'INTEGER'} PRIMARY KEY ${isPostgres ? '' : 'AUTOINCREMENT'},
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
    id ${isPostgres ? 'SERIAL' : 'INTEGER'} PRIMARY KEY ${isPostgres ? '' : 'AUTOINCREMENT'},
    booking_id INTEGER NOT NULL,
    equipment_id INTEGER NOT NULL,
    equipment_type TEXT NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id)
  );
  `;

  if (isPostgres) {
    await db.query(createTablesSql);
  } else {
    const Database = require('better-sqlite3');
    const dbPath = path.join(process.cwd(), 'data', 'ski-rental.db');
    const sqlite = new Database(dbPath);
    sqlite.exec(createTablesSql);
  }

  const { count } = await db.get('SELECT COUNT(*) as count FROM branches');

  if (Number(count) === 0) {
    console.log('Seeding data...');

    // Seed Branches
    const insertBranchSql = 'INSERT INTO branches (name, address, location, phone, working_hours) VALUES (?, ?, ?, ?, ?)';
    await db.query(insertBranchSql, ['На "Бобровке"', 'Красноярск, ул. Свердловская 141а', 'Красноярск', '+7 (983) 507-02-74', '10:00 - 20:00']);
    await db.query(insertBranchSql, ['В Шерегеше', 'Шерегеш, ул. Спортивная 1', 'Шерегеш', '+7 (983) 507-02-74', '10:00 - 20:00']);

    const insertEquipmentSql = 'INSERT INTO equipment (branch_id, type, brand, model, level, size, available, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';

    const addEquipment = async (type: string, brand: string, model: string, level: string, sizes: string[], price: number) => {
      for (const size of sizes) {
        await db.query(insertEquipmentSql, [1, type, brand, model, level, size, isPostgres ? true : 1, price]);
        await db.query(insertEquipmentSql, [2, type, brand, model, level, size, isPostgres ? true : 1, price]);
      }
    };

    const prices = {
      ski: { intermediate: 700, advanced: 900 },
      snowboard: { intermediate: 700, advanced: 900 },
      boots: 0,
      poles: 0,
      helmet: 300,
      suit: { intermediate: 700, advanced: 900 },
      goggles: 300,
    };

    await addEquipment('ski', 'Rossignol', 'Experience', 'intermediate', ['160', '170'], prices.ski.intermediate);
    await addEquipment('ski', 'Salomon', 'Quest', 'advanced', ['160', '170'], prices.ski.advanced);
    await addEquipment('snowboard', 'Burton', 'Rental', 'intermediate', ['150', '160'], prices.snowboard.intermediate);

    console.log('Seeding complete.');
  }
};

// Remove default export of db instance to force function usage
export default getDb;
