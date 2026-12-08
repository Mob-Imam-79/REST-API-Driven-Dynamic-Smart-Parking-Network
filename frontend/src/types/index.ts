export type UserRole = 'Super Admin' | 'Parking Administrator' | 'Operator';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export type SlotStatus = 'AVAILABLE' | 'OCCUPIED' | 'UNKNOWN' | 'SENSOR_ERROR';

export interface ParkingSlot {
  id: number;
  parking_lot_id: number;
  parking_lot_name?: string;
  slot_number: number;
  slot_name: string;
  status: SlotStatus;
  sensor_device_id?: number | null;
  device_uid?: string | null;
  last_distance_cm?: number | null;
  last_updated: string;
}

export interface ParkingLot {
  id: number;
  name: string;
  location: string;
  description?: string;
  total_slots: number;
  available_slots: number;
  occupied_slots: number;
  is_active: boolean;
  created_at: string;
}

export interface IoTDevice {
  id: number;
  device_name: string;
  device_uid: string;
  parking_lot_id?: number | null;
  parking_lot_name?: string | null;
  status: 'ONLINE' | 'OFFLINE' | 'ERROR';
  last_seen: string;
  firmware_version: string;
  ip_address?: string | null;
  is_demo: boolean;
}

export interface RFIDCard {
  id: number;
  uid: string;
  user_id?: number | null;
  user_name?: string;
  card_name: string;
  is_authorized: boolean;
  is_active: boolean;
  created_at: string;
}

export interface ParkingSession {
  id: number;
  user_id?: number | null;
  user_name?: string;
  rfid_card_id?: number | null;
  rfid_card_uid?: string | null;
  card_name?: string | null;
  parking_lot_id: number;
  parking_lot_name?: string | null;
  parking_slot_id?: number | null;
  slot_number?: number | null;
  slot_name?: string | null;
  entry_time: string;
  exit_time?: string | null;
  duration?: number | null;
  status: 'ACTIVE' | 'COMPLETED';
}

export interface ActivityLog {
  id: number;
  event_type: string;
  title: string;
  description?: string;
  severity: 'info' | 'success' | 'warning' | 'error';
  device_uid?: string;
  slot_number?: number;
  card_uid?: string;
  is_demo: boolean;
  timestamp: string;
}

export interface DashboardOverview {
  total_slots: number;
  available_slots: number;
  occupied_slots: number;
  error_slots: number;
  occupancy_rate: number;
  active_sessions: number;
  online_devices: number;
  total_devices: number;
}
