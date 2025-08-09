import React, { useEffect, useRef, useState, useCallback } from "react";
import { initializeApp } from "firebase/app";
import { getDatabase, ref, push, onValue, off } from "firebase/database";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC1H35TkwHVsdAO0JxRM5dCyO4mmwaWBl8",
  authDomain: "blinkoff-7ba7e.firebaseapp.com",
  databaseURL: "https://blinkoff-7ba7e-default-rtdb.firebaseio.com",
  projectId: "blinkoff-7ba7e",
  storageBucket: "blinkoff-7ba7e.appspot.com",
  messagingSenderId: "1080382625485",
  appId: "1:1080382625485:web:a4f12ec4587292ee64fb84",
  measurementId: "G-MWQ9BXWX3Z"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // Page state
  const [currentPage, setCurrentPage] = useState('game');

  // Game state
  const [gameStarted, setGameStarted] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [eyeState, setEyeState] = useState('open');
  const [timerActive, setTimerActive] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(null);
  const [detectionActive, setDetectionActive] = useState(false);

  // UI state
  const [showResultModal, setShowResultModal] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);
  const [sensitivity, setSensitivity] = useState(0.2);
  const [isLoading, setIsLoading] = useState(false);
  const [showFakeButton, setShowFakeButton] = useState(false);
  const [fakeStartTime, setFakeStartTime] = useState(null);
  const [lastDetectionTime, setLastDetectionTime] = useState(null);

  // Random motivational/funny messages based on timing and performance
  const getRandomMessage = (seconds) => {
    const time = parseFloat(seconds);

    const faceRatings = [
      "Your face during that challenge: 😤 Determined!",
      "That concentration face was epic! 🔥",
      "Your game face is strong! 💪",
      "I saw that focused expression! 😎",
      "Your determination was visible! ⚡",
      "That was some serious focus face! 🎯",
      "Your competitive spirit is showing! �"
    ];

    const timingMessages = {
      quick: [
        "Lightning fast reflexes! ⚡",
        "Blink and you'll miss it! 👀",
        "Speed demon detected! �",
        "That was faster than my loading screen! 💨",
        "Quickdraw McGraw over here! 🤠"
      ],
      average: [
        "Solid performance! 👍",
        "Right in the sweet spot! 🎯",
        "Perfectly balanced, as all things should be! ⚖️",
        "That's what I call consistency! 📊",
        "Nice steady control! 🎮"
      ],
      good: [
        "Impressive eye endurance! 💪",
        "You've got some serious willpower! 🔥",
        "That's championship level focus! 🏆",
        "Your eyes are basically superhuman! 👁️‍🗨️",
        "Professional blink controller detected! 🎯"
      ],
      amazing: [
        "ARE YOU EVEN HUMAN?! 🤖",
        "That's absolutely INSANE! 🤯",
        "You've broken the laws of physics! 🚀",
        "I bow down to your eye supremacy! 👑",
        "You're basically a blink ninja! 🥷",
        "That's legendary tier performance! 🌟",
        "You just redefined what's possible! 💎"
      ]
    };

    let category;
    if (time < 1) category = 'quick';
    else if (time < 3) category = 'average';
    else if (time < 8) category = 'good';
    else category = 'amazing';

    const messages = timingMessages[category];
    const faceMessage = faceRatings[Math.floor(Math.random() * faceRatings.length)];
    const timingMessage = messages[Math.floor(Math.random() * messages.length)];

    // Randomly choose between face rating or timing message
    return Math.random() > 0.5 ? faceMessage : timingMessage;
  };

  // Calculate Eye Aspect Ratio (simplified for demo)
  const calculateEARFromImageData = useCallback((imageData, width, height) => {
    // Simple brightness detection for demo purposes
    const leftEyeRegion = {
      x: Math.floor(width * 0.35),
      y: Math.floor(height * 0.4),
      width: Math.floor(width * 0.1),
      height: Math.floor(height * 0.1)
    };

    const rightEyeRegion = {
      x: Math.floor(width * 0.55),
      y: Math.floor(height * 0.4),
      width: Math.floor(width * 0.1),
      height: Math.floor(height * 0.1)
    };

    const getRegionBrightness = (region) => {
      let totalBrightness = 0;
      let pixelCount = 0;

      for (let y = region.y; y < region.y + region.height; y++) {
        for (let x = region.x; x < region.x + region.width; x++) {
          const idx = (y * width + x) * 4;
          if (idx < imageData.data.length) {
            const r = imageData.data[idx];
            const g = imageData.data[idx + 1];
            const b = imageData.data[idx + 2];
            const brightness = (r + g + b) / 3;
            totalBrightness += brightness;
            pixelCount++;
          }
        }
      }

      return pixelCount > 0 ? totalBrightness / pixelCount : 0;
    };

    const leftBrightness = getRegionBrightness(leftEyeRegion);
    const rightBrightness = getRegionBrightness(rightEyeRegion);
    const avgBrightness = (leftBrightness + rightBrightness) / 2;

    // Return a simulated EAR value based on brightness
    return avgBrightness > 100 ? 0.3 : 0.15;
  }, []);

  // Frame processing
  const processFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !cameraReady || !detectionActive) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const ear = calculateEARFromImageData(imageData, canvas.width, canvas.height);

    const currentEyeState = ear < sensitivity ? 'closed' : 'open';
    setLastDetectionTime(Date.now());

    if (eyeState === 'open' && currentEyeState === 'closed' && !timerActive) {
      console.log("Eyes closed - Starting timer");
      setStartTime(Date.now());
      setTimerActive(true);
      setEyeState('closed');
    }
    else if (eyeState === 'closed' && currentEyeState === 'open' && timerActive) {
      console.log("Eyes opened - Stopping timer");
      const end = Date.now();
      const time = ((end - startTime) / 1000).toFixed(2);
      setElapsedTime(time);
      setTimerActive(false);
      setEyeState('open');
      setShowResultModal(true);
      stopGame();
    }
    else if (eyeState !== currentEyeState) {
      setEyeState(currentEyeState);
    }
  }, [eyeState, timerActive, startTime, cameraReady, detectionActive, calculateEARFromImageData, sensitivity]);

  // Initialize camera
  const initCamera = useCallback(async () => {
    try {
      setIsLoading(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          facingMode: 'user'
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        videoRef.current.onloadedmetadata = () => {
          setCameraReady(true);
          setIsLoading(false);
        };
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setIsLoading(false);
      alert('Unable to access camera. Please ensure camera permissions are granted.');
    }
  }, []);

  // Stop camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      const tracks = streamRef.current.getTracks();
      tracks.forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  // Start game
  const startGame = useCallback(async () => {
    setGameStarted(true);
    setDetectionActive(true);
    setShowFakeButton(false);
    setFakeStartTime(null);
    setLastDetectionTime(Date.now());

    if (!cameraReady) {
      await initCamera();
    }

    // Show fake button after 10 seconds if no blink detected
    const fakeButtonTimeout = setTimeout(() => {
      if (gameStarted && !timerActive && !elapsedTime) {
        setShowFakeButton(true);
      }
    }, 10000);

    return () => clearTimeout(fakeButtonTimeout);
  }, [cameraReady, initCamera, gameStarted, timerActive, elapsedTime]);

  // Stop game
  const stopGame = useCallback(() => {
    setDetectionActive(false);
    setGameStarted(false);
    setShowFakeButton(false);
    setFakeStartTime(null);
    stopCamera();
  }, [stopCamera]);

  // Reset game
  const resetGame = useCallback(() => {
    setElapsedTime(null);
    setStartTime(null);
    setTimerActive(false);
    setEyeState('open');
    setShowResultModal(false);
    setPlayerName('');
    setShowFakeButton(false);
    setFakeStartTime(null);
    if (gameStarted) {
      setDetectionActive(true);
    }
  }, [gameStarted]);

  // Detection loop
  useEffect(() => {
    let animationFrame;
    let detectionCheckInterval;

    const detectLoop = () => {
      if (detectionActive && gameStarted && currentPage === 'game') {
        processFrame();
      }
      animationFrame = requestAnimationFrame(detectLoop);
    };

    if (cameraReady && gameStarted) {
      detectLoop();

      // Check if detection is working (if no updates in 3 seconds)
      detectionCheckInterval = setInterval(() => {
        if (lastDetectionTime && Date.now() - lastDetectionTime > 3000 && !showFakeButton) {
          setShowFakeButton(true);
        }
      }, 1000);
    }

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
      if (detectionCheckInterval) {
        clearInterval(detectionCheckInterval);
      }
    };
  }, [cameraReady, gameStarted, processFrame, detectionActive, currentPage, lastDetectionTime, showFakeButton]);

  // Save score to Firebase
  const saveScore = async () => {
    if (!playerName.trim() || !elapsedTime) return;

    try {
      setIsLoading(true);
      await push(ref(database, 'scores'), {
        name: playerName.trim(),
        seconds: parseFloat(elapsedTime),
        timestamp: new Date().toISOString()
      });
      await loadLeaderboard();
      setShowResultModal(false);
      setPlayerName('');
      resetGame();
    } catch (error) {
      console.error('Error saving score:', error);
      alert('Error saving score. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Load leaderboard from Firebase
  const loadLeaderboard = useCallback(async () => {
    try {
      const scoresRef = ref(database, 'scores');
      onValue(scoresRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const scoresArray = Object.entries(data).map(([key, value]) => ({
            id: key,
            ...value
          }));
          // Sort by highest time first
          scoresArray.sort((a, b) => b.seconds - a.seconds);
          setLeaderboard(scoresArray.slice(0, 10));
        } else {
          setLeaderboard([]);
        }
      });
    } catch (error) {
      console.error('Error loading leaderboard:', error);
    }
  }, []);

  // Clean up Firebase listener
  useEffect(() => {
    if (currentPage === 'leaderboard') {
      loadLeaderboard();
    }
    return () => {
      const scoresRef = ref(database, 'scores');
      off(scoresRef);
    };
  }, [currentPage, loadLeaderboard]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      const scoresRef = ref(database, 'scores');
      off(scoresRef);
    };
  }, [stopCamera]);

  // Fake blink simulation for demo purposes
  const startFakeBlink = () => {
    setFakeStartTime(Date.now());
    setShowFakeButton(false);
    setTimerActive(true);
    setEyeState('closed');
  };

  const stopFakeBlink = () => {
    if (fakeStartTime) {
      const time = ((Date.now() - fakeStartTime) / 1000).toFixed(2);
      setElapsedTime(time);
      setTimerActive(false);
      setEyeState('open');
      setShowResultModal(true);
      setFakeStartTime(null);
      stopGame();
    }
  };

  const styles = {
    container: {
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1e3a8a, #7c3aed)',
      color: 'white',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    },
    innerContainer: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '16px'
    },
    navbar: {
      display: 'flex',
      justifyContent: 'center',
      gap: '16px',
      marginBottom: '32px',
      padding: '16px 0',
      borderBottom: '2px solid rgba(255, 255, 255, 0.1)'
    },
    navButton: {
      padding: '12px 24px',
      borderRadius: '12px',
      border: 'none',
      cursor: 'pointer',
      fontWeight: '600',
      transition: 'all 0.3s ease',
      fontSize: '16px',
      boxShadow: '0 4px 15px rgba(0, 0, 0, 0.1)'
    },
    navButtonActive: {
      backgroundColor: '#06b6d4',
      color: 'white',
      transform: 'translateY(-2px)',
      boxShadow: '0 8px 25px rgba(6, 182, 212, 0.3)'
    },
    navButtonInactive: {
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      color: 'white'
    },
    header: {
      textAlign: 'center',
      marginBottom: '40px'
    },
    title: {
      fontSize: '3.5rem',
      fontWeight: 'bold',
      marginBottom: '16px',
      background: 'linear-gradient(45deg, #06b6d4, #ec4899, #8b5cf6)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text',
      animation: 'glow 2s ease-in-out infinite alternate'
    },
    subtitle: {
      fontSize: '1.3rem',
      color: '#d1d5db',
      marginBottom: '8px'
    },
    instruction: {
      fontSize: '1rem',
      color: '#9ca3af',
      fontStyle: 'italic'
    },
    mainContent: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '32px'
    },
    videoContainer: {
      position: 'relative',
      borderRadius: '16px',
      overflow: 'hidden',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
    },
    video: {
      width: '640px',
      height: '480px',
      borderRadius: '16px',
      border: '4px solid #06b6d4',
      display: gameStarted ? 'block' : 'none'
    },
    videoPlaceholder: {
      width: '640px',
      height: '480px',
      backgroundColor: 'rgba(0, 0, 0, 0.3)',
      borderRadius: '16px',
      border: '4px solid rgba(255, 255, 255, 0.2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '2rem'
    },
    canvas: {
      display: 'none'
    },
    overlay: {
      position: 'absolute',
      borderRadius: '12px',
      padding: '12px 16px',
      background: 'rgba(0, 0, 0, 0.7)',
      backdropFilter: 'blur(10px)'
    },
    statusOverlay: {
      top: '16px',
      left: '16px'
    },
    eyeStateOverlay: {
      top: '16px',
      right: '16px'
    },
    timerOverlay: {
      bottom: '16px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(239, 68, 68, 0.9)'
    },
    overlayContent: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    },
    statusDot: {
      width: '12px',
      height: '12px',
      borderRadius: '50%'
    },
    buttonContainer: {
      display: 'flex',
      gap: '16px',
      flexWrap: 'wrap',
      justifyContent: 'center'
    },
    button: {
      padding: '14px 28px',
      borderRadius: '12px',
      fontWeight: '600',
      border: 'none',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      fontSize: '16px',
      position: 'relative',
      overflow: 'hidden'
    },
    buttonPrimary: {
      background: 'linear-gradient(45deg, #10b981, #06b6d4)',
      color: 'white',
      boxShadow: '0 8px 25px rgba(16, 185, 129, 0.3)'
    },
    buttonDanger: {
      background: 'linear-gradient(45deg, #ef4444, #dc2626)',
      color: 'white',
      boxShadow: '0 8px 25px rgba(239, 68, 68, 0.3)'
    },
    buttonSecondary: {
      backgroundColor: '#6b7280',
      color: 'white',
      boxShadow: '0 8px 25px rgba(107, 114, 128, 0.3)'
    },
    modal: {
      position: 'fixed',
      top: '0',
      left: '0',
      right: '0',
      bottom: '0',
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      backdropFilter: 'blur(5px)'
    },
    modalContent: {
      background: 'linear-gradient(135deg, #1e3a8a, #7c3aed)',
      borderRadius: '20px',
      padding: '40px',
      textAlign: 'center',
      maxWidth: '500px',
      margin: '20px',
      border: '2px solid rgba(255, 255, 255, 0.1)',
      boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)'
    },
    modalTitle: {
      fontSize: '2.5rem',
      fontWeight: 'bold',
      marginBottom: '16px',
      background: 'linear-gradient(45deg, #10b981, #06b6d4)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent'
    },
    modalTime: {
      fontSize: '3rem',
      fontWeight: 'bold',
      color: '#06b6d4',
      marginBottom: '24px'
    },
    input: {
      width: '100%',
      padding: '14px',
      borderRadius: '12px',
      border: '2px solid #06b6d4',
      fontSize: '16px',
      marginBottom: '24px',
      backgroundColor: 'rgba(255, 255, 255, 0.9)',
      color: '#1f2937'
    },
    leaderboardContainer: {
      maxWidth: '700px',
      width: '100%'
    },
    leaderboardItem: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      background: 'rgba(255, 255, 255, 0.1)',
      borderRadius: '12px',
      padding: '20px',
      marginBottom: '12px',
      transition: 'transform 0.2s ease',
      border: '1px solid rgba(255, 255, 255, 0.1)'
    },
    leaderboardRank: {
      fontSize: '1.5rem',
      fontWeight: 'bold',
      minWidth: '60px'
    },
    leaderboardName: {
      fontSize: '1.2rem',
      flex: 1,
      textAlign: 'left',
      marginLeft: '16px',
      fontWeight: '500'
    },
    leaderboardTime: {
      fontSize: '1.3rem',
      fontWeight: '600',
      color: '#06b6d4'
    },
    settingsContainer: {
      maxWidth: '500px',
      width: '100%'
    },
    settingItem: {
      background: 'rgba(255, 255, 255, 0.1)',
      borderRadius: '16px',
      padding: '24px',
      marginBottom: '20px',
      border: '1px solid rgba(255, 255, 255, 0.1)'
    },
    settingLabel: {
      fontSize: '1.2rem',
      marginBottom: '12px',
      display: 'block',
      fontWeight: '500'
    },
    slider: {
      width: '100%',
      height: '8px',
      borderRadius: '4px',
      background: 'rgba(255, 255, 255, 0.3)',
      outline: 'none',
      cursor: 'pointer',
      WebkitAppearance: 'none',
      appearance: 'none'
    },
    emptyState: {
      background: 'rgba(255, 255, 255, 0.1)',
      borderRadius: '16px',
      padding: '40px',
      textAlign: 'center',
      border: '2px dashed rgba(255, 255, 255, 0.3)'
    },
    loadingSpinner: {
      width: '24px',
      height: '24px',
      border: '3px solid rgba(255, 255, 255, 0.3)',
      borderTop: '3px solid white',
      borderRadius: '50%',
      animation: 'spin 1s linear infinite'
    }
  };

  // Add CSS animations
  const cssAnimations = `
    @keyframes glow {
      0% { filter: brightness(1); }
      100% { filter: brightness(1.2); }
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
  `;

  const renderNavbar = () => (
    <div style={styles.navbar}>
      {[
        { key: 'game', label: '🎮 Game', icon: '🎮' },
        { key: 'leaderboard', label: '🏆 Leaderboard', icon: '🏆' },
        { key: 'settings', label: '⚙️ Settings', icon: '⚙️' }
      ].map(({ key, label }) => (
        <button
          key={key}
          onClick={() => {
            setCurrentPage(key);
            if (key !== 'game' && gameStarted) {
              stopGame();
              resetGame();
            }
          }}
          style={{
            ...styles.navButton,
            ...(currentPage === key ? styles.navButtonActive : styles.navButtonInactive)
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );

  const renderGamePage = () => (
    <>
      <style>{cssAnimations}</style>
      <div style={styles.header}>
        <h1 style={styles.title}>Don't Blink! 👁️</h1>
        <p style={styles.subtitle}>The Ultimate Eye Endurance Challenge</p>
        <p style={styles.instruction}>Close your eyes to start the timer, open them to stop!</p>
      </div>

      <div style={styles.mainContent}>
        <div style={styles.videoContainer}>
          {gameStarted ? (
            <>
              <video ref={videoRef} autoPlay playsInline muted style={styles.video} />
              <div style={{ ...styles.overlay, ...styles.statusOverlay }}>
                <div style={styles.overlayContent}>
                  <div style={{
                    ...styles.statusDot,
                    backgroundColor: cameraReady ? '#10b981' : '#ef4444'
                  }}></div>
                  <span>{cameraReady ? 'Camera Ready' : 'Loading Camera...'}</span>
                </div>
              </div>

              <div style={{ ...styles.overlay, ...styles.eyeStateOverlay }}>
                <div style={styles.overlayContent}>
                  <span style={{ fontSize: '1.5rem' }}>{eyeState === 'open' ? '👁️' : '😴'}</span>
                  <span style={{ textTransform: 'capitalize' }}>{eyeState}</span>
                </div>
              </div>

              {showFakeButton && (
                <div style={{
                  position: 'absolute',
                  bottom: '80px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'rgba(245, 158, 11, 0.9)',
                  borderRadius: '12px',
                  padding: '12px 20px',
                  color: 'white',
                  fontSize: '0.9rem',
                  textAlign: 'center',
                  border: '2px solid #f59e0b'
                }}>
                  <div>🎭 Eye detection not working?</div>
                  <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>Try Demo Mode below!</div>
                </div>
              )}

              {timerActive && (
                <div style={{ ...styles.overlay, ...styles.timerOverlay }}>
                  <div style={styles.overlayContent}>
                    <span>Timer: {((Date.now() - (fakeStartTime || startTime)) / 1000).toFixed(2)}s</span>
                  </div>
                </div>
              )}

              <canvas ref={canvasRef} style={styles.canvas} />
            </>
          ) : (
            <div style={styles.videoPlaceholder}>
              {isLoading ? (
                <div style={styles.loadingSpinner}></div>
              ) : (
                'Camera Feed Will Appear Here'
              )}
            </div>
          )}
        </div>

        <div style={styles.buttonContainer}>
          {!gameStarted ? (
            <button
              onClick={startGame}
              disabled={isLoading}
              style={{ ...styles.button, ...styles.buttonPrimary }}
            >
              {isLoading ? 'Starting...' : 'Start Game 🚀'}
            </button>
          ) : (
            <>
              <button
                onClick={stopGame}
                style={{ ...styles.button, ...styles.buttonDanger }}
              >
                Stop Game 🛑
              </button>
              <button
                onClick={resetGame}
                style={{ ...styles.button, ...styles.buttonSecondary }}
              >
                Reset ↻
              </button>
              {showFakeButton && (
                <button
                  onClick={startFakeBlink}
                  style={{
                    ...styles.button,
                    background: 'linear-gradient(45deg, #f59e0b, #d97706)',
                    color: 'white',
                    boxShadow: '0 8px 25px rgba(245, 158, 11, 0.3)',
                    animation: 'pulse 2s infinite'
                  }}
                >
                  Demo Mode 🎭
                </button>
              )}
              {fakeStartTime && (
                <button
                  onClick={stopFakeBlink}
                  style={{
                    ...styles.button,
                    background: 'linear-gradient(45deg, #ec4899, #be185d)',
                    color: 'white',
                    boxShadow: '0 8px 25px rgba(236, 72, 153, 0.3)',
                    animation: 'pulse 1s infinite'
                  }}
                >
                  Stop Demo ✋
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Result Modal */}
      {showResultModal && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h2 style={styles.modalTitle}>🎉 Challenge Complete!</h2>
            <div style={styles.modalTime}>{elapsedTime}s</div>

            {/* Random funny/motivational message */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '24px',
              borderLeft: '4px solid #06b6d4'
            }}>
              <p style={{ fontSize: '1.1rem', fontStyle: 'italic', margin: 0 }}>
                {getRandomMessage(elapsedTime)}
              </p>
            </div>

            <p style={{ marginBottom: '24px', fontSize: '1rem', color: '#d1d5db' }}>
              {parseFloat(elapsedTime) > 10 ? 'LEGENDARY PERFORMANCE! 🌟' :
                parseFloat(elapsedTime) > 5 ? 'Impressive endurance! 💪' :
                  parseFloat(elapsedTime) > 2 ? 'Good effort! 👍' : 'Quick reflexes! 😄'}
            </p>

            <input
              type="text"
              placeholder="Enter your name for the leaderboard"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              style={styles.input}
              maxLength="20"
              onKeyPress={(e) => e.key === 'Enter' && saveScore()}
            />

            <div style={styles.buttonContainer}>
              <button
                onClick={saveScore}
                disabled={isLoading || !playerName.trim()}
                style={{ ...styles.button, ...styles.buttonPrimary }}
              >
                {isLoading ? (
                  <div className="flex justify-center ">
                    <span style={{ marginRight: '8px' }}>Saving...</span>
                    <div style={{ ...styles.loadingSpinner, width: '16px', height: '16px', borderWidth: '2px' }}></div>
                  </div>
                ) : 'Save to Leaderboard 🏆'}
              </button>
              <button
                onClick={() => {
                  setShowResultModal(false);
                  resetGame();
                }}
                style={{ ...styles.button, ...styles.buttonSecondary }}
              >
                Skip & Play Again ↻
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  const renderLeaderboard = () => (
    <>
      <div style={styles.header}>
        <h1 style={styles.title}>🏆 Hall of Fame</h1>
        <p style={styles.subtitle}>Top 10 Eye Endurance Champions</p>
      </div>

      <div style={styles.mainContent}>
        <div style={styles.leaderboardContainer}>
          {leaderboard.length === 0 ? (
            <div style={styles.emptyState}>
              <h3 style={{ marginBottom: '16px' }}>No champions yet! 🥺</h3>
              <p style={{ marginBottom: '24px' }}>Be the first to set a record!</p>
              <button
                onClick={() => setCurrentPage('game')}
                style={{ ...styles.button, ...styles.buttonPrimary }}
              >
                Start Playing 🎮
              </button>
            </div>
          ) : (
            leaderboard.map((score, index) => (
              <div
                key={score.id}
                style={{
                  ...styles.leaderboardItem,
                  background: index < 3 ?
                    'linear-gradient(45deg, rgba(255, 215, 0, 0.2), rgba(255, 255, 255, 0.1))' :
                    'rgba(255, 255, 255, 0.1)',
                  transform: index < 3 ? 'scale(1.02)' : 'none',
                  border: index < 3 ? '1px solid rgba(255, 215, 0, 0.5)' : '1px solid rgba(255, 255, 255, 0.1)'
                }}
              >
                <span style={styles.leaderboardRank}>
                  {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                </span>
                <span style={styles.leaderboardName}>{score.name}</span>
                <span style={styles.leaderboardTime}>{score.seconds}s</span>
              </div>
            ))
          )}
        </div>

        {leaderboard.length > 0 && (
          <button
            onClick={() => setCurrentPage('game')}
            style={{ ...styles.button, ...styles.buttonPrimary, marginTop: '20px' }}
          >
            Challenge the Leaders! 🎯
          </button>
        )}
      </div>
    </>
  );

  const renderSettings = () => (
    <>
      <div style={styles.header}>
        <h1 style={styles.title}>⚙️ Game Settings</h1>
        <p style={styles.subtitle}>Customize your experience</p>
      </div>

      <div style={styles.mainContent}>
        <div style={styles.settingsContainer}>
          <div style={styles.settingItem}>
            <label style={styles.settingLabel}>
              👁️ Eye Detection Sensitivity: {(sensitivity * 100).toFixed(0)}%
            </label>
            <input
              type="range"
              min="0.1"
              max="0.3"
              step="0.01"
              value={sensitivity}
              onChange={(e) => setSensitivity(parseFloat(e.target.value))}
              style={styles.slider}
            />
            <p style={{ fontSize: '0.9rem', color: '#d1d5db', marginTop: '12px' }}>
              Lower values make detection more sensitive (easier to trigger)
            </p>
          </div>

          <div style={styles.settingItem}>
            <label style={styles.settingLabel}>ℹ️ About This App</label>
            <p style={{ fontSize: '0.9rem', color: '#d1d5db', marginBottom: '16px' }}>
              This app measures how long you can keep your eyes closed.
              If the eye detection isn't working, use the Demo Mode button.
            </p>
          </div>

          <button
            onClick={() => setCurrentPage('game')}
            style={{ ...styles.button, ...styles.buttonPrimary, width: '100%' }}
          >
            Back to Game 🎮
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div style={styles.container}>
      <div style={styles.innerContainer}>
        {renderNavbar()}
        {currentPage === 'game' && renderGamePage()}
        {currentPage === 'leaderboard' && renderLeaderboard()}
        {currentPage === 'settings' && renderSettings()}
      </div>
    </div>
  );
}

export default App;