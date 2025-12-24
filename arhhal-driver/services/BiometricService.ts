
import { Alert } from 'react-native';

export const BiometricService = {
  // التحقق من توفر الحساسات الحيوية في الجهاز
  isSupported: async (): Promise<boolean> => {
    // محاكاة التحقق من العتاد
    return true; 
  },

  // إجراء عملية التحقق (بصمة إصبع أو وجه)
  authenticate: async (reason: string): Promise<boolean> => {
    return new Promise((resolve) => {
      // في التطبيق الحقيقي سنستخدم Expo LocalAuthentication أو ما يشابهه
      // هنا نقوم بمحاكاة واجهة التحقق عبر تنبيه (Alert)
      Alert.alert(
        'التحقق من الهوية',
        reason,
        [
          {
            text: 'إلغاء',
            onPress: () => resolve(false),
            style: 'cancel',
          },
          {
            text: 'تحقق',
            onPress: () => {
              // محاكاة نجاح التحقق
              resolve(true);
            },
          },
        ],
        { cancelable: true }
      );
    });
  },

  // حفظ حالة التفعيل في التخزين المحلي
  setBiometricsEnabled: (enabled: boolean) => {
    localStorage.setItem('biometrics_enabled', JSON.stringify(enabled));
  },

  // جلب حالة التفعيل
  isBiometricsEnabled: (): boolean => {
    const val = localStorage.getItem('biometrics_enabled');
    return val ? JSON.parse(val) : false;
  }
};
