
import React, { useState, useRef, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TouchableOpacity, 
  Platform, 
  ActivityIndicator,
  Alert
} from 'react-native';
import { Camera, ShieldCheck, RefreshCcw, Check, UserCheck, AlertCircle } from 'lucide-react-native';

interface DriverVerificationProps {
  onVerified: (imageUri: string) => void;
}

const DriverVerification: React.FC<DriverVerificationProps> = ({ onVerified }) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: 480, height: 480 } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setHasPermission(true);
        }
      } catch (err) {
        setHasPermission(false);
        Alert.alert('خطأ في الكاميرا', 'يرجى السماح بالوصول للكاميرا للمتابعة.');
      }
    })();
  }, []);

  const takePhoto = () => {
    if (canvasRef.current && videoRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = 480;
        canvasRef.current.height = 480;
        // Flip image for natural selfie feel
        context.translate(480, 0);
        context.scale(-1, 1);
        context.drawImage(videoRef.current, 0, 0, 480, 480);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg');
        setPhoto(dataUrl);
      }
    }
  };

  const handleConfirm = () => {
    if (photo) {
      setLoading(true);
      // محاكاة معالجة الذكاء الاصطناعي للتأكد من الوجه
      setTimeout(() => {
        setLoading(false);
        onVerified(photo);
      }, 1500);
    }
  };

  if (hasPermission === false) {
    return (
      <View style={styles.errorContainer}>
        <AlertCircle size={64} color="#ef4444" />
        <Text style={styles.errorTitle}>الكاميرا غير مفعلة</Text>
        <Text style={styles.errorDesc}>يتطلب التطبيق الوصول للكاميرا للتأكد من هوية السائق يومياً.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ShieldCheck size={28} color="#4f46e5" />
        <Text style={styles.title}>التحقق اليومي</Text>
        <Text style={styles.subtitle}>يرجى التقاط صورة سيلفي واضحة للبدء</Text>
      </View>

      <View style={styles.cameraContainer}>
        {!photo ? (
          <View style={styles.previewWrapper}>
            {/* Fix: cast style to any to satisfy web CSSProperties expected by HTML elements in react-native-web environment */}
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              style={styles.videoPreview as any} 
            />
            <View style={styles.overlay}>
              <View style={styles.guideCircle} />
            </View>
          </View>
        ) : (
          <View style={styles.previewWrapper}>
            {/* Fix: cast style to any to satisfy web CSSProperties expected by HTML elements */}
            <img src={photo} style={styles.photoResult as any} alt="Selfie Result" />
            <View style={styles.successBadge}>
              <Check size={20} color="#fff" />
            </View>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        {!photo ? (
          <TouchableOpacity style={styles.captureBtn} onPress={takePhoto}>
            <View style={styles.captureBtnInner}>
              <Camera size={30} color="#fff" />
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.actionRow}>
            <TouchableOpacity 
              style={styles.retakeBtn} 
              onPress={() => setPhoto(null)}
              disabled={loading}
            >
              <RefreshCcw size={20} color="#64748b" />
              <Text style={styles.retakeText}>إعادة التصوير</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.confirmBtn} 
              onPress={handleConfirm}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.confirmText}>تأكيد ومتابعة</Text>
                  <UserCheck size={20} color="#fff" />
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
        
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            * يتم استخدام هذه الصورة للتحقق من الهوية ولتظهر للعملاء والمطاعم لضمان الشفافية.
          </Text>
        </View>
      </View>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 30, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: 40 },
  title: { fontSize: 24, fontWeight: '900', color: '#1e293b', marginTop: 15 },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 8, textAlign: 'center' },
  cameraContainer: { 
    width: 300, 
    height: 300, 
    alignSelf: 'center', 
    borderRadius: 150, 
    overflow: 'hidden', 
    borderWidth: 6, 
    borderColor: '#f1f5f9',
    elevation: 10,
    shadowColor: '#4f46e5',
    shadowOpacity: 0.1,
    shadowRadius: 20
  },
  previewWrapper: { width: '100%', height: '100%', position: 'relative' },
  // Fix: cast web-specific properties like objectFit and transform array to any to prevent StyleSheet.create validation issues and type mismatches on web elements
  videoPreview: { width: '100%', height: '100%', objectFit: 'cover' as any, transform: [{ scaleX: -1 }] as any },
  photoResult: { width: '100%', height: '100%', objectFit: 'cover' as any },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  guideCircle: { width: '85%', height: '85%', borderRadius: 150, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', borderStyle: 'dashed' },
  successBadge: { position: 'absolute', bottom: 20, alignSelf: 'center', backgroundColor: '#10b981', padding: 10, borderRadius: 20 },
  footer: { marginTop: 50, alignItems: 'center' },
  captureBtn: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#f1f5f9', padding: 5, justifyContent: 'center', alignItems: 'center' },
  captureBtnInner: { width: '100%', height: '100%', borderRadius: 35, backgroundColor: '#4f46e5', justifyContent: 'center', alignItems: 'center' },
  actionRow: { flexDirection: 'row-reverse', gap: 15, width: '100%' },
  confirmBtn: { flex: 2, backgroundColor: '#4f46e5', paddingVertical: 18, borderRadius: 20, flexDirection: 'row-reverse', justifyContent: 'center', alignItems: 'center', gap: 10 },
  confirmText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  retakeBtn: { flex: 1, flexDirection: 'row-reverse', justifyContent: 'center', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 20 },
  retakeText: { color: '#64748b', fontWeight: 'bold' },
  infoBox: { marginTop: 30, padding: 15, backgroundColor: '#f8fafc', borderRadius: 16 },
  infoText: { fontSize: 11, color: '#94a3b8', textAlign: 'center', lineHeight: 18 },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  errorTitle: { fontSize: 20, fontWeight: 'bold', color: '#1e293b', marginTop: 20 },
  errorDesc: { fontSize: 14, color: '#64748b', textAlign: 'center', marginTop: 10 }
});

export default DriverVerification;
