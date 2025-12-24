
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
  setBiometricsEnabled: async (enabled: boolean) => {
    try {
      await AsyncStorage.setItem('biometrics_enabled', JSON.stringify(enabled));
    } catch (error) {
      console.error('Error saving biometrics setting:', error);
    }
  },

  // جلب حالة التفعيل
  isBiometricsEnabled: async (): Promise<boolean> => {
    try {
      const val = await AsyncStorage.getItem('biometrics_enabled');
      return val ? JSON.parse(val) : false;
    } catch (error) {
      console.error('Error reading biometrics setting:', error);
      return false;
    }
  }
};
