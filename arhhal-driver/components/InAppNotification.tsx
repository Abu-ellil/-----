
import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  Platform
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ShoppingBag, MapPin, Zap, X, Check } from 'lucide-react-native';
import { Order } from '../types';

const { width } = Dimensions.get('window');

interface InAppNotificationProps {
  order: Order | null;
  onAccept: (id: string) => void;
  onDismiss: () => void;
}

// تعريف ملامح النغمات لتطابق الموجودة في الملف الشخصي
const SOUND_PROFILES: Record<string, { type: OscillatorType, freq: number, duration: number }> = {
  'classic': { type: 'sine', freq: 880, duration: 0.3 },
  'melodic': { type: 'triangle', freq: 440, duration: 0.5 },
  'urgent': { type: 'square', freq: 1200, duration: 0.2 },
  'soft': { type: 'sine', freq: 660, duration: 0.4 },
};

const InAppNotification: React.FC<InAppNotificationProps> = ({ order, onAccept, onDismiss }) => {
  const slideAnim = useRef(new Animated.Value(-150)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (order) {
      // تشغيل نغمة التنبيه المختارة من قبل السائق
      const getPreferredSound = async () => {
        try {
          const preferredSound = await AsyncStorage.getItem('preferred_alert_sound') || 'classic';
          playNotificationSound(preferredSound);
        } catch (error) {
          console.error('Error getting preferred sound:', error);
          playNotificationSound('classic');
        }
      };
      getPreferredSound();

      // أنميشن الدخول
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 20,
          useNativeDriver: true,
          friction: 8,
          tension: 40
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true
        })
      ]).start();

      // أنميشن النبض لشعار "طلب جديد"
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.1, duration: 500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        ])
      ).start();
    } else {
      // أنميشن الخروج
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -150,
          duration: 300,
          useNativeDriver: true
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true
        })
      ]).start();
    }
  }, [order]);

  const playNotificationSound = (soundId: string) => {
    try {
      const sound = SOUND_PROFILES[soundId] || SOUND_PROFILES.classic;
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      
      oscillator.type = sound.type;
      oscillator.frequency.setValueAtTime(sound.freq, context.currentTime);
      
      if (soundId === 'urgent') {
        oscillator.frequency.exponentialRampToValueAtTime(sound.freq * 1.5, context.currentTime + sound.duration);
      } else {
        oscillator.frequency.exponentialRampToValueAtTime(sound.freq / 2, context.currentTime + sound.duration);
      }
      
      gain.gain.setValueAtTime(0.1, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + sound.duration);
      
      oscillator.connect(gain);
      gain.connect(context.destination);
      
      oscillator.start();
      oscillator.stop(context.currentTime + sound.duration);
    } catch (e) {
      console.warn("فشل تشغيل نغمة التنبيه", e);
    }
  };

  if (!order) return null;

  return (
    <Animated.View 
      style={[
        styles.container, 
        { 
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim
        }
      ]}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Animated.View style={[styles.newBadge, { transform: [{ scale: pulseAnim }] }]}>
            <Zap size={10} color="#fff" fill="#fff" />
            <Text style={styles.newBadgeText}>طلب جديد</Text>
          </Animated.View>
          <TouchableOpacity onPress={onDismiss} style={styles.closeBtn}>
            <X size={18} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          <View style={styles.storeIcon}>
            <ShoppingBag size={20} color="#4f46e5" />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.storeName}>{order.storeName}</Text>
            <View style={styles.locationRow}>
              <MapPin size={12} color="#94a3b8" />
              <Text style={styles.locationText} numberOfLines={1}>{order.deliveryLocation.address}</Text>
            </View>
          </View>
          <View style={styles.priceContainer}>
            <Text style={styles.price}>{order.totalPrice}</Text>
            <Text style={styles.currency}>جنيه مصري</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity 
            style={styles.acceptBtn} 
            onPress={() => onAccept(order.id)}
          >
            <Check size={18} color="#fff" />
            <Text style={styles.acceptText}>قبول الطلب</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.dismissBtn} 
            onPress={onDismiss}
          >
            <Text style={styles.dismissText}>تجاهل</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 40 : 20,
    left: 15,
    right: 15,
    zIndex: 9999,
    elevation: 10,
  },
  content: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 16,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  header: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  newBadge: {
    flexDirection: 'row-reverse',
    backgroundColor: '#ef4444',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignItems: 'center',
    gap: 4,
  },
  newBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  storeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#f5f3ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  storeName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  locationRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationText: {
    fontSize: 12,
    color: '#64748b',
  },
  priceContainer: {
    alignItems: 'center',
  },
  price: {
    fontSize: 18,
    fontWeight: '900',
    color: '#4f46e5',
  },
  currency: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: 'bold',
  },
  actions: {
    flexDirection: 'row-reverse',
    gap: 10,
  },
  acceptBtn: {
    flex: 2,
    backgroundColor: '#4f46e5',
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    gap: 8,
  },
  acceptText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  dismissBtn: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
  },
  dismissText: {
    color: '#64748b',
    fontWeight: 'bold',
    fontSize: 14,
  },
});

export default InAppNotification;
