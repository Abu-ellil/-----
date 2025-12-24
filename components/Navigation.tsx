
import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Platform } from 'react-native';
import { Home, Package, Map as MapIcon, BarChart3, User } from 'lucide-react-native';

interface NavigationProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  hasActiveOrder: boolean;
}

const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab, hasActiveOrder }) => {
  const tabs = [
    { id: 'home', icon: Home, label: 'الرئيسية' },
    { id: 'orders', icon: Package, label: 'الطلبات' },
    { id: 'map', icon: MapIcon, label: 'الخريطة', badge: hasActiveOrder },
    { id: 'earnings', icon: BarChart3, label: 'الأرباح' },
    { id: 'profile', icon: User, label: 'حسابي' },
  ];

  return (
    <View style={styles.navBar}>
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <TouchableOpacity
            key={tab.id}
            onPress={() => setActiveTab(tab.id)}
            style={styles.tabItem}
          >
            <View style={[styles.iconWrapper, isActive && styles.activeIconWrapper]}>
              <Icon size={22} color={isActive ? '#fff' : '#94a3b8'} strokeWidth={isActive ? 2.5 : 2} />
              {tab.badge && !isActive && <View style={styles.dotBadge} />}
            </View>
            <Text style={[styles.tabLabel, isActive && styles.activeTabLabel]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  navBar: {
    flexDirection: 'row-reverse',
    backgroundColor: '#fff',
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 30 : 15,
    paddingHorizontal: 15,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    justifyContent: 'space-between',
  },
  tabItem: {
    alignItems: 'center',
    flex: 1,
  },
  iconWrapper: {
    padding: 10,
    borderRadius: 16,
    marginBottom: 4,
    position: 'relative',
  },
  activeIconWrapper: {
    backgroundColor: '#4f46e5',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#94a3b8',
  },
  activeTabLabel: {
    color: '#4f46e5',
  },
  dotBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    backgroundColor: '#ef4444',
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#fff',
  }
});

export default Navigation;
