import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import {
  TrendingUp,
  CheckCircle,
  Star,
  Clock,
  MapPin,
  ChevronLeft,
} from "lucide-react-native";
import { Order, DriverStats } from "../types";
import { apiService } from "../services/api";

interface DashboardProps {
  isOnline: boolean;
  activeOrder?: Order;
  onViewOrder: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({
  isOnline,
  activeOrder,
  onViewOrder,
}) => {
  const [stats, setStats] = useState<DriverStats>({
    todayEarnings: 0,
    completedOrders: 0,
    rating: 5.0,
    onlineTime: "0h",
  });

  useEffect(() => {
    const fetchStats = async () => {
      const data = await apiService.getDriverStats("driver_123");
      setStats(data);
    };
    fetchStats();
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={[styles.iconBox, { backgroundColor: "#ecfdf5" }]}>
            <TrendingUp size={20} color="#059669" />
          </View>
          <Text style={styles.statLabel}>أرباح اليوم</Text>
          <Text style={styles.statValue}>
            {(stats.todayEarnings || 0).toLocaleString("ar-SA")}{" "}
            <Text style={styles.statUnit}>ر.س</Text>
          </Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.iconBox, { backgroundColor: "#eef2ff" }]}>
            <CheckCircle size={20} color="#4f46e5" />
          </View>
          <Text style={styles.statLabel}>طلبات مكتملة</Text>
          <Text style={styles.statValue}>
            {(stats.completedOrders || 0).toLocaleString("ar-SA")}
          </Text>
        </View>
      </View>

      {/* Active Order Card */}
      {activeOrder && (
        <View style={styles.activeSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>الطلب الحالي</Text>
            <TouchableOpacity onPress={onViewOrder} style={styles.linkBtn}>
              <Text style={styles.linkText}>عرض الخريطة</Text>
              <ChevronLeft size={16} color="#4f46e5" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={onViewOrder} style={styles.orderCard}>
            <View style={styles.orderHeader}>
              <View>
                <Text style={styles.storeName}>{activeOrder.storeName}</Text>
                <Text style={styles.orderId}>طلب رقم {activeOrder.id}</Text>
              </View>
              <View style={styles.tag}>
                <Text style={styles.tagText}>جاري التوصيل</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.locationRow}>
              <MapPin size={18} color="#94a3b8" />
              <Text style={styles.locationText} numberOfLines={1}>
                {activeOrder.deliveryLocation.address}
              </Text>
            </View>

            <View style={styles.actionBtn}>
              <Text style={styles.actionBtnText}>المتابعة للعميل</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Bonus Card */}
      <View style={styles.bonusCard}>
        <Text style={styles.bonusTitle}>حافز اليوم! 🚀</Text>
        <Text style={styles.bonusDesc}>
          أكمل ٥ طلبات أخرى لتحصل على ٥٠ ر.س إضافية.
        </Text>
        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { width: "60%" }]} />
        </View>
        <Text style={styles.progressText}>متبقي ٢ طلبات فقط</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 100 },
  statsGrid: { flexDirection: "row-reverse", gap: 12, marginBottom: 24 },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    alignItems: "flex-end",
  },
  iconBox: { padding: 10, borderRadius: 14, marginBottom: 12 },
  statLabel: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "600",
    marginBottom: 4,
  },
  statValue: { fontSize: 20, fontWeight: "900", color: "#1e293b" },
  statUnit: { fontSize: 10, fontWeight: "normal", color: "#94a3b8" },
  activeSection: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: "bold", color: "#1e293b" },
  linkBtn: { flexDirection: "row-reverse", alignItems: "center", gap: 4 },
  linkText: { color: "#4f46e5", fontWeight: "bold", fontSize: 14 },
  orderCard: {
    backgroundColor: "#4f46e5",
    borderRadius: 28,
    padding: 24,
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  orderHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  storeName: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  orderId: { color: "#c7d2fe", fontSize: 12, marginTop: 2 },
  tag: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: { color: "#fff", fontSize: 10, fontWeight: "bold" },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
    marginVertical: 16,
  },
  locationRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    marginBottom: 20,
  },
  locationText: { color: "#fff", fontSize: 14, flex: 1, textAlign: "right" },
  actionBtn: {
    backgroundColor: "#fff",
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
  },
  actionBtnText: { color: "#4f46e5", fontWeight: "bold", fontSize: 14 },
  bonusCard: { backgroundColor: "#1e293b", padding: 24, borderRadius: 28 },
  bonusTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  bonusDesc: {
    color: "#94a3b8",
    fontSize: 14,
    marginBottom: 16,
    textAlign: "right",
  },
  progressContainer: {
    height: 6,
    backgroundColor: "#334155",
    borderRadius: 3,
    marginBottom: 8,
  },
  progressBar: { height: "100%", backgroundColor: "#4f46e5", borderRadius: 3 },
  progressText: { color: "#64748b", fontSize: 11, textAlign: "right" },
});

export default Dashboard;
