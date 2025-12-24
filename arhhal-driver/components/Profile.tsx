import React, { useState, useEffect, useRef } from "react";
/* Added Dimensions to react-native imports */
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  Modal,
  Platform,
  Switch,
  TextInput,
  KeyboardAvoidingView,
  Dimensions,
  Alert,
  ActivityIndicator,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  User,
  Shield,
  Settings,
  HelpCircle,
  LogOut,
  ChevronLeft,
  Star,
  AlertTriangle,
  Play,
  Square,
  Clock,
  Camera,
  AlertCircle,
  Bell,
  ChevronRight,
  Info,
  Car,
  CreditCard,
  Save,
  Edit2,
  X,
  Check,
  CheckCircle2,
  Wallet,
  Plus,
  Trash2,
  Building,
  ShieldCheck,
  Calendar,
  Fingerprint,
  ScanFace,
  Lock,
  TimerOff,
  Volume2,
  Music,
  MessageSquare,
} from "lucide-react-native";
import { BiometricService } from "../services/BiometricService";
import { DriverStats } from "../types";
import { apiService } from "../services/api";

/* Defined window height for modal styling */
const { height } = Dimensions.get("window");

interface PaymentMethod {
  id: string;
  type: "stc_pay" | "bank";
  name: string;
  details: string;
  isDefault: boolean;
}

interface AlertSound {
  id: string;
  name: string;
  type: "sine" | "square" | "triangle" | "sawtooth";
  freq: number;
  duration: number;
}

const ALERT_SOUNDS: AlertSound[] = [
  {
    id: "classic",
    name: "النغمة الكلاسيكية",
    type: "sine",
    freq: 880,
    duration: 0.3,
  },
  {
    id: "melodic",
    name: "نغمة هادئة",
    type: "triangle",
    freq: 440,
    duration: 0.5,
  },
  {
    id: "urgent",
    name: "تنبيه عاجل",
    type: "square",
    freq: 1200,
    duration: 0.2,
  },
  { id: "soft", name: "نغمة ناعمة", type: "sine", freq: 660, duration: 0.4 },
];

const Profile: React.FC = () => {
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showEndShiftModal, setShowEndShiftModal] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showSaveConfirmModal, setShowSaveConfirmModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isShiftActive, setIsShiftActive] = useState(false);
  const [onlineSeconds, setOnlineSeconds] = useState(0);
  const [dailySelfie, setDailySelfie] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<"main" | "notifications">(
    "main"
  );
  const [isVerifiedToday, setIsVerifiedToday] = useState(false);
  const [lastVerificationDate, setLastVerificationDate] = useState<
    string | null
  >(null);
  const [isBiometricsEnabled, setIsBiometricsEnabled] = useState(false);
  const [isEndingShift, setIsEndingShift] = useState(false);
  const [selectedSoundId, setSelectedSoundId] = useState("classic");
  const [driverStats, setDriverStats] = useState<DriverStats | null>(null);
  const [driverName, setDriverName] = useState("منصور العتيبي");

  // Payment Methods State
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([
    {
      id: "1",
      type: "stc_pay",
      name: "STC Pay",
      details: "05XXXX1234",
      isDefault: true,
    },
    {
      id: "2",
      type: "bank",
      name: "مصرف الراجحي",
      details: "SA82 **** **** 5678",
      isDefault: false,
    },
  ]);

  // Vehicle Info State
  const [vehicle, setVehicle] = useState({
    make: "تويوتا",
    model: "كامري ٢٠٢٢",
    plate: "أ ب ج ١٢٣٤",
  });

  // Temp state for editing
  const [editVehicle, setEditVehicle] = useState({ ...vehicle });

  // Notification Toggles
  const [notifSettings, setNotifSettings] = useState({
    newOrders: true,
    promotions: true,
    systemUpdates: false,
    orderUpdates: true,
    customerMessageSounds: true, // Added for new requirement
  });

  const timerRef = useRef<any>(null);

  useEffect(() => {
    const fetchDriverStats = async () => {
      try {
        const stats = await apiService.getDriverStats("driver_123");
        setDriverStats(stats);
      } catch (error) {
        console.error("Error fetching driver stats:", error);
      }
    };

    fetchDriverStats();
  }, []);

  useEffect(() => {
    const loadSavedData = async () => {
      const savedStatus =
        (await AsyncStorage.getItem("shift_active")) === "true";
      const savedStartTime = await AsyncStorage.getItem("shift_start_time");
      const savedSelfie = await AsyncStorage.getItem("daily_selfie");
      const savedVehicle = await AsyncStorage.getItem("vehicle_info");
      const savedVerifDate = await AsyncStorage.getItem(
        "last_verification_date"
      );
      const savedSound = await AsyncStorage.getItem("preferred_alert_sound");
      const savedNotifSettings = await AsyncStorage.getItem("notif_settings");
      const today = new Date().toDateString();

      setLastVerificationDate(savedVerifDate);
      setIsVerifiedToday(savedVerifDate === today);
      setDailySelfie(savedSelfie);
      const biometricsEnabled = await BiometricService.isBiometricsEnabled();
      setIsBiometricsEnabled(biometricsEnabled);
      if (savedSound) setSelectedSoundId(savedSound);
      if (savedNotifSettings) setNotifSettings(JSON.parse(savedNotifSettings));

      if (savedVehicle) {
        setVehicle(JSON.parse(savedVehicle));
      }

      if (savedStatus && savedStartTime) {
        const startTime = parseInt(savedStartTime);
        const now = Date.now();
        const diff = Math.floor((now - startTime) / 1000);
        setIsShiftActive(true);
        setOnlineSeconds(diff > 0 ? diff : 0);
        startTimer();
      }
    };
    loadSavedData();
  }, []);

  const playPreview = (sound: AlertSound) => {
    try {
      const context = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = sound.type;
      oscillator.frequency.setValueAtTime(sound.freq, context.currentTime);

      // Simple ramp for a clean sound
      if (sound.id === "urgent") {
        oscillator.frequency.exponentialRampToValueAtTime(
          sound.freq * 1.5,
          context.currentTime + sound.duration
        );
      } else {
        oscillator.frequency.exponentialRampToValueAtTime(
          sound.freq / 2,
          context.currentTime + sound.duration
        );
      }

      gain.gain.setValueAtTime(0.1, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.01,
        context.currentTime + sound.duration
      );

      oscillator.connect(gain);
      gain.connect(context.destination);

      oscillator.start();
      oscillator.stop(context.currentTime + sound.duration);
    } catch (e) {
      console.warn("Audio preview failed", e);
    }
  };

  const handleSelectSound = async (id: string) => {
    setSelectedSoundId(id);
    await AsyncStorage.setItem("preferred_alert_sound", id);
    const soundObj = ALERT_SOUNDS.find((s) => s.id === id);
    if (soundObj) playPreview(soundObj);
  };

  const handleToggleBiometrics = async () => {
    const newState = !isBiometricsEnabled;

    if (newState) {
      const success = await BiometricService.authenticate(
        "يرجى تأكيد هويتك لتفعيل الدخول بالبصمة"
      );
      if (success) {
        setIsBiometricsEnabled(true);
        BiometricService.setBiometricsEnabled(true);
        Alert.alert("تم التفعيل", "تم تفعيل الدخول الحيوي بنجاح.");
      }
    } else {
      setIsBiometricsEnabled(false);
      BiometricService.setBiometricsEnabled(false);
    }
  };

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setOnlineSeconds((prev) => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleStartShift = async () => {
    const now = Date.now();
    await AsyncStorage.setItem("shift_active", "true");
    await AsyncStorage.setItem("shift_start_time", now.toString());
    setIsShiftActive(true);
    setOnlineSeconds(0);
    startTimer();
  };

  const handleEndShift = async () => {
    setIsEndingShift(true);
    // Simulate API call for sync
    setTimeout(async () => {
      await AsyncStorage.setItem("shift_active", "false");
      await AsyncStorage.removeItem("shift_start_time");
      setIsShiftActive(false);
      stopTimer();
      setIsEndingShift(false);
      setShowEndShiftModal(false);
      Alert.alert(
        "تم إنهاء المناوبة",
        "أنت الآن غير متاح لاستلام الطلبات. نراك قريباً!"
      );
    }, 1000);
  };

  const handleSaveVehicle = () => {
    setShowSaveConfirmModal(true);
  };

  const confirmSaveVehicle = async () => {
    setVehicle(editVehicle);
    await AsyncStorage.setItem("vehicle_info", JSON.stringify(editVehicle));
    setShowSaveConfirmModal(false);
    setShowVehicleModal(false);
    if (Platform.OS !== "web") {
      Alert.alert("تم التحديث", "تم حفظ بيانات المركبة الجديدة بنجاح.");
    }
  };

  const addDummyPaymentMethod = () => {
    const newMethod: PaymentMethod = {
      id: Math.random().toString(),
      type: "bank",
      name: "البنك الأهلي السعودي",
      details: "SA91 **** **** 9012",
      isDefault: false,
    };
    setPaymentMethods([...paymentMethods, newMethod]);
    if (Platform.OS !== "web") {
      Alert.alert("تمت الإضافة", "تمت إضافة وسيلة دفع جديدة بنجاح.");
    }
  };

  const removePaymentMethod = (id: string) => {
    setPaymentMethods(paymentMethods.filter((m) => m.id !== id));
  };

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const toggleNotif = async (key: keyof typeof notifSettings) => {
    setNotifSettings((prev) => {
      const newState = { ...prev, [key]: !prev[key] };
      AsyncStorage.setItem("notif_settings", JSON.stringify(newState));
      return newState;
    });
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem("last_verification_date");
    await AsyncStorage.removeItem("daily_selfie");
    setShowLogoutModal(false);
    if (isShiftActive) {
      await AsyncStorage.setItem("shift_active", "false");
      await AsyncStorage.removeItem("shift_start_time");
      setIsShiftActive(false);
      stopTimer();
    }
    // Note: window.location.reload() is not available in React Native
    // You might need to implement navigation to login screen or restart the app
  };

  if (currentView === "notifications") {
    return (
      <View style={styles.container}>
        <View style={styles.subHeader}>
          <TouchableOpacity
            onPress={() => setCurrentView("main")}
            style={styles.backBtn}
          >
            <ChevronRight size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.subTitle}>إعدادات التنبيهات</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.infoNote}>
            <Info size={18} color="#4f46e5" />
            <Text style={styles.infoNoteText}>
              تحكم في كيفية وصول التنبيهات إليك لضمان تجربة عمل هادئة ومثمرة.
            </Text>
          </View>

          <Text style={styles.sectionLabel}>إعدادات عامة</Text>
          <View style={styles.toggleSection}>
            <View style={styles.toggleItem}>
              <View style={styles.toggleTextContainer}>
                <Text style={styles.toggleLabel}>طلبات جديدة</Text>
                <Text style={styles.toggleDesc}>
                  تنبيهات فورية عند توفر طلبات في منطقتك
                </Text>
              </View>
              <Switch
                value={notifSettings.newOrders}
                onValueChange={() => toggleNotif("newOrders")}
                trackColor={{ false: "#e2e8f0", true: "#c7d2fe" }}
                thumbColor={notifSettings.newOrders ? "#4f46e5" : "#f4f3f4"}
              />
            </View>

            <View style={styles.toggleSeparator} />

            <View style={styles.toggleItem}>
              <View style={styles.toggleTextContainer}>
                <Text style={styles.toggleLabel}>تحديثات الطلب الحالي</Text>
                <Text style={styles.toggleDesc}>
                  إشعارات حالة الطلبات والرحلات النشطة
                </Text>
              </View>
              <Switch
                value={notifSettings.orderUpdates}
                onValueChange={() => toggleNotif("orderUpdates")}
                trackColor={{ false: "#e2e8f0", true: "#c7d2fe" }}
                thumbColor={notifSettings.orderUpdates ? "#4f46e5" : "#f4f3f4"}
              />
            </View>

            <View style={styles.toggleSeparator} />

            <View style={styles.toggleItem}>
              <View style={styles.toggleTextContainer}>
                <Text style={styles.toggleLabel}>تنبيهات صوتية للمحادثات</Text>
                <Text style={styles.toggleDesc}>
                  تشغيل النغمة المختارة عند استلام رسائل العملاء
                </Text>
              </View>
              <Switch
                value={notifSettings.customerMessageSounds}
                onValueChange={() => toggleNotif("customerMessageSounds")}
                trackColor={{ false: "#e2e8f0", true: "#c7d2fe" }}
                thumbColor={
                  notifSettings.customerMessageSounds ? "#4f46e5" : "#f4f3f4"
                }
              />
            </View>

            <View style={styles.toggleSeparator} />

            <View style={styles.toggleItem}>
              <View style={styles.toggleTextContainer}>
                <Text style={styles.toggleLabel}>العروض والمكافآت</Text>
                <Text style={styles.toggleDesc}>
                  تنبيهات عن الحوافز المالية والمكافآت اليومية
                </Text>
              </View>
              <Switch
                value={notifSettings.promotions}
                onValueChange={() => toggleNotif("promotions")}
                trackColor={{ false: "#e2e8f0", true: "#c7d2fe" }}
                thumbColor={notifSettings.promotions ? "#4f46e5" : "#f4f3f4"}
              />
            </View>
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 25 }]}>
            نغمات التنبيه
          </Text>
          <View style={styles.toggleSection}>
            {ALERT_SOUNDS.map((sound, index) => (
              <React.Fragment key={sound.id}>
                <TouchableOpacity
                  style={styles.soundItem}
                  onPress={() => handleSelectSound(sound.id)}
                >
                  <View style={styles.soundPreviewContainer}>
                    <TouchableOpacity
                      style={styles.previewBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        playPreview(sound);
                      }}
                    >
                      <Volume2 size={18} color="#4f46e5" />
                    </TouchableOpacity>
                    {selectedSoundId === sound.id && (
                      <Check size={18} color="#4f46e5" />
                    )}
                  </View>
                  <View style={styles.soundInfo}>
                    <Text
                      style={[
                        styles.soundName,
                        selectedSoundId === sound.id && styles.activeSoundName,
                      ]}
                    >
                      {sound.name}
                    </Text>
                    <Music size={14} color="#94a3b8" />
                  </View>
                </TouchableOpacity>
                {index < ALERT_SOUNDS.length - 1 && (
                  <View style={styles.toggleSeparator} />
                )}
              </React.Fragment>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  }

  const menuItems = [
    { icon: User, label: "البيانات الشخصية", color: "#4f46e5" },
    {
      icon: Wallet,
      label: "تفاصيل الدفع",
      color: "#10b981",
      action: () => setShowPaymentModal(true),
    },
    {
      icon: Bell,
      label: "إعدادات التنبيهات",
      color: "#f59e0b",
      action: () => setCurrentView("notifications"),
    },
    { icon: Shield, label: "الأمان والخصوصية", color: "#10b981" },
    { icon: Settings, label: "الإعدادات", color: "#64748b" },
    { icon: HelpCircle, label: "المساعدة والدعم", color: "#6366f1" },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.profileHeader}>
        <View style={styles.avatarWrapper}>
          <Image
            source={{ uri: dailySelfie || "https://picsum.photos/200" }}
            style={styles.avatar}
          />
          <View
            style={[
              styles.verifiedBadge,
              { backgroundColor: isVerifiedToday ? "#10b981" : "#f59e0b" },
            ]}
          >
            {isVerifiedToday ? (
              <ShieldCheck size={12} color="#fff" />
            ) : (
              <AlertTriangle size={12} color="#fff" />
            )}
          </View>
        </View>

        <View style={styles.nameContainer}>
          <Text style={styles.name}>{driverName}</Text>
          <View style={styles.ratingRow}>
            <Star size={18} color="#f59e0b" fill="#f59e0b" />
            <Text style={styles.ratingValueText}>
              {driverStats ? driverStats.rating.toFixed(1) : "5.0"}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.verificationRow,
            isVerifiedToday ? styles.verifValid : styles.verifExpired,
          ]}
        >
          <View style={styles.verifIconBox}>
            {isVerifiedToday ? (
              <CheckCircle2 size={16} color="#10b981" />
            ) : (
              <AlertCircle size={16} color="#f59e0b" />
            )}
          </View>
          <View style={styles.verifTextBox}>
            <Text
              style={[
                styles.verifStatusText,
                isVerifiedToday ? styles.textValid : styles.textExpired,
              ]}
            >
              {isVerifiedToday ? "التحقق اليومي مكتمل" : "يلزم التحقق اليومي"}
            </Text>
            {lastVerificationDate && (
              <Text style={styles.verifDateText}>
                آخر تحديث: {lastVerificationDate}
              </Text>
            )}
          </View>
        </View>
      </View>

      <View style={styles.shiftCard}>
        <View style={styles.shiftHeader}>
          <View
            style={[
              styles.statusIndicator,
              isShiftActive ? styles.activeDot : styles.inactiveDot,
            ]}
          />
          <Text style={styles.shiftTitle}>إدارة المناوبة</Text>
        </View>

        <View style={styles.timerDisplay}>
          <Clock size={24} color={isShiftActive ? "#4f46e5" : "#94a3b8"} />
          <Text
            style={[styles.timerText, isShiftActive && styles.activeTimerText]}
          >
            {formatTime(onlineSeconds)}
          </Text>
        </View>

        {!isShiftActive ? (
          <TouchableOpacity
            style={styles.startShiftBtn}
            onPress={handleStartShift}
          >
            <Play size={18} color="#fff" fill="#fff" />
            <Text style={styles.startShiftText}>بدء العمل (أونلاين)</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.endShiftBtn}
            onPress={() => setShowEndShiftModal(true)}
          >
            <Square size={16} color="#fff" fill="#fff" />
            <Text style={styles.endShiftText}>إنهاء المناوبة</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Security & Biometrics Section */}
      <View style={styles.securitySection}>
        <View style={styles.securityHeader}>
          <Lock size={18} color="#1e293b" />
          <Text style={styles.securityTitle}>الأمان والخصوصية</Text>
        </View>
        <View style={styles.biometricCard}>
          <View style={styles.biometricInfo}>
            <View style={styles.biometricIconBox}>
              {Platform.OS === "ios" ? (
                <ScanFace size={24} color="#4f46e5" />
              ) : (
                <Fingerprint size={24} color="#4f46e5" />
              )}
            </View>
            <View style={styles.biometricTextContainer}>
              <Text style={styles.biometricLabel}>
                الدخول الحيوي (Biometric)
              </Text>
              <Text style={styles.biometricDesc}>
                تفعيل تسجيل الدخول باستخدام بصمة الوجه أو الإصبع
              </Text>
            </View>
          </View>
          <Switch
            value={isBiometricsEnabled}
            onValueChange={handleToggleBiometrics}
            trackColor={{ false: "#e2e8f0", true: "#c7d2fe" }}
            thumbColor={isBiometricsEnabled ? "#4f46e5" : "#f4f3f4"}
          />
        </View>
      </View>

      <TouchableOpacity
        style={styles.vehicleCard}
        onPress={() => {
          setEditVehicle({ ...vehicle });
          setShowVehicleModal(true);
        }}
      >
        <View style={styles.vehicleInfo}>
          <View style={styles.vehicleHeaderRow}>
            <Text style={styles.vehicleLabel}>المركبة الحالية</Text>
            <Edit2 size={12} color="#4f46e5" />
          </View>
          <Text style={styles.vehicleName}>
            {vehicle.make} {vehicle.model}
          </Text>
          <Text style={styles.plateNumber}>{vehicle.plate}</Text>
        </View>
        <View style={styles.plateGraphic}>
          <Text style={styles.plateTextGraphic}>KSA</Text>
          <View style={styles.plateDivider} />
          <Text style={styles.plateTextNum}>
            {vehicle.plate.split(" ").pop()}
          </Text>
        </View>
      </TouchableOpacity>

      <View style={styles.menuContainer}>
        {menuItems.map((item, i) => (
          <TouchableOpacity
            key={i}
            style={styles.menuItem}
            onPress={item.action ? item.action : undefined}
          >
            <ChevronLeft size={20} color="#cbd5e1" />
            <View style={styles.menuRight}>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <View
                style={[
                  styles.menuIcon,
                  { backgroundColor: item.color + "10" },
                ]}
              >
                <item.icon size={20} color={item.color} />
              </View>
            </View>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => setShowLogoutModal(true)}
        >
          <Text style={styles.logoutText}>تسجيل الخروج</Text>
          <LogOut size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>

      {/* Payment Details Modal */}
      <Modal visible={showPaymentModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: height * 0.85 }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => setShowPaymentModal(false)}
                style={styles.closeBtn}
              >
                <X size={24} color="#64748b" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>تفاصيل الدفع</Text>
            </View>

            <View style={styles.paymentContainer}>
              <View style={styles.paymentSectionHeader}>
                <Text style={styles.paymentSectionTitle}>
                  وسائل الدفع المرتبطة
                </Text>
              </View>

              {paymentMethods.length === 0 ? (
                <View style={styles.emptyPayments}>
                  <Wallet size={48} color="#e2e8f0" />
                  <Text style={styles.emptyPaymentsText}>
                    لا توجد وسائل دفع مضافة
                  </Text>
                </View>
              ) : (
                <View style={styles.paymentList}>
                  {paymentMethods.map((item) => (
                    <View key={item.id} style={styles.paymentMethodCard}>
                      <TouchableOpacity
                        style={styles.deletePaymentBtn}
                        onPress={() => removePaymentMethod(item.id)}
                      >
                        <Trash2 size={16} color="#ef4444" />
                      </TouchableOpacity>
                      <View style={styles.paymentMethodInfo}>
                        <View style={styles.paymentMethodText}>
                          <Text style={styles.paymentMethodName}>
                            {item.name}
                          </Text>
                          <Text style={styles.paymentMethodDetails}>
                            {item.details}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.paymentMethodIconBox,
                            {
                              backgroundColor:
                                item.type === "stc_pay" ? "#fde68a" : "#e0e7ff",
                            },
                          ]}
                        >
                          {item.type === "stc_pay" ? (
                            <Wallet size={20} color="#d97706" />
                          ) : (
                            <Building size={20} color="#4f46e5" />
                          )}
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity
                style={styles.addPaymentBtn}
                onPress={addDummyPaymentMethod}
              >
                <Plus size={20} color="#4f46e5" />
                <Text style={styles.addPaymentText}>إضافة وسيلة دفع جديدة</Text>
              </TouchableOpacity>

              <View style={styles.paymentNote}>
                <Info size={16} color="#94a3b8" />
                <Text style={styles.paymentNoteText}>
                  يتم تحويل الأرباح تلقائياً إلى وسيلة الدفع الافتراضية كل يوم
                  خميس.
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Vehicle Management Modal */}
      <Modal visible={showVehicleModal} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalContent, { maxHeight: height * 0.8 }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => setShowVehicleModal(false)}
                style={styles.closeBtn}
              >
                <X size={24} color="#64748b" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>تحديث بيانات المركبة</Text>
            </View>

            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>ماركة السيارة (Make)</Text>
                <View style={styles.inputWrapper}>
                  <Car size={18} color="#94a3b8" />
                  <TextInput
                    style={styles.textInput}
                    placeholder="مثال: تويوتا، نيسان"
                    value={editVehicle.make}
                    onChangeText={(text) =>
                      setEditVehicle({ ...editVehicle, make: text })
                    }
                    textAlign="right"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>طراز السيارة (Model)</Text>
                <View style={styles.inputWrapper}>
                  <Settings size={18} color="#94a3b8" />
                  <TextInput
                    style={styles.textInput}
                    placeholder="مثال: كامري ٢٠٢٢"
                    value={editVehicle.model}
                    onChangeText={(text) =>
                      setEditVehicle({ ...editVehicle, model: text })
                    }
                    textAlign="right"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>رقم اللوحة</Text>
                <View style={styles.inputWrapper}>
                  <CreditCard size={18} color="#94a3b8" />
                  <TextInput
                    style={styles.textInput}
                    placeholder="مثال: أ ب ج ١٢٣٤"
                    value={editVehicle.plate}
                    onChangeText={(text) =>
                      setEditVehicle({ ...editVehicle, plate: text })
                    }
                    textAlign="right"
                  />
                </View>
              </View>

              <TouchableOpacity
                style={styles.saveVehicleBtn}
                onPress={handleSaveVehicle}
              >
                <Text style={styles.saveVehicleText}>حفظ التغييرات</Text>
                <Save size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Vehicle Update Confirmation Modal */}
      <Modal visible={showSaveConfirmModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View
              style={[
                styles.modalIconContainer,
                { backgroundColor: "#eef2ff" },
              ]}
            >
              <CheckCircle2 size={32} color="#4f46e5" />
            </View>
            <Text style={styles.modalTitle}>تأكيد التحديث</Text>
            <Text style={styles.modalMessage}>
              هل أنت متأكد من رغبتك في حفظ بيانات المركبة الجديدة؟ ستظهر هذه
              البيانات للمطاعم والعملاء.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: "#4f46e5" }]}
                onPress={confirmSaveVehicle}
              >
                <Text style={styles.confirmBtnText}>حفظ الآن</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setShowSaveConfirmModal(false)}
              >
                <Text style={styles.cancelBtnText}>تراجع</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Logout Modal */}
      <Modal visible={showLogoutModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconContainer}>
              <AlertTriangle size={32} color="#ef4444" />
            </View>
            <Text style={styles.modalTitle}>تسجيل الخروج</Text>
            <Text style={styles.modalMessage}>
              هل أنت متأكد أنك تريد تسجيل الخروج؟ سيتم مسح بيانات التحقق
              اليومية.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.confirmBtn]}
                onPress={handleLogout}
              >
                <Text style={styles.confirmBtnText}>خروج</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setShowLogoutModal(false)}
              >
                <Text style={styles.cancelBtnText}>إلغاء</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* End Shift Confirmation Modal */}
      <Modal visible={showEndShiftModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              { borderTopWidth: 5, borderTopColor: "#f97316" },
            ]}
          >
            <View
              style={[
                styles.modalIconContainer,
                { backgroundColor: "#fff7ed" },
              ]}
            >
              <TimerOff size={32} color="#f97316" />
            </View>
            <Text style={styles.modalTitle}>تأكيد إنهاء المناوبة</Text>
            <Text style={styles.modalMessage}>
              هل أنت متأكد من رغبتك في إنهاء العمل الآن؟ لن تتمكن من استقبال
              طلبات جديدة حتى تبدأ مناوبة أخرى.
            </Text>

            <View style={styles.shiftSummary}>
              <View style={styles.shiftSummaryItem}>
                <Text style={styles.shiftSummaryLabel}>مدة العمل</Text>
                <Text style={styles.shiftSummaryValue}>
                  {formatTime(onlineSeconds)}
                </Text>
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: "#f97316" }]}
                onPress={handleEndShift}
                disabled={isEndingShift}
              >
                {isEndingShift ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.confirmBtnText}>إنهاء العمل</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setShowEndShiftModal(false)}
                disabled={isEndingShift}
              >
                <Text style={styles.cancelBtnText}>تراجع</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  scrollContent: { padding: 25 },
  subHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingTop: Platform.OS === "ios" ? 50 : 20,
  },
  backBtn: { padding: 8, backgroundColor: "#f8fafc", borderRadius: 12 },
  subTitle: { fontSize: 18, fontWeight: "900", color: "#1e293b" },
  infoNote: {
    flexDirection: "row-reverse",
    backgroundColor: "#eef2ff",
    padding: 15,
    borderRadius: 18,
    gap: 12,
    marginBottom: 25,
    alignItems: "center",
  },
  infoNoteText: {
    flex: 1,
    fontSize: 12,
    color: "#4f46e5",
    textAlign: "right",
    lineHeight: 18,
    fontWeight: "500",
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#64748b",
    marginBottom: 12,
    textAlign: "right",
    paddingRight: 5,
  },
  toggleSection: {
    backgroundColor: "#fff",
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  toggleItem: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  toggleTextContainer: { flex: 1, alignItems: "flex-end", paddingLeft: 20 },
  toggleLabel: { fontSize: 15, fontWeight: "bold", color: "#1e293b" },
  toggleDesc: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 4,
    textAlign: "right",
  },
  toggleSeparator: { height: 1, backgroundColor: "#f1f5f9", marginVertical: 8 },
  soundItem: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
  },
  soundInfo: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  soundName: { fontSize: 15, color: "#1e293b", fontWeight: "500" },
  activeSoundName: { fontWeight: "bold", color: "#4f46e5" },
  soundPreviewContainer: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },
  previewBtn: { padding: 8, backgroundColor: "#f5f3ff", borderRadius: 10 },
  profileHeader: { alignItems: "center", marginBottom: 25 },
  avatarWrapper: { position: "relative", marginBottom: 15 },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: "#fff",
  },
  verifiedBadge: {
    position: "absolute",
    top: 5,
    left: -5,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
    elevation: 2,
  },
  nameContainer: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
    marginBottom: 12,
  },
  name: { fontSize: 22, fontWeight: "900", color: "#1e293b" },
  ratingRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#fff",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    elevation: 2,
  },
  ratingValueText: { fontSize: 16, fontWeight: "bold", color: "#f59e0b" },
  verificationRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 16,
    gap: 12,
    width: "90%",
    borderWidth: 1,
  },
  verifValid: { backgroundColor: "#ecfdf5", borderColor: "#d1fae5" },
  verifExpired: { backgroundColor: "#fffbeb", borderColor: "#fef3c7" },
  verifIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    elevation: 1,
  },
  verifTextBox: { flex: 1, alignItems: "flex-end" },
  verifStatusText: { fontSize: 13, fontWeight: "bold" },
  verifDateText: {
    fontSize: 10,
    color: "#94a3b8",
    marginTop: 2,
    fontWeight: "500",
  },
  textValid: { color: "#059669" },
  textExpired: { color: "#b45309" },
  shiftCard: {
    backgroundColor: "#fff",
    borderRadius: 28,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    alignItems: "center",
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  shiftHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    marginBottom: 15,
  },
  statusIndicator: { width: 8, height: 8, borderRadius: 4 },
  activeDot: { backgroundColor: "#10b981" },
  inactiveDot: { backgroundColor: "#cbd5e1" },
  shiftTitle: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  timerDisplay: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    marginBottom: 25,
  },
  timerText: { fontSize: 32, fontWeight: "900", color: "#94a3b8" },
  activeTimerText: { color: "#1e293b" },
  startShiftBtn: {
    backgroundColor: "#10b981",
    width: "100%",
    paddingVertical: 16,
    borderRadius: 20,
    flexDirection: "row-reverse",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  startShiftText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  endShiftBtn: {
    backgroundColor: "#ef4444",
    width: "100%",
    paddingVertical: 16,
    borderRadius: 20,
    flexDirection: "row-reverse",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  endShiftText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  securitySection: {
    backgroundColor: "#fff",
    borderRadius: 28,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  securityHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    marginBottom: 15,
  },
  securityTitle: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  biometricCard: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },
  biometricInfo: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  biometricIconBox: {
    width: 48,
    height: 48,
    backgroundColor: "#f5f3ff",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  biometricTextContainer: { flex: 1, alignItems: "flex-end" },
  biometricLabel: { fontSize: 14, fontWeight: "bold", color: "#1e293b" },
  biometricDesc: {
    fontSize: 10,
    color: "#94a3b8",
    marginTop: 2,
    textAlign: "right",
  },
  vehicleCard: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 20,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#f1f5f9",
    marginBottom: 25,
  },
  vehicleInfo: { alignItems: "flex-end" },
  vehicleHeaderRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  vehicleLabel: { fontSize: 10, color: "#94a3b8", fontWeight: "bold" },
  vehicleName: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  plateNumber: {
    fontSize: 14,
    color: "#4f46e5",
    fontWeight: "bold",
    marginTop: 2,
  },
  plateGraphic: {
    width: 65,
    height: 45,
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    justifyContent: "center",
    alignItems: "center",
    padding: 4,
  },
  plateTextGraphic: { fontSize: 9, fontWeight: "bold", color: "#cbd5e1" },
  plateDivider: {
    height: 1,
    width: "80%",
    backgroundColor: "#e2e8f0",
    marginVertical: 3,
  },
  plateTextNum: { fontSize: 10, fontWeight: "900", color: "#1e293b" },
  menuContainer: { gap: 10 },
  menuItem: {
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  menuRight: { flexDirection: "row", alignItems: "center", gap: 15 },
  menuLabel: { fontSize: 15, fontWeight: "bold", color: "#334155" },
  menuIcon: { padding: 10, borderRadius: 12 },
  logoutBtn: {
    flexDirection: "row-reverse",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 15,
    paddingVertical: 15,
    backgroundColor: "#fef2f2",
    borderRadius: 20,
  },
  logoutText: { color: "#ef4444", fontWeight: "bold" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    width: "100%",
    maxWidth: 360,
    borderRadius: 32,
    padding: 25,
    alignItems: "center",
    elevation: 10,
  },
  sheetHandle: {
    width: 40,
    height: 5,
    backgroundColor: "#f1f5f9",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 15,
  },
  modalHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    width: "100%",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#1e293b",
    textAlign: "center",
  },
  closeBtn: { padding: 5 },
  modalIconContainer: {
    width: 64,
    height: 64,
    backgroundColor: "#fef2f2",
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  modalMessage: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 25,
  },
  modalActions: { flexDirection: "row-reverse", width: "100%", gap: 12 },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtn: { backgroundColor: "#ef4444" },
  confirmBtnText: { color: "#fff", fontWeight: "bold", fontSize: 15 },
  cancelBtn: { backgroundColor: "#f1f5f9" },
  cancelBtnText: { color: "#64748b", fontWeight: "bold", fontSize: 15 },
  formContainer: { width: "100%", gap: 20 },
  inputGroup: { gap: 8 },
  inputLabel: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#64748b",
    textAlign: "right",
  },
  inputWrapper: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  textInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: "#1e293b",
    fontWeight: "500",
  },
  saveVehicleBtn: {
    backgroundColor: "#4f46e5",
    width: "100%",
    paddingVertical: 16,
    borderRadius: 18,
    flexDirection: "row-reverse",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
  },
  saveVehicleText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  paymentContainer: { width: "100%", gap: 20 },
  paymentSectionHeader: { alignItems: "flex-end", marginBottom: 5 },
  paymentSectionTitle: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  paymentList: { gap: 12 },
  paymentMethodCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 20,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  paymentMethodInfo: { flexDirection: "row", alignItems: "center", gap: 15 },
  paymentMethodText: { alignItems: "flex-end" },
  paymentMethodName: { fontSize: 15, fontWeight: "bold", color: "#1e293b" },
  paymentMethodDetails: { fontSize: 12, color: "#64748b", marginTop: 2 },
  paymentMethodIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  deletePaymentBtn: {
    padding: 8,
    backgroundColor: "#fee2e2",
    borderRadius: 10,
  },
  addPaymentBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 20,
    borderStyle: "dashed",
    borderWidth: 2,
    borderColor: "#e2e8f0",
  },
  addPaymentText: { fontSize: 14, fontWeight: "bold", color: "#4f46e5" },
  paymentNote: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
  },
  paymentNoteText: {
    flex: 1,
    fontSize: 11,
    color: "#94a3b8",
    textAlign: "right",
    lineHeight: 16,
  },
  emptyPayments: { paddingVertical: 30, alignItems: "center", gap: 10 },
  emptyPaymentsText: { fontSize: 14, color: "#94a3b8", fontWeight: "bold" },
  shiftSummary: {
    backgroundColor: "#f8fafc",
    width: "100%",
    borderRadius: 20,
    padding: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  shiftSummaryItem: { alignItems: "center" },
  shiftSummaryLabel: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "bold",
    marginBottom: 5,
  },
  shiftSummaryValue: { fontSize: 24, fontWeight: "900", color: "#1e293b" },
});

export default Profile;
