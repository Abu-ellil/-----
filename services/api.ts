
import { Order, OrderStatus, DriverStats, Message } from '../types';

const BASE_URL = 'https://chatapp-2exa.onrender.com/api';

export const apiService = {
  // جلب الطلبات المتاحة
  getAvailableOrders: async (): Promise<Order[]> => {
    try {
      const response = await fetch(`${BASE_URL}/orders/available`);
      if (!response.ok) throw new Error('Failed to fetch orders');
      return await response.json();
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  },

  // قبول طلب
  acceptOrder: async (orderId: string, driverId: string): Promise<boolean> => {
    try {
      const response = await fetch(`${BASE_URL}/orders/${orderId}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driverId }),
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  },

  // تحديث حالة الطلب (استلام، توصيل)
  updateOrderStatus: async (orderId: string, status: OrderStatus): Promise<boolean> => {
    try {
      const response = await fetch(`${BASE_URL}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  },

  // جلب إحصائيات السائق
  getDriverStats: async (driverId: string): Promise<DriverStats> => {
    try {
      const response = await fetch(`${BASE_URL}/drivers/${driverId}/stats`);
      return await response.json();
    } catch (error) {
      return {
        todayEarnings: 0,
        completedOrders: 0,
        rating: 5.0,
        onlineTime: '0h'
      };
    }
  },

  // --- وظائف المحادثة ---
  
  // جلب الرسائل الخاصة بطلب معين
  getMessages: async (orderId: string): Promise<Message[]> => {
    try {
      const response = await fetch(`${BASE_URL}/orders/${orderId}/messages`);
      if (!response.ok) return [];
      return await response.json();
    } catch (error) {
      return [];
    }
  },

  // إرسال رسالة جديدة
  sendMessage: async (orderId: string, text: string, sender: 'driver' | 'customer'): Promise<boolean> => {
    try {
      const response = await fetch(`${BASE_URL}/orders/${orderId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          sender,
          timestamp: new Date().toISOString()
        }),
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }
};
