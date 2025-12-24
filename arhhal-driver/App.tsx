import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  SafeAreaView,
  StatusBar,
  Platform,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Bell, WifiOff, AlertCircle, RefreshCw } from "lucide-react-native";
import NetInfo from "@react-native-community/netinfo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Dashboard from "./components/Dashboard";
import ActiveOrder from "./components/ActiveOrder";
import OrdersList from "./components/OrdersList";
import Earnings from "./components/Earnings";
import Profile from "./components/Profile";
import Navigation from "./components/Navigation";
import DriverVerification from "./components/DriverVerification";
import InAppNotification from "./components/InAppNotification";
import { Order, OrderStatus } from "./types";
import { apiService } from "./services/api";
import { NotificationService } from "./services/NotificationService";

interface QueuedAction {
  type: "status_update";
  id: string;
  status: OrderStatus;
  timestamp: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [isOnline, setIsOnline] = useState(true);
  const [isNetworkOnline, setIsNetworkOnline] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [queuedActions, setQueuedActions] = useState<QueuedAction[]>([]);
  const [newOrderAlert, setNewOrderAlert] = useState<Order | null>(null);

  const previousOrdersRef = useRef<string[]>([]);
  const DRIVER_ID = "driver_123";

  // Monitor Network Connectivity
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsNetworkOnline(state.isConnected ?? true);
    });

    // Load cached orders and queued actions
    const loadCachedData = async () => {
      try {
        const cachedOrders = await AsyncStorage.getItem("cached_orders");
        if (cachedOrders) {
          const parsed = JSON.parse(cachedOrders);
          setOrders(parsed);
          const active = parsed.find(
            (o: Order) =>
              o.status === OrderStatus.ACCEPTED ||
              o.status === OrderStatus.PICKED_UP
          );
          if (active) setActiveOrderId(active.id);
        }

        const savedQueue = await AsyncStorage.getItem("offline_sync_queue");
        if (savedQueue) setQueuedActions(JSON.parse(savedQueue));
      } catch (error) {
        console.error("Error loading cached data:", error);
      }
    };

    loadCachedData();

    return unsubscribe;
  }, []);

  // Save state to cache
  useEffect(() => {
    const saveOrders = async () => {
      if (orders.length > 0) {
        try {
          await AsyncStorage.setItem("cached_orders", JSON.stringify(orders));
        } catch (error) {
          console.error("Error saving orders:", error);
        }
      }
    };
    saveOrders();
  }, [orders]);

  useEffect(() => {
    const saveQueue = async () => {
      try {
        await AsyncStorage.setItem(
          "offline_sync_queue",
          JSON.stringify(queuedActions)
        );
      } catch (error) {
        console.error("Error saving queue:", error);
      }
    };
    saveQueue();
  }, [queuedActions]);

  // Sync queued actions when online
  useEffect(() => {
    if (isNetworkOnline && queuedActions.length > 0 && !syncing) {
      processSyncQueue();
    }
  }, [isNetworkOnline, queuedActions]);

  const processSyncQueue = async () => {
    setSyncing(true);
    const actions = [...queuedActions];
    const failedActions: QueuedAction[] = [];

    for (const action of actions) {
      try {
        if (action.type === "status_update") {
          const success = await apiService.updateOrderStatus(
            action.id,
            action.status
          );
          if (!success) failedActions.push(action);
        }
      } catch (e) {
        failedActions.push(action);
      }
    }

    setQueuedActions(failedActions);
    setSyncing(false);
    if (failedActions.length === 0 && actions.length > 0) {
      Alert.alert("تمت المزامنة", "تم تحديث كافة البيانات المؤجلة بنجاح.");
    }
  };

  // Check for daily verification
  useEffect(() => {
    const checkVerification = async () => {
      const today = new Date().toDateString();
      try {
        const lastVerification = await AsyncStorage.getItem(
          "last_verification_date"
        );

        if (lastVerification !== today) {
          setNeedsVerification(true);
        }
      } catch (error) {
        console.error("Error checking verification:", error);
      }
    };

    checkVerification();
    NotificationService.requestPermission();
  }, []);

  const fetchOrders = async (isBackground = false) => {
    if (!isNetworkOnline) return;
    if (!isBackground) setLoading(true);
    try {
      const data = await apiService.getAvailableOrders();

      if (isOnline && !activeOrderId) {
        // Find truly new pending orders that weren't in the previous poll
        const newPendingOrders = data.filter(
          (order) =>
            order.status === OrderStatus.PENDING &&
            !previousOrdersRef.current.includes(order.id)
        );

        if (newPendingOrders.length > 0) {
          // Show the most recent one as an in-app alert
          setNewOrderAlert(newPendingOrders[0]);

          // Also trigger system notification
          newPendingOrders.forEach((order) => {
            NotificationService.showNewOrderNotification(order, (id) => {
              setActiveTab("orders");
              handleAcceptOrder(id);
            });
          });
        }
      }

      previousOrdersRef.current = data.map((o) => o.id);
      setOrders(data);
    } catch (error) {
      console.error("Polling error", error);
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  useEffect(() => {
    if (!needsVerification) {
      fetchOrders();
      const interval = setInterval(() => {
        if (isOnline && isNetworkOnline) fetchOrders(true);
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [isOnline, activeOrderId, needsVerification, isNetworkOnline]);

  const handleVerified = async (imageUri: string) => {
    try {
      await AsyncStorage.setItem("daily_selfie", imageUri);
      await AsyncStorage.setItem(
        "last_verification_date",
        new Date().toDateString()
      );
    } catch (error) {
      console.error("Error saving verification:", error);
    }
    setNeedsVerification(false);
  };

  const currentActiveOrder = orders.find((o) => o.id === activeOrderId);

  const handleAcceptOrder = async (id: string) => {
    if (!isNetworkOnline) {
      Alert.alert(
        "فشل الاتصال",
        "لا يمكن قبول طلبات جديدة بدون إنترنت لضمان عدم ازدواجية الطلب."
      );
      return;
    }
    const success = await apiService.acceptOrder(id, DRIVER_ID);
    if (success) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === id ? { ...o, status: OrderStatus.ACCEPTED } : o
        )
      );
      setActiveOrderId(id);
      setActiveTab("map");
      setNewOrderAlert(null); // Clear alert if accepted
    } else {
      Alert.alert("خطأ", "لم نتمكن من قبول الطلب، ربما تم قبوله من سائق آخر.");
      setNewOrderAlert(null);
    }
  };

  const handleUpdateStatus = async (id: string, status: OrderStatus) => {
    // Optimistic Update
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));

    if (!isNetworkOnline) {
      setQueuedActions((prev) => [
        ...prev,
        { type: "status_update", id, status, timestamp: Date.now() },
      ]);
      if (status === OrderStatus.DELIVERED) {
        setActiveOrderId(null);
        setActiveTab("earnings");
        Alert.alert(
          "وضع الأوفلاين",
          "تم حفظ التحديث محلياً، سيتم تأكيد التوصيل فور عودة الإنترنت."
        );
      }
      return;
    }

    setSyncing(true);
    const success = await apiService.updateOrderStatus(id, status);
    setSyncing(false);

    if (success) {
      if (status === OrderStatus.DELIVERED) {
        setActiveOrderId(null);
        setActiveTab("earnings");
        Alert.alert("تم التوصيل!", "تمت إضافة الأرباح إلى محفظتك.");
      }
    } else {
      // Revert optimistic update on failure if online
      fetchOrders();
      Alert.alert(
        "خطأ",
        "فشل تحديث الحالة في النظام. سنحاول مرة أخرى تلقائياً."
      );
      setQueuedActions((prev) => [
        ...prev,
        { type: "status_update", id, status, timestamp: Date.now() },
      ]);
    }
  };

  if (needsVerification) {
    return <DriverVerification onVerified={handleVerified} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* In-App Notifications */}
      <InAppNotification
        order={newOrderAlert}
        onAccept={handleAcceptOrder}
        onDismiss={() => setNewOrderAlert(null)}
      />

      {/* Network Banners */}
      {!isNetworkOnline && (
        <View style={styles.networkBanner}>
          <WifiOff size={16} color="#fff" />
          <Text style={styles.networkBannerText}>
            أنت في وضع عدم الاتصال (الأوفلاين). سيتم حفظ تغييراتك ومزامنتها
            لاحقاً.
          </Text>
        </View>
      )}

      {syncing && isNetworkOnline && (
        <View style={[styles.networkBanner, { backgroundColor: "#4f46e5" }]}>
          <RefreshCw size={14} color="#fff" style={styles.rotateIcon} />
          <Text style={styles.networkBannerText}>
            جاري مزامنة التحديثات المعلقة...
          </Text>
        </View>
      )}

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => fetchOrders()}
            disabled={!isNetworkOnline}
          >
            <Bell size={24} color={isNetworkOnline ? "#64748b" : "#cbd5e1"} />
            {isNetworkOnline &&
              orders.some((o) => o.status === OrderStatus.PENDING) && (
                <View style={styles.badge} />
              )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => setIsOnline(!isOnline)}
          disabled={!isNetworkOnline}
          style={[
            styles.statusToggle,
            isOnline ? styles.onlineBg : styles.offlineBg,
            !isNetworkOnline && { opacity: 0.5 },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              isOnline ? styles.onlineText : styles.offlineText,
            ]}
          >
            {isOnline ? "متصل الآن" : "غير متصل"}
          </Text>
          <View
            style={[
              styles.statusDot,
              isOnline ? styles.onlineDot : styles.offlineDot,
            ]}
          />
        </TouchableOpacity>

        <Text style={styles.logoText}>أرحال</Text>
      </View>

      <View style={styles.content}>
        {loading &&
        activeTab !== "orders" &&
        activeTab !== "map" &&
        isNetworkOnline ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4f46e5" />
            <Text style={styles.loadingText}>جاري تحديث البيانات...</Text>
          </View>
        ) : (
          <>
            {activeTab === "home" && (
              <Dashboard
                isOnline={isOnline}
                activeOrder={currentActiveOrder}
                onViewOrder={() => setActiveTab("map")}
              />
            )}
            {activeTab === "orders" && (
              <OrdersList
                orders={orders}
                onAccept={handleAcceptOrder}
                activeOrderId={activeOrderId}
                onViewActiveOrder={() => setActiveTab("map")}
                onRefresh={() => fetchOrders(true)}
                loading={loading && isNetworkOnline}
                isNetworkOffline={!isNetworkOnline}
              />
            )}
            {activeTab === "map" && (
              <ActiveOrder
                order={currentActiveOrder}
                onUpdateStatus={handleUpdateStatus}
                onBrowse={() => setActiveTab("orders")}
                isNetworkOffline={!isNetworkOnline}
              />
            )}
            {activeTab === "earnings" && <Earnings />}
            {activeTab === "profile" && <Profile />}
          </>
        )}
      </View>

      <Navigation
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        hasActiveOrder={!!currentActiveOrder}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  networkBanner: {
    backgroundColor: "#ef4444",
    paddingVertical: 10,
    paddingHorizontal: 20,
    flexDirection: "row-reverse",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    zIndex: 1000,
  },
  networkBannerText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "bold",
    textAlign: "center",
    flex: 1,
  },
  header: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    marginTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  logoText: { fontSize: 22, fontWeight: "900", color: "#1e293b" },
  headerLeft: { flexDirection: "row", alignItems: "center" },
  notificationBtn: { padding: 8, backgroundColor: "#f1f5f9", borderRadius: 12 },
  badge: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    backgroundColor: "#ef4444",
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  statusToggle: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 8,
  },
  statusText: { fontSize: 12, fontWeight: "bold" },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  onlineBg: { backgroundColor: "#ecfdf5" },
  offlineBg: { backgroundColor: "#f1f5f9" },
  onlineText: { color: "#059669" },
  offlineText: { color: "#64748b" },
  onlineDot: { backgroundColor: "#10b981" },
  offlineDot: { backgroundColor: "#94a3b8" },
  content: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 15, color: "#64748b", fontWeight: "bold" },
  rotateIcon: {
    // Note: React Native doesn't support generic infinite animation in styles easily without Animated API
    // but we can imply rotation or use a simpler visual cue.
  },
});
