import { Order, OrderStatus, DriverStats, Message } from "../types";

const BASE_URL = "https://chatapp-2exa.onrender.com/api";



export const apiService = {
  // Mock data for development
  getMockOrders: (): Order[] => [
    {
      id: "order_001",
      customerName: "أحمد محمد",
      customerPhone: "+20123456789",
      customerNotes: "يرجى الاتصال عند الوصول",
      storeName: "مطعم الرياض",
      pickupLocation: {
        lat: 30.0444,
        lng: 31.2357,
        address: "مطعم الرياض، وسط البلد، القاهرة"
      },
      deliveryLocation: {
        lat: 30.0500,
        lng: 31.2400,
        address: "شارع النيل، المعادي، القاهرة"
      },
      items: ["وجبة كاملة", "عصير برتقال"],
      totalPrice: 45.50,
      status: OrderStatus.PENDING,
      createdAt: new Date().toISOString(),
      distance: "3.2 كم"
    },
    {
      id: "order_002",
      customerName: "فاطمة علي",
      customerPhone: "+20987654321",
      customerNotes: "الطابق الثالث، باب أزرق",
      storeName: "كافيه ستاربكس",
      pickupLocation: {
        lat: 30.0420,
        lng: 31.2330,
        address: "ستاربكس، مول مصر، القاهرة"
      },
      deliveryLocation: {
        lat: 30.0480,
        lng: 31.2380,
        address: "فيلا 15، مدينة نصر، القاهرة"
      },
      items: ["لاتيه", "كرواسون", "عصير تفاح"],
      totalPrice: 32.75,
      status: OrderStatus.PENDING,
      createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      distance: "2.8 كم"
    }
  ],

  // جلب الطلبات المتاحة
  getAvailableOrders: async (): Promise<Order[]> => {
    try {
      const response = await fetch(`${BASE_URL}/orders/available`);
      if (!response.ok) throw new Error("Failed to fetch orders");
      const data = await response.json();
      return data || [];
    } catch (error) {
      console.warn("API unavailable, using mock data for development");
      // Return mock data when server is unavailable
      return apiService.getMockOrders();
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
      console.warn("API unavailable, using mock data for development");
      // Return mock data when server is unavailable
      return {
        todayEarnings: 185.50,
        completedOrders: 12,
        rating: 4.8,
        onlineTime: "8h 30m",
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
