
import { Order } from '../types';
import { Alert, Platform } from 'react-native';

export const NotificationService = {
  requestPermission: async (): Promise<boolean> => {
    // In React Native, push notification permissions are handled differently
    // For now, we'll always return true and handle notifications via in-app alerts
    return true;
  },

  showNewOrderNotification: (order: Order, onAccept: (id: string) => void) => {
    Alert.alert(
      'طلب جديد متاح! 📦',
      `مطعم: ${order.storeName}\nالوجهة: ${order.deliveryLocation.address}\nالقيمة: ${order.totalPrice} ر.س`,
      [
        {
          text: 'تجاهل',
          style: 'cancel',
        },
        {
          text: 'قبول الطلب',
          onPress: () => onAccept(order.id),
        },
      ],
      { cancelable: true }
    );
  }
};
