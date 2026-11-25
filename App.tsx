import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, Button, Switch, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import axios from 'axios';

export default function App() {
  const [pcIp, setPcIp] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [sentCount, setSentCount] = useState(0);
  
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  if (!permission || !permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Necesitamos permiso de cámara</Text>
        <Button onPress={requestPermission} title="Dar permiso" />
      </View>
    );
  }

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (isScanning) {
      setPcIp(data);
      setIsScanning(false);
      setStatusMessage('¡Conectado!');
    }
  };

  const takeAndSendPhoto = async () => {
    if (cameraRef.current && pcIp && !isSending) {
      setIsSending(true);
      setStatusMessage('Enviando...');
      const targetUrl = `http://${pcIp.trim()}:3000/upload`;
      console.log("Intentando conectar a:", targetUrl);
      
      try {
        const photo = await cameraRef.current.takePictureAsync({ 
          quality: 0.7,
          skipProcessing: true,
          shutterSound: soundEnabled
        });
        
        if (photo) {
          const formData = new FormData();
          formData.append('ticket', {
            uri: photo.uri,
            type: 'image/jpeg',
            name: 'ticket.jpg',
          } as any);

          await axios.post(targetUrl, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 10000 
          });
          setSentCount(prev => prev + 1);
          setStatusMessage('¡Enviado!');
          setTimeout(() => setStatusMessage(''), 1500);
        }
      } catch (error: any) {
        console.error('Error detallado completo:', JSON.stringify(error, null, 2));
        
        let errorDetail = error.message || 'Desconocido';
        if (error.code) errorDetail += ` (${error.code})`;
        if (error.config?.url) errorDetail += ` URL: ${error.config.url}`;
        if (error.request) errorDetail += ` [No Response]`;
        if (error.response) errorDetail += ` [Status ${error.response.status}]`;
        
        setStatusMessage('Error de red');
        Alert.alert('Detalle del Error de Envío', errorDetail);
      } finally {
        setIsSending(false);
      }
    }
  };

  // Pantalla de "Esperando conexión"
  if (!pcIp && !isScanning) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Escáner de Tickets</Text>
        <View style={styles.switchContainer}>
          <Text style={{color: 'white'}}>Sonido de disparo:</Text>
          <Switch value={soundEnabled} onValueChange={setSoundEnabled} />
        </View>
        <Button title="Escanear QR de PC" onPress={() => setIsScanning(true)} />
      </View>
    );
  }

  // Cámara principal (siempre montada)
  return (
    <View style={styles.container}>
      <CameraView 
        style={styles.camera} 
        facing="back" 
        ref={cameraRef} 
        enableTorch={isTorchOn}
        // Solo habilitamos el escáner si estamos en modo isScanning
        barcodeScannerSettings={isScanning ? { barcodeTypes: ['qr'] } : undefined}
        onBarcodeScanned={isScanning ? handleBarcodeScanned : undefined}
      />
      
      <View style={styles.overlay}>
        <Text style={styles.statusText}>{statusMessage || (isScanning ? 'Escaneando QR...' : 'Listo')}</Text>
        {!isScanning && <Text style={styles.counterText}>Tickets enviados: {sentCount}</Text>}
      </View>

      {!isScanning && (
        <View style={styles.buttonContainer}>
          <Button 
            title={`Flash: ${isTorchOn ? 'Encendido' : 'Apagado'}`} 
            onPress={() => setIsTorchOn(!isTorchOn)} 
          />
          <Button 
            title={isSending ? "..." : "Capturar"} 
            onPress={takeAndSendPhoto}
            disabled={isSending}
          />
          <Button title="Desconectar" onPress={() => {setPcIp(null); setSentCount(0);}} color="red" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'black', justifyContent: 'center' },
  camera: { flex: 1, width: '100%' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: 'white', textAlign: 'center' },
  switchContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 10, alignSelf: 'center' },
  text: { marginBottom: 10, color: 'white', textAlign: 'center' },
  buttonContainer: { position: 'absolute', bottom: 50, left: 20, right: 20, gap: 10 },
  overlay: { position: 'absolute', top: 50, left: 0, right: 0, alignItems: 'center' },
  statusText: { fontSize: 20, fontWeight: 'bold', color: 'white', backgroundColor: 'rgba(0,0,0,0.5)', padding: 10 },
  counterText: { fontSize: 18, color: 'white', backgroundColor: 'rgba(0,0,0,0.5)', padding: 5, marginTop: 5 }
});
