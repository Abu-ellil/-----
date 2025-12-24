import { Order, OrderStatus, DriverStats, Message } from "../types";

const BASE_URL = "https://chatapp-2exa.onrender.com/api";

// Mock data for offline functionality
const mockOrders: Order[] = [
  {
    id: "ORD-001",
    customerName: "أحمد محمد",
    customerPhone: "+966501234567",
    customerNotes: "يرجى الاتصال قبل التوصيل",
    storeName: "مطعم الرياض",
    pickupLocation: {
      lat: 24.7136,
      lng: 46.6753,
      address: "شارع الملك فهد، الرياض",
    },
    deliveryLocation: {
      lat: 24.7136,
      lng: 46.6753,
      address: "حي العليا، الرياض",
    },
    items: ["وجبة كبيرة", "عصير برتقال"],
    totalPrice: 45,
    status: OrderStatus.PENDING,
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    distance: "3.2 كم",
  },
  {
    id: "ORD-002",
    customerName: "فاطمة علي",
    customerPhone: "+966507654321",
    storeName: "كافيه ستاربكس",
    pickupLocation: {
      lat: 24.7136,
      lng: 46.6753,
      address: "مجمع الرياض بارك، الرياض",
    },
    deliveryLocation: {
      lat: 24.7136,
      lng: 46.6753,
      address: "حي النخيل، الرياض",
    },
    items: ["لاتيه كبير", "كرواسون"],
    totalPrice: 32,
    status: OrderStatus.PENDING,
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    distance: "5.1 كم",
  },
  {
    id: "ORD-003",
    customerName: "محمد أحمد",
    customerPhone: "+966509876543",
    storeName: "متجر إلكترونيات",
    pickupLocation: {
      lat: 24.7136,
      lng: 46.6753,
      address: "شارع التحلية، الرياض",
    },
    deliveryLocation: {
      lat: 24.7136,
      lng: 46.6753,
      address: "حي الملز، الرياض",
    },
    items: ["سماعات لاسلكية", "شاحن محمول"],
    totalPrice: 280,
    status: OrderStatus.PENDING,
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    distance: "7.8 كم",
  },
];

export const apiService = {
  // جلب الطلبات المتاحة
  getAvailableOrders: async (): Promise<Order[]> => {
    try {
      const response = await fetch(`${BASE_URL}/orders/available`);
      if (!response.ok) throw new Error("Failed to fetch orders");
      const data = await response.json();
      return data || [];
    } catch (error) {
      console.error("API Error:", error);
      // Return mock data for offline functionality
      return mockOrders;
    }
  },

  // قبول طلب
  acceptOrder: async (orderId: string, driverId: string): Promise<boolean> => {
    try {
      const response = await fetch(`${BASE_URL}/orders/${orderId}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driverId }),
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  },

  // تحديث حالة الطلب (استلام، توصيل)
  updateOrderStatus: async (
    orderId: string,
    status: OrderStatus
  ): Promise<boolean> => {
    try {
      const response = await fetch(`${BASE_URL}/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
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
      if (!response.ok) throw new Error("Failed to fetch driver stats");
      const data = await response.json();
      return {
        todayEarnings: data.todayEarnings ?? 0,
        completedOrders: data.completedOrders ?? 0,
        rating: data.rating ?? 5.0,
        onlineTime: data.onlineTime ?? "0h",
      };
    } catch (error) {
      console.error("API Error:", error);
      return {
        todayEarnings: 0,
        completedOrders: 0,
        rating: 5.0,
        onlineTime: "0h",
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
  sendMessage: async (
    orderId: string,
    text: string,
    sender: "driver" | "customer"
  ): Promise<boolean> => {
    try {
      const response = await fetch(`${BASE_URL}/orders/${orderId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          sender,
          timestamp: new Date().toISOString(),
        }),
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  },
};
