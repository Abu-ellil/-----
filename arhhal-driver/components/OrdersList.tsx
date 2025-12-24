
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Modal, Dimensions, Animated, Easing, RefreshControl } from 'react-native';
import { 
  ShoppingBag, 
  MapPin, 
  Clock, 
  ChevronLeft, 
  Package, 
  FileText, 
  X, 
  Check, 
  Map as MapIcon,
  ArrowUpDown,
  TrendingUp,
  Navigation,
  Timer,
  Zap,
  AlertCircle,
  LayoutGrid,
  ClipboardList,
  AlertTriangle,
  Locate,
  User,
  CheckCircle2,
  UserCheck,
  WifiOff,
  Flame,
  ThumbsDown,
  ThumbsUp,
  RefreshCw
} from 'lucide-react-native';
import { Order, OrderStatus } from '../types';

const { height, width } = Dimensions.get('window');

const UrgencyBadge = ({ createdAt }: { createdAt: string }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const minutesElapsed = Math.floor((new Date().getTime() - new Date(createdAt).getTime()) / 60000);

  useEffect(() => {
    if (minutesElapsed > 20) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.1, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    }
  }, [minutesElapsed]);

  if (minutesElapsed > 20) {
    return (
      <Animated.View style={[styles.urgencyBadge, { backgroundColor: '#fef2f2', borderColor: '#ef4444', transform: [{ scale: pulseAnim }] }]}>
        <Flame size={12} color="#ef4444" fill="#ef4444" />
        <Text style={[styles.urgencyText, { color: '#ef4444' }]}>عاجل جداً</Text>
      </Animated.View>
    );
  }
  if (minutesElapsed > 10) {
    return (
      <View style={[styles.urgencyBadge, { backgroundColor: '#fffbeb', borderColor: '#f59e0b' }]}>
        <AlertCircle size={12} color="#f59e0b" />
        <Text style={[styles.urgencyText, { color: '#b45309' }]}>أولوية عالية</Text>
      </View>
    );
  }
  return (
    <View style={[styles.urgencyBadge, { backgroundColor: '#f0fdf4', borderColor: '#10b981' }]}>
      <Zap size={12} color="#10b981" />
      <Text style={[styles.urgencyText, { color: '#15803d' }]}>طلب جديد</Text>
    </View>
  );
};

const SkeletonCard = () => {
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.4, duration: 1000, useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.storeRow}>
          <Animated.View style={[styles.skeletonIcon, { opacity: pulseAnim }]} />
          <View style={styles.namesColumn}>
            <Animated.View style={[styles.skeletonTextMedium, { width: 120, marginBottom: 8, opacity: pulseAnim }]} />
            <Animated.View style={[styles.skeletonTextSmall, { width: 80, opacity: pulseAnim }]} />
          </View>
        </View>
        <Animated.View style={[styles.skeletonTextLarge, { width: 60, opacity: pulseAnim }]} />
      </View>
      <View style={styles.badgesContainer}>
        <Animated.View style={[styles.skeletonBadge, { width: 70, opacity: pulseAnim }]} />
        <Animated.View style={[styles.skeletonBadge, { width: 90, opacity: pulseAnim }]} />
      </View>
      <View style={styles.cardFooter}>
        <Animated.View style={[styles.skeletonBadge, { width: 120, height: 40, borderRadius: 12, opacity: pulseAnim }]} />
      </View>
    </View>
  );
};

type SortOption = 'time' | 'price' | 'distance';
type FilterType = 'AVAILABLE' | 'MY_ORDERS';

interface OrdersListProps {
  orders: Order[];
  onAccept: (id: string) => void;
  activeOrderId?: string | null;
  onViewActiveOrder?: () => void;
  onRefresh?: () => Promise<void>;
  loading?: boolean;
  isNetworkOffline?: boolean;
}

const OrdersList: React.FC<OrdersListProps> = ({ orders, onAccept, activeOrderId, onViewActiveOrder, onRefresh, loading, isNetworkOffline }) => {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderToAccept, setOrderToAccept] = useState<Order | null>(null);
  const [orderToReject, setOrderToReject] = useState<Order | null>(null);
  const [rejectedIds, setRejectedIds] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('time');
  const [filterType, setFilterType] = useState<FilterType>('AVAILABLE');
  const [refreshing, setRefreshing] = useState(false);

  const filteredAndSortedOrders = useMemo(() => {
    let result = orders.filter(order => {
      if (filterType === 'AVAILABLE') {
        return order.status === OrderStatus.PENDING && !rejectedIds.includes(order.id);
      } else {
        return order.status === OrderStatus.ACCEPTED || order.status === OrderStatus.PICKED_UP;
      }
    });

    return result.sort((a, b) => {
      if (sortBy === 'price') return b.totalPrice - a.totalPrice;
      if (sortBy === 'distance') {
        const distA = parseFloat(a.distance || '0');
        const distB = parseFloat(b.distance || '0');
        return distA - distB;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [orders, sortBy, filterType, rejectedIds]);

  const handleManualRefresh = async () => {
    if (onRefresh) {
      setRefreshing(true);
      await onRefresh();
      setRefreshing(false);
    }
  };

  const handleConfirmReject = () => {
    if (orderToReject) {
      setRejectedIds(prev => [...prev, orderToReject.id]);
      setOrderToReject(null);
    }
  };

  const sortOptions: { id: SortOption; label: string; icon: any }[] = [
    { id: 'time', label: 'الأحدث', icon: Clock },
    { id: 'price', label: 'الأعلى سعراً', icon: TrendingUp },
    { id: 'distance', label: 'الأقرب', icon: Navigation },
  ];

  const getStatusStyle = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PENDING:
        return { label: 'متاح الآن', color: '#10b981', bg: '#dcfce7', icon: Package };
      case OrderStatus.ACCEPTED:
        return { label: 'قيد التوجه', color: '#4f46e5', bg: '#e0e7ff', icon: MapIcon };
      case OrderStatus.PICKED_UP:
        return { label: 'تم الاستلام', color: '#0ea5e9', bg: '#e0f2fe', icon: CheckCircle2 };
      default:
        return { label: 'غير معروف', color: '#64748b', bg: '#f1f5f9', icon: AlertCircle };
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabHeader}>
        <TouchableOpacity 
          onPress={() => setFilterType('AVAILABLE')}
          style={[styles.tabButton, filterType === 'AVAILABLE' && styles.tabButtonActive]}
        >
          <LayoutGrid size={18} color={filterType === 'AVAILABLE' ? '#4f46e5' : '#64748b'} />
          <Text style={[styles.tabText, filterType === 'AVAILABLE' && styles.tabTextActive]}>المتاحة</Text>
          {orders.filter(o => o.status === OrderStatus.PENDING && !rejectedIds.includes(o.id)).length > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{orders.filter(o => o.status === OrderStatus.PENDING && !rejectedIds.includes(o.id)).length}</Text>
            </View>
          )}
        </TouchableOpacity>
        
        <TouchableOpacity 
          onPress={() => setFilterType('MY_ORDERS')}
          style={[styles.tabButton, filterType === 'MY_ORDERS' && styles.tabButtonActive]}
        >
          <ClipboardList size={18} color={filterType === 'MY_ORDERS' ? '#4f46e5' : '#64748b'} />
          <Text style={[styles.tabText, filterType === 'MY_ORDERS' && styles.tabTextActive]}>طلباتي</Text>
          {orders.filter(o => o.status === OrderStatus.ACCEPTED || o.status === OrderStatus.PICKED_UP).length > 0 && (
            <View style={[styles.tabBadge, { backgroundColor: '#4f46e5' }]}>
              <Text style={styles.tabBadgeText}>{orders.filter(o => o.status === OrderStatus.ACCEPTED || o.status === OrderStatus.PICKED_UP).length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <View style={styles.sortBar}>
          <TouchableOpacity 
            style={styles.manualRefreshBtn} 
            onPress={handleManualRefresh}
            disabled={refreshing}
          >
            <RefreshCw size={18} color="#4f46e5" />
          </TouchableOpacity>
          <View style={styles.sortBarRight}>
            <Text style={styles.sortLabel}>ترتيب حسب:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortOptionsScroll}>
              {sortOptions.map((opt) => {
                const Icon = opt.icon;
                const isActive = sortBy === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.sortChip, isActive && styles.sortChipActive]}
                    onPress={() => setSortBy(opt.id)}
                  >
                    <Icon size={14} color={isActive ? '#fff' : '#64748b'} />
                    <Text style={[styles.sortChipLabel, isActive && styles.sortChipLabelActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={handleManualRefresh}
            colors={['#4f46e5']}
            tintColor="#4f46e5"
            title="جاري تحديث الطلبات..."
            titleColor="#4f46e5"
          />
        }
      >
        {isNetworkOffline && (
          <View style={styles.offlineWarning}>
            <WifiOff size={24} color="#ef4444" />
            <View style={styles.offlineWarningTextContainer}>
              <Text style={styles.offlineWarningTitle}>ضعف في الاتصال بالإنترنت</Text>
              <Text style={styles.offlineWarningDesc}>يتم عرض البيانات المحملة مسبقاً فقط. تأكد من الشبكة.</Text>
            </View>
          </View>
        )}

        {loading && !refreshing ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          filteredAndSortedOrders.map((order) => {
            const statusStyle = getStatusStyle(order.status);
            const StatusIcon = statusStyle.icon;
            const isMyActiveOrder = order.id === activeOrderId;
            
            return (
              <TouchableOpacity 
                key={order.id} 
                style={[
                  styles.card, 
                  isMyActiveOrder && styles.activeCardBorder,
                  isNetworkOffline && { opacity: 0.8 }
                ]}
                onPress={() => setSelectedOrder(order)}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.storeRow}>
                    <View style={styles.storeIcon}>
                      <ShoppingBag size={20} color="#4f46e5" />
                    </View>
                    <View style={styles.namesColumn}>
                      <Text style={styles.storeName}>{order.storeName}</Text>
                      <View style={styles.customerRowMain}>
                        <User size={14} color="#64748b" />
                        <Text style={styles.customerNameHero}>{order.customerName}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.priceContainer}>
                    <Text style={styles.priceText}>{order.totalPrice}</Text>
                    <Text style={styles.currency}>جنيه مصري</Text>
                </View>
                </View>

                <View style={styles.badgesContainer}>
                  <UrgencyBadge createdAt={order.createdAt} />
                  <View style={styles.distanceBadgeHighlight}>
                    <Locate size={12} color="#fff" />
                    <Text style={styles.distanceBadgeTextHighlight}>{order.distance || '٣.٥ كم'}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                    <StatusIcon size={12} color={statusStyle.color} />
                    <Text style={[styles.statusBadgeText, { color: statusStyle.color }]}>{statusStyle.label}</Text>
                  </View>
                </View>

                <View style={styles.locRow}>
                  <MapPin size={16} color="#94a3b8" />
                  <Text style={styles.locText} numberOfLines={1}>{order.deliveryLocation.address}</Text>
                </View>

                <View style={styles.cardFooter}>
                  <View style={styles.statsRow}>
                     <View style={styles.statBadge}>
                       <Timer size={14} color="#64748b" />
                       <Text style={styles.statText}>منذ {Math.floor((new Date().getTime() - new Date(order.createdAt).getTime()) / 60000)} د</Text>
                     </View>
                  </View>
                  
                  {isMyActiveOrder ? (
                    <TouchableOpacity style={styles.activeActionBtn} onPress={onViewActiveOrder}>
                      <Text style={styles.activeActionText}>عرض الخريطة</Text>
                      <MapIcon size={16} color="#fff" />
                    </TouchableOpacity>
                  ) : filterType === 'AVAILABLE' ? (
                    <View style={styles.availableActionsRow}>
                      <TouchableOpacity 
                        style={[styles.rejectBtnSmall, isNetworkOffline && { opacity: 0.5 }]} 
                        onPress={() => setOrderToReject(order)}
                        disabled={isNetworkOffline}
                      >
                        <X size={16} color="#ef4444" />
                        <Text style={styles.rejectBtnSmallText}>رفض</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.acceptBtnSmall, isNetworkOffline && { backgroundColor: '#cbd5e1' }]} 
                        onPress={() => setOrderToAccept(order)}
                        disabled={isNetworkOffline}
                      >
                        <Text style={styles.acceptBtnSmallText}>قبول</Text>
                        <Check size={16} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity style={styles.viewDetailAction} onPress={() => setSelectedOrder(order)}>
                      <Text style={styles.viewDetailText}>عرض التفاصيل</Text>
                      <ChevronLeft size={16} color="#4f46e5" />
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {!loading && filteredAndSortedOrders.length === 0 && (
          <View style={styles.empty}>
            <View style={styles.emptyIconContainer}>
              <Package size={48} color="#e2e8f0" />
            </View>
            <Text style={styles.emptyText}>لا توجد طلبات متاحة حالياً</Text>
          </View>
        )}
      </ScrollView>

      {/* Reject Confirmation Modal */}
      <Modal visible={!!orderToReject} transparent animationType="fade">
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmModalContent}>
             <View style={[styles.modalIconBox, { backgroundColor: '#fef2f2' }]}>
               <ThumbsDown size={32} color="#ef4444" />
             </View>
             <Text style={styles.confirmTitle}>استبعاد الطلب؟</Text>
             <Text style={styles.confirmQuestion}>هل أنت متأكد من رغبتك في تجاهل هذا الطلب؟ لن يظهر لك مرة أخرى في القائمة المتاحة.</Text>
             <View style={styles.confirmModalActions}>
                <TouchableOpacity 
                  onPress={handleConfirmReject} 
                  style={[styles.acceptActionBtn, { backgroundColor: '#ef4444' }]}
                >
                  <Text style={styles.acceptActionText}>نعم، استبعاد</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setOrderToReject(null)} style={styles.cancelActionBtn}>
                  <Text style={styles.cancelActionText}>تراجع</Text>
                </TouchableOpacity>
             </View>
          </View>
        </View>
      </Modal>

      {/* Accept Confirmation Modal */}
      <Modal visible={!!orderToAccept} transparent animationType="fade">
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmModalContent}>
             <View style={[styles.modalIconBox, { backgroundColor: '#f0fdf4' }]}>
               <ThumbsUp size={32} color="#10b981" />
             </View>
             <Text style={styles.confirmTitle}>تأكيد قبول الطلب</Text>
             <Text style={styles.confirmQuestion}>هل أنت متأكد من رغبتك في استلام هذا الطلب وبدء رحلة التوصيل؟</Text>
             <View style={styles.confirmModalActions}>
                <TouchableOpacity 
                  onPress={() => {
                    if (orderToAccept) onAccept(orderToAccept.id);
                    setOrderToAccept(null);
                  }} 
                  style={[styles.acceptActionBtn, { backgroundColor: '#10b981' }]}
                >
                  <Text style={styles.acceptActionText}>نعم، أوافق</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setOrderToAccept(null)} style={styles.cancelActionBtn}>
                  <Text style={styles.cancelActionText}>تراجع</Text>
                </TouchableOpacity>
             </View>
          </View>
        </View>
      </Modal>

      {/* Details Modal */}
      <Modal visible={!!selectedOrder} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setSelectedOrder(null)} style={styles.closeBtn}>
                <X size={24} color="#64748b" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>تفاصيل الطلب</Text>
            </View>

            {selectedOrder && (
              <ScrollView showsVerticalScrollIndicator={false} style={styles.modalScroll}>
                <View style={styles.storeSummary}>
                  <Text style={styles.modalStoreName}>{selectedOrder.storeName}</Text>
                  <Text style={styles.modalOrderId}>#{selectedOrder.id}</Text>
                </View>
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <User size={18} color="#4f46e5" />
                    <Text style={styles.sectionTitle}>العميل: {selectedOrder.customerName}</Text>
                  </View>
                  <View style={styles.itemsList}>
                    {selectedOrder.items.map((item, idx) => (
                      <View key={idx} style={styles.itemRow}>
                        <View style={styles.itemDot} />
                        <Text style={styles.itemText}>{item}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <View style={styles.priceSummary}>
                  <Text style={styles.priceLabel}>الإجمالي المستحق</Text>
                  <Text style={styles.priceValue}>{selectedOrder.totalPrice} جنيه مصري</Text>
                </View>
              </ScrollView>
            )}
            
            {selectedOrder?.status === OrderStatus.PENDING && (
              <TouchableOpacity 
                onPress={() => {
                  if (selectedOrder) setOrderToAccept(selectedOrder);
                  setSelectedOrder(null);
                }} 
                style={styles.modalAcceptBtn}
              >
                <Text style={styles.modalAcceptText}>قبول الآن</Text>
                <Check size={20} color="#fff" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { backgroundColor: '#f8fafc', paddingBottom: 15 },
  tabHeader: { flexDirection: 'row-reverse', backgroundColor: '#fff', padding: 8, margin: 20, marginBottom: 0, borderRadius: 16, borderWidth: 1, borderColor: '#f1f5f9' },
  tabButton: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 8, borderRadius: 12 },
  tabButtonActive: { backgroundColor: '#f5f3ff' },
  tabText: { fontSize: 14, fontWeight: 'bold', color: '#64748b' },
  tabTextActive: { color: '#4f46e5' },
  tabBadge: { backgroundColor: '#ef4444', width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center', marginLeft: 4 },
  tabBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  sortBar: { paddingHorizontal: 20, marginTop: 15, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  sortBarRight: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, flex: 1 },
  manualRefreshBtn: { padding: 10, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#f1f5f9', shadowColor: '#000', shadowOpacity: 0.05, elevation: 2 },
  sortLabel: { fontSize: 12, fontWeight: 'bold', color: '#64748b' },
  sortOptionsScroll: { gap: 8 },
  sortChip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: '#f1f5f9' },
  sortChipActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  sortChipLabel: { fontSize: 12, fontWeight: 'bold', color: '#64748b' },
  sortChipLabelActive: { color: '#fff' },
  scrollContent: { padding: 20, paddingBottom: 100 },
  card: { backgroundColor: '#fff', borderRadius: 24, padding: 18, marginBottom: 15, borderWidth: 1, borderColor: '#f1f5f9', elevation: 2, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 10 },
  activeCardBorder: { borderColor: '#4f46e5', borderWidth: 2 },
  cardHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  storeRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  storeIcon: { backgroundColor: '#f5f3ff', padding: 8, borderRadius: 12 },
  namesColumn: { alignItems: 'flex-end' },
  storeName: { fontSize: 12, fontWeight: 'bold', color: '#64748b' },
  customerNameHero: { fontSize: 16, fontWeight: '900', color: '#1e293b' },
  customerRowMain: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, marginTop: 2 },
  priceContainer: { alignItems: 'flex-start' },
  priceText: { fontSize: 22, fontWeight: '900', color: '#4f46e5' },
  currency: { fontSize: 10, color: '#94a3b8', fontWeight: 'bold' },
  badgesContainer: { flexDirection: 'row-reverse', gap: 8, marginBottom: 15 },
  urgencyBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  urgencyText: { fontSize: 11, fontWeight: 'bold' },
  distanceBadgeHighlight: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: '#4f46e5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  distanceBadgeTextHighlight: { fontSize: 11, fontWeight: 'bold', color: '#fff' },
  statusBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusBadgeText: { fontSize: 11, fontWeight: 'bold' },
  locRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, marginBottom: 15 },
  locText: { flex: 1, fontSize: 13, color: '#64748b', textAlign: 'right' },
  cardFooter: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f8fafc', paddingTop: 12 },
  statsRow: { flexDirection: 'row-reverse', gap: 10 },
  statBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: '#f8fafc', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  statText: { fontSize: 11, color: '#1e293b', fontWeight: 'bold' },
  activeActionBtn: { backgroundColor: '#4f46e5', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 12, flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  activeActionText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  availableActionsRow: { flexDirection: 'row-reverse', gap: 10 },
  acceptBtnSmall: { backgroundColor: '#10b981', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  acceptBtnSmallText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  rejectBtnSmall: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#fee2e2' },
  rejectBtnSmallText: { color: '#ef4444', fontSize: 12, fontWeight: 'bold' },
  viewDetailAction: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  viewDetailText: { color: '#4f46e5', fontWeight: 'bold', fontSize: 12 },
  skeletonIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#f1f5f9' },
  skeletonTextSmall: { height: 10, backgroundColor: '#f1f5f9', borderRadius: 5 },
  skeletonTextMedium: { height: 14, backgroundColor: '#f1f5f9', borderRadius: 7 },
  skeletonTextLarge: { height: 20, backgroundColor: '#f1f5f9', borderRadius: 10 },
  skeletonBadge: { height: 20, backgroundColor: '#f1f5f9', borderRadius: 10 },
  offlineWarning: { flexDirection: 'row-reverse', backgroundColor: '#fef2f2', padding: 15, borderRadius: 16, marginBottom: 15, alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#fee2e2' },
  offlineWarningTextContainer: { flex: 1, alignItems: 'flex-end' },
  offlineWarningTitle: { fontSize: 14, fontWeight: 'bold', color: '#ef4444' },
  offlineWarningDesc: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  empty: { paddingVertical: 60, alignItems: 'center' },
  emptyIconContainer: { backgroundColor: '#fff', padding: 20, borderRadius: 30, marginBottom: 15, elevation: 2 },
  emptyText: { color: '#64748b', fontSize: 14, fontWeight: 'bold' },
  confirmOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  confirmModalContent: { backgroundColor: '#fff', width: '100%', maxWidth: 320, borderRadius: 32, padding: 25, alignItems: 'center', elevation: 10 },
  modalIconBox: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  confirmTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b', marginBottom: 8 },
  confirmQuestion: { textAlign: 'center', fontSize: 14, color: '#64748b', marginBottom: 25, lineHeight: 20 },
  confirmModalActions: { width: '100%', gap: 12 },
  acceptActionBtn: { backgroundColor: '#10b981', width: '100%', paddingVertical: 16, borderRadius: 18, alignItems: 'center' },
  acceptActionText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  cancelActionBtn: { width: '100%', paddingVertical: 12, alignItems: 'center' },
  cancelActionText: { color: '#94a3b8', fontWeight: 'bold', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, height: height * 0.7 },
  sheetHandle: { width: 40, height: 5, backgroundColor: '#f1f5f9', borderRadius: 3, alignSelf: 'center', marginBottom: 15 },
  modalHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b' },
  closeBtn: { padding: 5 },
  modalScroll: { flex: 1 },
  storeSummary: { alignItems: 'center', marginBottom: 20 },
  modalStoreName: { fontSize: 20, fontWeight: 'bold', color: '#1e293b' },
  modalOrderId: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  section: { marginBottom: 20 },
  sectionHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#1e293b' },
  itemsList: { backgroundColor: '#f8fafc', borderRadius: 16, padding: 12 },
  itemRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, marginBottom: 6 },
  itemDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4f46e5' },
  itemText: { fontSize: 14, color: '#334155' },
  priceSummary: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  priceLabel: { fontSize: 14, color: '#64748b', fontWeight: 'bold' },
  priceValue: { fontSize: 22, fontWeight: '900', color: '#4f46e5' },
  modalAcceptBtn: { backgroundColor: '#4f46e5', paddingVertical: 16, borderRadius: 18, flexDirection: 'row-reverse', justifyContent: 'center', alignItems: 'center', gap: 10 },
  modalAcceptText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});

export default OrdersList;
