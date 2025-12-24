
import React from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Wallet, ArrowUpRight, ArrowDownRight, Calendar, TrendingUp } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const Earnings: React.FC = () => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.calendarBtn}>
          <Calendar size={20} color="#64748b" />
        </TouchableOpacity>
        <Text style={styles.title}>الأرباح والمحفظة</Text>
      </View>

      {/* Wallet Card */}
      <View style={styles.walletCard}>
        <View style={styles.walletHeader}>
          <Text style={styles.walletLabel}>الرصيد القابل للسحب</Text>
          <Text style={styles.walletValue}>١,٢٤٠,٥٠ <Text style={styles.currency}>ر.س</Text></Text>
        </View>
        
        <View style={styles.walletActions}>
          <TouchableOpacity style={styles.withdrawBtn}>
            <Text style={styles.withdrawText}>سحب الرصيد</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.detailsBtn}>
            <Text style={styles.detailsText}>تفاصيل المحفظة</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Stats Summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View style={styles.growthBadge}>
            <ArrowUpRight size={12} color="#059669" />
            <Text style={styles.growthText}>+١٢٪</Text>
          </View>
          <Text style={styles.summaryTitle}>نشاط الأسبوع</Text>
        </View>
        
        {/* Placeholder for Chart */}
        <View style={styles.chartPlaceholder}>
          <TrendingUp size={48} color="#e2e8f0" />
          <Text style={styles.chartText}>رسم بياني للأداء</Text>
        </View>
      </View>

      {/* History List */}
      <View style={styles.historySection}>
        <Text style={styles.sectionTitle}>آخر العمليات</Text>
        {[1, 2, 3].map((item, i) => (
          <View key={i} style={styles.historyItem}>
            <View style={styles.historyLeft}>
              <Text style={styles.amountPositive}>+١٢,٠٠ <Text style={styles.currencySmall}>ر.س</Text></Text>
            </View>
            <View style={styles.historyRight}>
              <View style={styles.historyIcon}>
                <ArrowUpRight size={18} color="#059669" />
              </View>
              <View>
                <Text style={styles.historyTitle}>توصيل طلب ORD-٩٩٢{item}</Text>
                <Text style={styles.historyDate}>اليوم، ٢:٣٠ م</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  title: { fontSize: 22, fontWeight: '900', color: '#1e293b' },
  calendarBtn: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  walletCard: {
    backgroundColor: '#1e293b',
    borderRadius: 32,
    padding: 30,
    marginBottom: 24,
    shadowColor: '#1e293b',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  walletHeader: { alignItems: 'center', marginBottom: 25 },
  walletLabel: { color: '#94a3b8', fontSize: 13, marginBottom: 8 },
  walletValue: { color: '#fff', fontSize: 32, fontWeight: '900' },
  currency: { fontSize: 14, color: '#64748b' },
  walletActions: { flexDirection: 'row', gap: 12 },
  withdrawBtn: {
    flex: 1,
    backgroundColor: '#fff',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  withdrawText: { color: '#1e293b', fontWeight: 'bold', fontSize: 14 },
  detailsBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  detailsText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    marginBottom: 24,
  },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  summaryTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  growthText: { color: '#059669', fontSize: 11, fontWeight: 'bold' },
  chartPlaceholder: {
    height: 150,
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chartText: { marginTop: 10, color: '#94a3b8', fontSize: 12, fontWeight: '500' },
  historySection: { gap: 12 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', textAlign: 'right', marginBottom: 8 },
  historyItem: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  historyRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyIcon: {
    backgroundColor: '#ecfdf5',
    padding: 10,
    borderRadius: 12,
  },
  historyTitle: { fontSize: 14, fontWeight: 'bold', color: '#1e293b', textAlign: 'right' },
  historyDate: { fontSize: 11, color: '#94a3b8', textAlign: 'right', marginTop: 2 },
  historyLeft: { alignItems: 'flex-start' },
  amountPositive: { color: '#059669', fontSize: 16, fontWeight: '900' },
  currencySmall: { fontSize: 10, fontWeight: 'normal' },
});

export default Earnings;
