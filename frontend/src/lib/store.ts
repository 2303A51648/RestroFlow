// Mock data store using localStorage

export interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "staff";
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  available: boolean;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  tableId: string;
  items: OrderItem[];
  status: "pending" | "paid" | "preparing" | "ready" | "served";
  total: number;
  paymentMethod?: "cash" | "card" | "upi";
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  contact: string;
  status: "active" | "inactive";
}

export interface Table {
  id: string;
  number: number;
  seats: number;
  status: "available" | "occupied" | "reserved";
}

const KEYS = {
  user: "rms_user",
  users: "rms_users",
  menu: "rms_menu",
  orders: "rms_orders",
  staff: "rms_staff",
  tables: "rms_tables",
} as const;

function get<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function set(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Seed data
const defaultMenu: MenuItem[] = [
  { id: "m1", name: "Margherita Pizza", price: 12.99, category: "Pizza", available: true },
  { id: "m2", name: "Pepperoni Pizza", price: 14.99, category: "Pizza", available: true },
  { id: "m3", name: "Caesar Salad", price: 8.99, category: "Salads", available: true },
  { id: "m4", name: "Grilled Salmon", price: 22.99, category: "Mains", available: true },
  { id: "m5", name: "Chicken Alfredo", price: 16.99, category: "Pasta", available: true },
  { id: "m6", name: "Tiramisu", price: 7.99, category: "Desserts", available: true },
  { id: "m7", name: "Garlic Bread", price: 5.99, category: "Starters", available: true },
  { id: "m8", name: "Lemonade", price: 3.99, category: "Beverages", available: true },
];

const defaultTables: Table[] = Array.from({ length: 12 }, (_, i) => ({
  id: `t${i + 1}`,
  number: i + 1,
  seats: [2, 4, 4, 6, 2, 4, 8, 2, 4, 6, 4, 2][i],
  status: "available" as const,
}));

const defaultStaff: StaffMember[] = [
  { id: "s1", name: "James Wilson", role: "Chef", contact: "555-0101", status: "active" },
  { id: "s2", name: "Maria Garcia", role: "Server", contact: "555-0102", status: "active" },
  { id: "s3", name: "David Kim", role: "Server", contact: "555-0103", status: "active" },
  { id: "s4", name: "Sarah Johnson", role: "Host", contact: "555-0104", status: "active" },
];

// Auth
export function getCurrentUser(): User | null {
  return get<User | null>(KEYS.user, null);
}

export function login(email: string, password: string): User | null {
  const users = get<Array<User & { password: string }>>(KEYS.users, []);
  const found = users.find(u => u.email === email && u.password === password);
  if (found) {
    const { password: _, ...user } = found;
    set(KEYS.user, user);
    return user;
  }
  return null;
}

export function signup(name: string, email: string, password: string, role: "admin" | "staff" = "admin"): User | null {
  const users = get<Array<User & { password: string }>>(KEYS.users, []);
  if (users.find(u => u.email === email)) return null;
  const user: User & { password: string } = {
    id: `u${Date.now()}`,
    name,
    email,
    role,
    password,
  };
  users.push(user);
  set(KEYS.users, users);
  const { password: _, ...safeUser } = user;
  set(KEYS.user, safeUser);
  return safeUser;
}

export function logout() {
  localStorage.removeItem(KEYS.user);
}

// Menu
export function getMenu(): MenuItem[] {
  return get(KEYS.menu, defaultMenu);
}

export function saveMenu(items: MenuItem[]) {
  set(KEYS.menu, items);
}

// Orders
export function getOrders(): Order[] {
  return get(KEYS.orders, []);
}

export function saveOrders(orders: Order[]) {
  set(KEYS.orders, orders);
}

// Staff
export function getStaff(): StaffMember[] {
  return get(KEYS.staff, defaultStaff);
}

export function saveStaff(staff: StaffMember[]) {
  set(KEYS.staff, staff);
}

// Tables
export function getTables(): Table[] {
  return get(KEYS.tables, defaultTables);
}

export function saveTables(tables: Table[]) {
  set(KEYS.tables, tables);
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10);
}
