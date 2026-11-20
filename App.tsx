import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, Button, Switch } from 'react-native';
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
    setPcIp(data);
    setIsScanning(false);
    setStatusMessage('¡Conectado!');
  };

  const takeAndSendPhoto = async () => {
    if (cameraRef.current && pcIp && !isSending) {
      setSentCount(prev => prev + 1); // Incrementar contador al pulsar
      setIsSending(true);
      setStatusMessage('Enviando...');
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

          await axios.post(`http://${pcIp}:3000/upload`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 5000 
          });
          setStatusMessage('');
        }
      } catch (error: any) {
        setStatusMessage('Error');
      } finally {
        setIsSending(false);
      }
    }
  };

  if (!pcIp && !isScanning) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Escáner de Tickets</Text>
        <View style={styles.switchContainer}>
          <Text>Sonido de disparo:</Text>
          <Switch value={soundEnabled} onValueChange={setSoundEnabled} />
        </View>
        <Text style={styles.instruction}>Presiona el botón para escanear el QR de la PC.</Text>
        <Button title="Escanear QR de PC" onPress={() => setIsScanning(true)} />
      </View>
    );
  }

  if (isScanning) {
    return (
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={handleBarcodeScanned}
      />
    );
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <CameraView 
        style={StyleSheet.absoluteFill} 
        facing="back" 
        ref={cameraRef} 
        enableTorch={isTorchOn} 
      />
      <View style={styles.overlay}>
        <Text style={styles.statusText}>{statusMessage}</Text>
        <Text style={styles.counterText}>Tickets enviados: {sentCount}</Text>
      </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  switchContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 10 },
  instruction: { textAlign: 'center', marginBottom: 20 },
  text: { marginBottom: 10 },
  buttonContainer: { position: 'absolute', bottom: 50, left: 20, right: 20, gap: 10 },
  overlay: { position: 'absolute', top: 50, left: 0, right: 0, alignItems: 'center' },
  statusText: { fontSize: 20, fontWeight: 'bold', color: 'white', backgroundColor: 'rgba(0,0,0,0.5)', padding: 10 },
  counterText: { fontSize: 18, color: 'white', backgroundColor: 'rgba(0,0,0,0.5)', padding: 5, marginTop: 5 }
});
