
export enum OrderStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  PICKED_UP = 'PICKED_UP',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED'
}

export interface Location {
  lat: number;
  lng: number;
  address: string;
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone?: string;
  customerNotes?: string;
  storeName: string;
  pickupLocation: Location;
  deliveryLocation: Location;
  items: string[];
  totalPrice: number;
  status: OrderStatus;
  createdAt: string;
  distance?: string;
}

export interface DriverStats {
  todayEarnings: number;
  completedOrders: number;
  rating: number;
  onlineTime: string;
}

export interface Message {
  id: string;
  sender: 'driver' | 'customer' | 'system' | 'ai';
  text: string;
  timestamp: string;
}
