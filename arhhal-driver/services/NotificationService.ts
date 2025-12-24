
import { Order } from '../types';

export const NotificationService = {
  requestPermission: async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      console.warn('This browser does not support desktop notifications');
      return false;
    }

    if (Notification.permission === 'granted') return true;

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  },

  showNewOrderNotification: (order: Order, onAccept: (id: string) => void) => {
    if (Notification.permission !== 'granted') return;

    const notification = new Notification('طلب جديد متاح! 📦', {
      body: `مطعم: ${order.storeName}\nالوجهة: ${order.deliveryLocation.address}\nالقيمة: ${order.totalPrice} ر.س`,
      icon: 'https://cdn-icons-png.flaticon.com/512/709/709790.png', // أيقونة توصيل
      tag: order.id,
      requireInteraction: true,
      dir: 'rtl',
      lang: 'ar'
    });

    notification.onclick = (e) => {
      e.preventDefault();
      window.focus();
      onAccept(order.id);
      notification.close();
    };
  }
};
