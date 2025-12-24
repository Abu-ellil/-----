import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
  Dimensions,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Easing,
  FlatList,
  Alert,
  ActivityIndicator,
  Linking,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  MapPin,
  Phone,
  MessageSquare,
  Camera,
  BrainCircuit,
  Navigation as NavIcon,
  Check,
  Car,
  Clock,
  Info,
  Send,
  X,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  LocateFixed,
  Zap,
  AlertTriangle,
  ShoppingBag,
  ArrowUp,
  ArrowUpRight,
  ArrowUpLeft,
  CornerUpRight,
  CornerUpLeft,
  List,
  WifiOff,
  ChevronDown,
  ChevronUp,
  Database,
  Map as MapIconUI,
  Download,
  HardDrive,
} from "lucide-react-native";
import MapView, {
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
  UrlTile,
} from "react-native-maps";
import { Order, OrderStatus, Message } from "../types";
import { GoogleGenAI } from "@google/genai";
import { apiService } from "../services/api";
import { MapTileCacheService } from "../services/MapTileCacheService";

const { width, height } = Dimensions.get("window");

// Dark theme map style for Google Maps
const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#1d2c4d" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8ec3b9" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1a3646" }] },
  {
    featureType: "administrative.country",
    elementType: "geometry.stroke",
    stylers: [{ color: "#4b6878" }],
  },
  {
    featureType: "administrative.land_parcel",
    elementType: "labels.text.fill",
    stylers: [{ color: "#64779e" }],
  },
  {
    featureType: "administrative.province",
    elementType: "geometry.stroke",
    stylers: [{ color: "#4b6878" }],
  },
  {
    featureType: "landscape.man_made",
    elementType: "geometry.stroke",
    stylers: [{ color: "#334e87" }],
  },
  {
    featureType: "landscape.natural",
    elementType: "geometry",
    stylers: [{ color: "#023e58" }],
  },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#283d6a" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#6f9ba5" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#1d2c4d" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry.fill",
    stylers: [{ color: "#023e58" }],
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.fill",
    stylers: [{ color: "#3C7680" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#304a7d" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#98a5be" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#1d2c4d" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#2c6675" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#255766" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.fill",
    stylers: [{ color: "#b0d5ce" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#023e58" }],
  },
  {
    featureType: "transit",
    elementType: "labels.text.fill",
    stylers: [{ color: "#98a5be" }],
  },
  {
    featureType: "transit",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#1d2c4d" }],
  },
  {
    featureType: "transit.line",
    elementType: "geometry.fill",
    stylers: [{ color: "#283d6a" }],
  },
  {
    featureType: "transit.station",
    elementType: "geometry",
    stylers: [{ color: "#3a4762" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0e1626" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#4e6d70" }],
  },
];

interface NavStep {
  instruction: string;
  distance: string;
  icon: any;
  type: string;
}

interface ActiveOrderProps {
  order?: Order;
  onUpdateStatus: (id: string, status: OrderStatus) => void;
  onBrowse: () => void;
  isNetworkOffline?: boolean;
}

const ActiveOrder: React.FC<ActiveOrderProps> = ({
  order,
  onUpdateStatus,
  onBrowse,
  isNetworkOffline,
}) => {
  const [showPOD, setShowPOD] = useState(false);
  const [showNavSteps, setShowNavSteps] = useState(false);
  const [expandStepsInSheet, setExpandStepsInSheet] = useState(false);
  const [aiTip, setAiTip] = useState("تحليل المسار والزحام...");
  const [eta, setEta] = useState<number | null>(null);
  const [trafficStatus, setTrafficStatus] = useState("حركة مرور طبيعية");
  const [navSteps, setNavSteps] = useState<NavStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isUsingOfflineData, setIsUsingOfflineData] = useState(false);
  const [isCachingTiles, setIsCachingTiles] = useState(false);
  const [tilesCached, setTilesCached] = useState(false);

  const [driverLocation, setDriverLocation] = useState({
    latitude: 24.7136,
    longitude: 46.6753,
  });

  const mapRef = useRef<MapView>(null);
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const cachingAnim = useRef(new Animated.Value(0)).current;
  const warningAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (order && !isNetworkOffline) {
      const cacheData = {
        order,
        navSteps,
        lastUpdated: Date.now(),
      };
      AsyncStorage.setItem(
        `offline_map_${order.id}`,
        JSON.stringify(cacheData)
      );

      if (!tilesCached && !isCachingTiles) {
        startCachingTiles();
      }
    }
  }, [order, navSteps, isNetworkOffline]);

  useEffect(() => {
    if (isNetworkOffline) {
      Animated.spring(warningAnim, {
        toValue: 1,
        useNativeDriver: true,
        friction: 8,
      }).start();
    } else {
      Animated.timing(warningAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isNetworkOffline]);

  const startCachingTiles = async () => {
    if (!order) return;
    setIsCachingTiles(true);
    Animated.timing(cachingAnim, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: false,
    }).start();

    try {
      await MapTileCacheService.cacheRouteTiles([
        { lat: driverLocation.latitude, lng: driverLocation.longitude },
        { lat: order.pickupLocation.lat, lng: order.pickupLocation.lng },
        { lat: order.deliveryLocation.lat, lng: order.deliveryLocation.lng },
      ]);
      setTilesCached(true);
    } catch (e) {
      console.error("Tile caching failed", e);
    } finally {
      setIsCachingTiles(false);
    }
  };

  const handleCallCustomer = () => {
    const phoneNumber = order?.customerPhone || "0500000000";
    const url = `tel:${phoneNumber}`;

    Linking.canOpenURL(url)
      .then((supported) => {
        if (!supported) {
          Alert.alert("خطأ", "الاتصال غير مدعوم على هذا الجهاز");
        } else {
          return Linking.openURL(url);
        }
      })
      .catch((err) => console.error("An error occurred", err));
  };

  useEffect(() => {
    const loadOfflineData = async () => {
      if (isNetworkOffline && order) {
        const cached = await AsyncStorage.getItem(`offline_map_${order.id}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          setNavSteps(parsed.navSteps);
          setIsUsingOfflineData(true);
        }
      } else {
        setIsUsingOfflineData(false);
      }
    };
    loadOfflineData();
  }, [isNetworkOffline, order?.id]);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  const calculateEta = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    const baseTimeMinutes = (distance / 40) * 60;
    const trafficFactor = isNetworkOffline ? 1.4 : 1.2 + Math.random() * 0.6;
    return Math.round(baseTimeMinutes * trafficFactor);
  };

  useEffect(() => {
    if (order && order.status === OrderStatus.PICKED_UP) {
      const interval = setInterval(() => {
        setDriverLocation((prev) => {
          const nextLat =
            prev.latitude + (order.deliveryLocation.lat - prev.latitude) * 0.05;
          const nextLng =
            prev.longitude +
            (order.deliveryLocation.lng - prev.longitude) * 0.05;
          const newEta = calculateEta(
            nextLat,
            nextLng,
            order.deliveryLocation.lat,
            order.deliveryLocation.lng
          );
          setEta(newEta);

          if (navSteps.length > 0 && Math.random() > 0.8) {
            setCurrentStepIndex((prevIdx) => (prevIdx + 1) % navSteps.length);
          }

          return { latitude: nextLat, longitude: nextLng };
        });
      }, 3000);
      return () => clearInterval(interval);
    } else if (order) {
      setEta(
        calculateEta(
          driverLocation.latitude,
          driverLocation.longitude,
          order.pickupLocation.lat,
          order.pickupLocation.lng
        )
      );
    }
  }, [order, navSteps, isNetworkOffline]);

  useEffect(() => {
    if (order && !isNetworkOffline) {
      const fetchAiInsightsAndRoute = async () => {
        try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const prompt = `أنت مساعد ملاحة ذكي لسائق توصيل في السعودية. الوجهة: ${order.deliveryLocation.address}.
          قم بتوليد 5 خطوات ملاحة منطقية (Turn-by-turn). أعد النتيجة بصيغة JSON:
          { "tip": "نصيحة زحام", "traffic": "حالة الزحام", "steps": [ {"instruction": "نص", "distance": "متر", "type": "right"} ] }`;

          const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: { responseMimeType: "application/json" },
          });

          const result = JSON.parse(response.text || "{}");
          setAiTip(result.tip || "اسلك الطريق السريع لتوفير الوقت.");
          setTrafficStatus(result.traffic || "حركة مرور طبيعية");

          const iconsMap: any = {
            straight: ArrowUp,
            right: CornerUpRight,
            left: CornerUpLeft,
            "u-turn": ArrowUp,
          };

          const steps = (result.steps || []).map((s: any) => ({
            instruction: s.instruction,
            distance: s.distance,
            type: s.type,
            icon: iconsMap[s.type] || ArrowUp,
          }));

          setNavSteps(steps.length > 0 ? steps : getDefaultSteps());
        } catch (err) {
          setNavSteps(getDefaultSteps());
        }
      };
      fetchAiInsightsAndRoute();
    }
  }, [order?.id, order?.status, isNetworkOffline]);

  const getDefaultSteps = () => [
    {
      instruction: "اتجه للأمام لمسافة 1.2 كم",
      distance: "1.2 كم",
      type: "straight",
      icon: ArrowUp,
    },
    {
      instruction: "انعطف يميناً عند الإشارة",
      distance: "300 م",
      type: "right",
      icon: CornerUpRight,
    },
    {
      instruction: "وصلت لموقع العميل",
      distance: "50 م",
      type: "straight",
      icon: CheckCircle2,
    },
  ];

  const recenterMap = () => {
    mapRef.current?.animateToRegion(
      {
        ...driverLocation,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      1000
    );
  };

  if (!order) {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIcon}>
          <NavIcon size={48} color="#4f46e5" />
        </View>
        <Text style={styles.emptyTitle}>لا توجد رحلة نشطة</Text>
        <Text style={styles.emptyDesc}>تصفح الطلبات القريبة منك للبدء</Text>
        <TouchableOpacity onPress={onBrowse} style={styles.browseBtn}>
          <Text style={styles.browseBtnText}>استعراض الطلبات</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentStep = navSteps[currentStepIndex];

  return (
    <View style={styles.container}>
      <View style={styles.mapView}>
        <Animated.View
          style={[
            styles.offlineAlertBanner,
            {
              transform: [
                {
                  translateY: warningAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-100, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <AlertTriangle size={20} color="#fff" />
          <View style={styles.offlineAlertTextContainer}>
            <Text style={styles.offlineAlertTitle}>
              تنبيه: لا يوجد اتصال بالإنترنت
            </Text>
            <Text style={styles.offlineAlertDesc}>
              بيانات الملاحة والزحام قد تكون قديمة أو غير متوفرة حالياً.
            </Text>
          </View>
        </Animated.View>

        <View style={styles.floatingBadgesContainer}>
          {(isNetworkOffline || isUsingOfflineData) && (
            <View
              style={[styles.floatingBadge, { backgroundColor: "#334155" }]}
            >
              <Database size={12} color="#fff" />
              <Text style={styles.badgeText}>بيانات الخريطة مخزنة</Text>
            </View>
          )}
          {tilesCached && (
            <View
              style={[styles.floatingBadge, { backgroundColor: "#10b981" }]}
            >
              <HardDrive size={12} color="#fff" />
              <Text style={styles.badgeText}>الخريطة جاهزة للأوفلاين</Text>
            </View>
          )}
          {isCachingTiles && (
            <View
              style={[styles.floatingBadge, { backgroundColor: "#4f46e5" }]}
            >
              <ActivityIndicator
                size="small"
                color="#fff"
                style={{ marginRight: 5 }}
              />
              <Text style={styles.badgeText}>جاري حفظ الخريطة...</Text>
              <Animated.View
                style={[
                  styles.cachingProgress,
                  {
                    width: cachingAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0%", "100%"],
                    }),
                  },
                ]}
              />
            </View>
          )}
        </View>

        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          customMapStyle={darkMapStyle}
          style={[styles.map, isNetworkOffline && styles.offlineMapDim]}
          initialRegion={{
            latitude:
              (order.pickupLocation.lat + order.deliveryLocation.lat) / 2,
            longitude:
              (order.pickupLocation.lng + order.deliveryLocation.lng) / 2,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
        >
          {tilesCached && (
            <UrlTile
              urlTemplate="https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}.png"
              shouldReplaceMapContent={isNetworkOffline}
            />
          )}

          <Marker
            coordinate={{
              latitude: order.pickupLocation.lat,
              longitude: order.pickupLocation.lng,
            }}
          >
            <View style={[styles.customMarker, { backgroundColor: "#4f46e5" }]}>
              <ShoppingBag size={14} color="#fff" />
            </View>
          </Marker>

          <Marker
            coordinate={{
              latitude: order.deliveryLocation.lat,
              longitude: order.deliveryLocation.lng,
            }}
          >
            <View style={[styles.customMarker, { backgroundColor: "#ef4444" }]}>
              <MapPin size={14} color="#fff" />
            </View>
          </Marker>

          <Marker coordinate={driverLocation} flat anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.driverMarkerContainer}>
              <Animated.View
                style={[
                  styles.pulseRing,
                  {
                    transform: [
                      {
                        scale: pulseAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 2.5],
                        }),
                      },
                    ],
                    opacity: pulseAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 0],
                    }),
                  },
                ]}
              />
              <View style={styles.driverDotOuter}>
                <View style={styles.driverDotInner}>
                  <Car size={16} color="#fff" />
                </View>
              </View>
            </View>
          </Marker>

          <Polyline
            coordinates={[
              driverLocation,
              {
                latitude: order.pickupLocation.lat,
                longitude: order.pickupLocation.lng,
              },
            ]}
            strokeColor="#4f46e5"
            strokeWidth={4}
          />
        </MapView>

        {currentStep && (
          <View
            style={[
              styles.navBanner,
              isNetworkOffline && { backgroundColor: "#334155" },
            ]}
          >
            <View
              style={[
                styles.navStepIconBox,
                isNetworkOffline && { backgroundColor: "#64748b" },
              ]}
            >
              <currentStep.icon size={28} color="#fff" />
            </View>
            <View style={styles.navStepTextContainer}>
              <Text style={styles.navStepInstruction}>
                {currentStep.instruction}
              </Text>
              <Text style={styles.navStepDistance}>
                {currentStep.distance} متبقية
              </Text>
            </View>
            <TouchableOpacity
              style={styles.navStepsToggle}
              onPress={() => setShowNavSteps(true)}
            >
              <List size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.mapControls}>
          <TouchableOpacity style={styles.controlBtn} onPress={recenterMap}>
            <LocateFixed size={24} color="#4f46e5" />
          </TouchableOpacity>
          {!tilesCached && !isNetworkOffline && (
            <TouchableOpacity
              style={[styles.controlBtn, { backgroundColor: "#4f46e5" }]}
              onPress={startCachingTiles}
            >
              <Download size={24} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        <View
          style={[
            styles.aiOverlay,
            isNetworkOffline && styles.offlineAiOverlay,
          ]}
        >
          <View
            style={[
              styles.aiIcon,
              isNetworkOffline && { backgroundColor: "#ef4444" },
            ]}
          >
            {isNetworkOffline ? (
              <WifiOff size={18} color="#fff" />
            ) : (
              <BrainCircuit size={18} color="#fff" />
            )}
          </View>
          <View style={styles.aiTextContent}>
            <View style={styles.trafficBadge}>
              <Info size={10} color="#4f46e5" />
              <Text style={styles.trafficText}>
                {isNetworkOffline ? "بيانات مخزنة (أوفلاين)" : trafficStatus}
              </Text>
            </View>
            <Text style={styles.aiTipText}>
              {isNetworkOffline
                ? "استخدم الملاحة المحملة مسبقاً بناءً على البيانات المخزنة."
                : aiTip}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.sheetHandle} />

        <View style={styles.etaContainer}>
          <View style={styles.etaItem}>
            <Text style={styles.etaLabel}>
              {order.status === OrderStatus.ACCEPTED
                ? "وصول للمتجر"
                : "وصول للعميل"}
            </Text>
            <View style={styles.etaValueRow}>
              <Clock size={20} color="#1e293b" />
              <Text style={styles.etaValue}>{eta || "--"} دقيقة</Text>
            </View>
          </View>
          <View style={styles.etaDivider} />
          <View style={styles.etaItem}>
            <Text style={styles.etaLabel}>المسافة المتبقية</Text>
            <Text style={styles.etaValue}>٣,٤ كم</Text>
          </View>
        </View>

        <View style={styles.navPreviewSection}>
          <TouchableOpacity
            style={styles.navPreviewHeader}
            onPress={() => setExpandStepsInSheet(!expandStepsInSheet)}
          >
            <View style={styles.navPreviewTitleRow}>
              <MapIconUI size={16} color="#4f46e5" />
              <Text style={styles.navPreviewTitle}>دليل الطريق (أوفلاين)</Text>
            </View>
            {expandStepsInSheet ? (
              <ChevronDown size={18} color="#64748b" />
            ) : (
              <ChevronUp size={18} color="#64748b" />
            )}
          </TouchableOpacity>

          <View
            style={[
              styles.stepsPreviewContainer,
              !expandStepsInSheet && { height: 75 },
            ]}
          >
            {navSteps
              .slice(
                currentStepIndex,
                currentStepIndex + (expandStepsInSheet ? 5 : 1)
              )
              .map((step, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.sheetStepRow,
                    idx === 0 && styles.currentSheetStep,
                  ]}
                >
                  <View style={styles.sheetStepIcon}>
                    <step.icon
                      size={16}
                      color={idx === 0 ? "#4f46e5" : "#94a3b8"}
                    />
                  </View>
                  <View style={styles.sheetStepTextContent}>
                    <Text
                      style={[
                        styles.sheetStepInstruction,
                        idx === 0 && styles.currentStepText,
                      ]}
                      numberOfLines={1}
                    >
                      {step.instruction}
                    </Text>
                    <Text style={styles.sheetStepDistance}>
                      {step.distance}
                    </Text>
                  </View>
                </View>
              ))}
          </View>
        </View>

        <View style={styles.sheetHeader}>
          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>{order.customerName}</Text>
            <Text style={styles.storeDetail}>
              {order.storeName} • {order.totalPrice} جنيه مصري
            </Text>
          </View>
          <View style={styles.contactRow}>
            <TouchableOpacity
              style={[styles.contactBtn, { backgroundColor: "#f0fdf4" }]}
              onPress={handleCallCustomer}
            >
              <Phone size={20} color="#16a34a" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.contactBtn, { backgroundColor: "#eef2ff" }]}
              onPress={() =>
                !isNetworkOffline &&
                Alert.alert("محادثة", "جاري فتح المحادثة...")
              }
              disabled={isNetworkOffline}
            >
              <MessageSquare
                size={20}
                color={isNetworkOffline ? "#cbd5e1" : "#4f46e5"}
              />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          onPress={() =>
            order.status === OrderStatus.ACCEPTED
              ? onUpdateStatus(order.id, OrderStatus.PICKED_UP)
              : setShowPOD(true)
          }
          style={styles.mainActionBtn}
        >
          <Text style={styles.mainActionText}>
            {order.status === OrderStatus.ACCEPTED
              ? "تأكيد استلام الطلب"
              : "إتمام التوصيل"}
          </Text>
          <Check size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <Modal visible={showNavSteps} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.navStepsSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => setShowNavSteps(false)}
                style={styles.closeBtn}
              >
                <X size={24} color="#64748b" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>خطوات الطريق</Text>
            </View>
            <FlatList
              data={navSteps}
              keyExtractor={(_, index) => index.toString()}
              renderItem={({ item, index }) => (
                <View
                  style={[
                    styles.navStepRow,
                    index === currentStepIndex && styles.navStepRowActive,
                  ]}
                >
                  <View
                    style={[
                      styles.navStepIconCircle,
                      index === currentStepIndex
                        ? { backgroundColor: "#4f46e5" }
                        : { backgroundColor: "#f1f5f9" },
                    ]}
                  >
                    <item.icon
                      size={20}
                      color={index === currentStepIndex ? "#fff" : "#64748b"}
                    />
                  </View>
                  <View style={styles.navStepDetails}>
                    <Text
                      style={[
                        styles.navStepTextMain,
                        index === currentStepIndex && {
                          color: "#4f46e5",
                          fontWeight: "bold",
                        },
                      ]}
                    >
                      {item.instruction}
                    </Text>
                    <Text style={styles.navStepDistText}>{item.distance}</Text>
                  </View>
                  {index < currentStepIndex && (
                    <Check size={18} color="#10b981" />
                  )}
                </View>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapView: { flex: 1, position: "relative" },
  map: { width: "100%", height: "100%" },
  offlineMapDim: { opacity: 0.8 },
  offlineAlertBanner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "#f59e0b",
    flexDirection: "row-reverse",
    padding: 12,
    paddingTop: Platform.OS === "ios" ? 40 : 12,
    alignItems: "center",
    zIndex: 100,
    gap: 12,
    elevation: 10,
  },
  offlineAlertTextContainer: { flex: 1, alignItems: "flex-end" },
  offlineAlertTitle: { color: "#fff", fontSize: 13, fontWeight: "900" },
  offlineAlertDesc: {
    color: "#fff",
    fontSize: 10,
    marginTop: 2,
    opacity: 0.9,
    textAlign: "right",
  },
  floatingBadgesContainer: {
    position: "absolute",
    top: 90,
    left: 20,
    right: 20,
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 8,
    zIndex: 20,
  },
  floatingBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    overflow: "hidden",
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "bold" },
  cachingProgress: {
    position: "absolute",
    bottom: 0,
    left: 0,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  customMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#fff",
    elevation: 4,
  },
  driverMarkerContainer: {
    justifyContent: "center",
    alignItems: "center",
    width: 60,
    height: 60,
  },
  pulseRing: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#4f46e5",
  },
  driverDotOuter: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(79, 70, 229, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  driverDotInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#4f46e5",
    borderWidth: 2,
    borderColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
  },
  mapControls: { position: "absolute", bottom: 30, left: 20, gap: 12 },
  controlBtn: {
    backgroundColor: "#fff",
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 6,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  aiOverlay: {
    position: "absolute",
    top: 140,
    left: 20,
    right: 20,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 24,
    padding: 15,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  offlineAiOverlay: { borderColor: "#ef4444", backgroundColor: "#fff" },
  aiIcon: { backgroundColor: "#4f46e5", padding: 8, borderRadius: 12 },
  aiTextContent: { flex: 1 },
  trafficBadge: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    marginBottom: 2,
  },
  trafficText: { fontSize: 10, fontWeight: "900", color: "#4f46e5" },
  aiTipText: {
    fontSize: 13,
    color: "#1e293b",
    fontWeight: "bold",
    textAlign: "right",
  },
  navBanner: {
    position: "absolute",
    top: Platform.OS === "ios" ? 100 : 80,
    left: 20,
    right: 20,
    backgroundColor: "#1e293b",
    borderRadius: 24,
    padding: 18,
    flexDirection: "row-reverse",
    alignItems: "center",
    elevation: 12,
  },
  navStepIconBox: {
    backgroundColor: "#4f46e5",
    width: 54,
    height: 54,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  navStepTextContainer: { flex: 1, marginRight: 15, alignItems: "flex-end" },
  navStepInstruction: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "right",
  },
  navStepDistance: {
    color: "#94a3b8",
    fontSize: 13,
    marginTop: 4,
    fontWeight: "bold",
  },
  navStepsToggle: {
    padding: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 14,
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 35,
    borderTopRightRadius: 35,
    padding: 25,
    elevation: 20,
  },
  sheetHandle: {
    width: 40,
    height: 5,
    backgroundColor: "#f1f5f9",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 20,
  },
  etaContainer: {
    flexDirection: "row-reverse",
    backgroundColor: "#f8fafc",
    borderRadius: 24,
    padding: 18,
    marginBottom: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  etaItem: { flex: 1, alignItems: "center" },
  etaLabel: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "bold",
    marginBottom: 6,
  },
  etaValueRow: { flexDirection: "row-reverse", alignItems: "center", gap: 8 },
  etaValue: { fontSize: 20, fontWeight: "900", color: "#1e293b" },
  etaDivider: { width: 1, height: 40, backgroundColor: "#e2e8f0" },
  navPreviewSection: {
    backgroundColor: "#f8fafc",
    borderRadius: 24,
    padding: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  navPreviewHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  navPreviewTitleRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  navPreviewTitle: { fontSize: 14, fontWeight: "bold", color: "#1e293b" },
  stepsPreviewContainer: { overflow: "hidden" },
  sheetStepRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  currentSheetStep: {
    backgroundColor: "#f5f3ff",
    borderRadius: 15,
    paddingHorizontal: 10,
  },
  sheetStepIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  sheetStepTextContent: { flex: 1, alignItems: "flex-end" },
  sheetStepInstruction: { fontSize: 13, color: "#64748b" },
  currentStepText: { color: "#4f46e5", fontWeight: "bold" },
  sheetStepDistance: { fontSize: 10, color: "#94a3b8", marginTop: 2 },
  sheetHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 25,
  },
  customerInfo: { alignItems: "flex-end" },
  customerName: { fontSize: 24, fontWeight: "900", color: "#1e293b" },
  storeDetail: { fontSize: 15, color: "#64748b", marginTop: 4 },
  contactRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  contactBtn: {
    padding: 14,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    elevation: 1,
  },
  mainActionBtn: {
    backgroundColor: "#4f46e5",
    paddingVertical: 20,
    borderRadius: 24,
    flexDirection: "row-reverse",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    elevation: 4,
  },
  mainActionText: { color: "#fff", fontWeight: "bold", fontSize: 18 },
  navStepsSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 35,
    borderTopRightRadius: 35,
    padding: 25,
    height: height * 0.75,
  },
  navStepRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#f8fafc",
    gap: 18,
  },
  navStepRowActive: {
    backgroundColor: "#f5f3ff",
    borderRadius: 24,
    paddingHorizontal: 18,
  },
  navStepIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  navStepDetails: { flex: 1, alignItems: "flex-end" },
  navStepTextMain: { fontSize: 16, color: "#1e293b" },
  navStepDistText: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 4,
    fontWeight: "bold",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
    backgroundColor: "#f8fafc",
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    elevation: 4,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: "#1e293b",
    marginBottom: 10,
  },
  emptyDesc: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    marginBottom: 30,
  },
  browseBtn: {
    backgroundColor: "#4f46e5",
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 20,
  },
  browseBtnText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  closeBtn: { padding: 5 },
  modalTitle: { fontSize: 20, fontWeight: "900", color: "#1e293b" },
});

export default ActiveOrder;
