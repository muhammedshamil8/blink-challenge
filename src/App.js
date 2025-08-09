import React, { useEffect, useRef, useState, useCallback } from "react";

function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [blinked, setBlinked] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(null);
  const [eyeState, setEyeState] = useState('open');
  const [timerActive, setTimerActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [detectionActive, setDetectionActive] = useState(false);

  // Simple eye aspect ratio calculation using basic face detection
  const calculateEARFromImageData = useCallback((imageData, width, height) => {
    // This is a simplified approach using brightness detection
    // In a real app, you'd use proper face detection library

    // Sample the eye regions (approximate locations)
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

    // Lower brightness typically indicates closed eyes
    // This is a simplified heuristic - adjust threshold as needed
    return avgBrightness > 100 ? 0.3 : 0.15; // Returns higher EAR for open eyes
  }, []);

  const processFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !cameraReady) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Set canvas size to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw current frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get image data for analysis
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const ear = calculateEARFromImageData(imageData, canvas.width, canvas.height);

    const currentEyeState = ear < 0.2 ? 'closed' : 'open';

    // State transition from open to closed - START timer
    if (eyeState === 'open' && currentEyeState === 'closed' && !timerActive) {
      console.log("Eyes closed - Starting timer");
      setStartTime(Date.now());
      setTimerActive(true);
      setEyeState('closed');
    }
    // State transition from closed to open - STOP timer
    else if (eyeState === 'closed' && currentEyeState === 'open' && timerActive) {
      console.log("Eyes opened - Stopping timer");
      const end = Date.now();
      setElapsedTime(((end - startTime) / 1000).toFixed(2));
      setTimerActive(false);
      setEyeState('open');
      setBlinked(true);
    }
    // Update eye state without affecting timer
    else if (eyeState !== currentEyeState) {
      setEyeState(currentEyeState);
    }
  }, [eyeState, timerActive, startTime, cameraReady, calculateEARFromImageData]);

  // Initialize camera
  useEffect(() => {
    const initCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: 640,
            height: 480,
            facingMode: 'user'
          }
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            setCameraReady(true);
          };
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
      }
    };

    initCamera();

    return () => {
      if (videoRef.current?.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, []);

  // Start detection loop
  useEffect(() => {
    let animationFrame;

    const detectLoop = () => {
      if (detectionActive) {
        processFrame();
      }
      animationFrame = requestAnimationFrame(detectLoop);
    };

    if (cameraReady) {
      setDetectionActive(true);
      detectLoop();
    }

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [cameraReady, processFrame, detectionActive]);

  const resetTimer = () => {
    setBlinked(false);
    setElapsedTime(null);
    setStartTime(null);
    setTimerActive(false);
    setEyeState('open');
  };

  const toggleDetection = () => {
    setDetectionActive(!detectionActive);
    if (!detectionActive) {
      resetTimer();
    }
  };

  const styles = {
    container: {
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1e3a8a, #7c3aed)',
      color: 'white',
      fontFamily: 'Arial, sans-serif'
    },
    innerContainer: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '32px 16px'
    },
    header: {
      textAlign: 'center',
      marginBottom: '32px'
    },
    title: {
      fontSize: '3rem',
      fontWeight: 'bold',
      marginBottom: '16px',
      background: 'linear-gradient(to right, #06b6d4, #ec4899)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text'
    },
    subtitle: {
      fontSize: '1.25rem',
      color: '#d1d5db'
    },
    mainContent: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '24px'
    },
    videoContainer: {
      position: 'relative'
    },
    video: {
      width: '640px',
      height: '480px',
      borderRadius: '8px',
      border: '4px solid #06b6d4',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
    },
    canvas: {
      display: 'none'
    },
    statusOverlay: {
      position: 'absolute',
      top: '16px',
      left: '16px',
      background: 'rgba(0, 0, 0, 0.5)',
      borderRadius: '8px',
      padding: '8px 12px'
    },
    statusContent: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    },
    statusDot: {
      width: '12px',
      height: '12px',
      borderRadius: '50%'
    },
    statusDotReady: {
      backgroundColor: '#10b981'
    },
    statusDotLoading: {
      backgroundColor: '#ef4444'
    },
    statusText: {
      fontSize: '0.875rem'
    },
    eyeStateOverlay: {
      position: 'absolute',
      top: '16px',
      right: '16px',
      background: 'rgba(0, 0, 0, 0.5)',
      borderRadius: '8px',
      padding: '8px 12px'
    },
    eyeStateContent: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    },
    eyeEmoji: {
      fontSize: '1.5rem'
    },
    eyeStateText: {
      fontSize: '0.875rem',
      textTransform: 'capitalize'
    },
    timerIndicator: {
      position: 'absolute',
      bottom: '16px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(239, 68, 68, 0.8)',
      borderRadius: '8px',
      padding: '8px 16px'
    },
    timerText: {
      fontSize: '1.125rem',
      fontWeight: 'bold'
    },
    resultsBox: {
      background: 'linear-gradient(to right, #10b981, #3b82f6)',
      borderRadius: '8px',
      padding: '24px',
      textAlign: 'center'
    },
    resultsTitle: {
      fontSize: '1.875rem',
      fontWeight: 'bold',
      marginBottom: '8px'
    },
    resultsSubtext: {
      fontSize: '1.125rem',
      opacity: '0.9'
    },
    controlsContainer: {
      display: 'flex',
      gap: '16px'
    },
    button: {
      padding: '12px 24px',
      borderRadius: '8px',
      fontWeight: '600',
      border: 'none',
      cursor: 'pointer',
      transition: 'all 0.2s'
    },
    buttonActive: {
      backgroundColor: '#ef4444',
      color: 'white'
    },
    buttonActiveHover: {
      backgroundColor: '#dc2626'
    },
    buttonInactive: {
      backgroundColor: '#10b981',
      color: 'white'
    },
    buttonInactiveHover: {
      backgroundColor: '#059669'
    },
    buttonReset: {
      backgroundColor: '#6b7280',
      color: 'white'
    },
    buttonResetHover: {
      backgroundColor: '#4b5563'
    },
    instructionsBox: {
      background: 'rgba(0, 0, 0, 0.3)',
      borderRadius: '8px',
      padding: '24px',
      maxWidth: '400px',
      textAlign: 'center'
    },
    instructionsTitle: {
      fontSize: '1.125rem',
      fontWeight: '600',
      marginBottom: '12px'
    },
    instructionsList: {
      textAlign: 'left',
      color: '#d1d5db'
    },
    instructionsItem: {
      marginBottom: '8px'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.innerContainer}>
        <div style={styles.header}>
          <h1 style={styles.title}>
            Don't Blink! 👁️
          </h1>
          <p style={styles.subtitle}>
            Close your eyes to start the timer, open them to stop!
          </p>
        </div>

        <div style={styles.mainContent}>
          <div style={styles.videoContainer}>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={styles.video}
            />
            <canvas
              ref={canvasRef}
              style={styles.canvas}
            />

            {/* Status overlay */}
            <div style={styles.statusOverlay}>
              <div style={styles.statusContent}>
                <div style={{
                  ...styles.statusDot,
                  ...(cameraReady ? styles.statusDotReady : styles.statusDotLoading)
                }}></div>
                <span style={styles.statusText}>
                  {cameraReady ? 'Camera Ready' : 'Loading Camera...'}
                </span>
              </div>
            </div>

            {/* Eye state indicator */}
            <div style={styles.eyeStateOverlay}>
              <div style={styles.eyeStateContent}>
                <span style={styles.eyeEmoji}>{eyeState === 'open' ? '👁️' : '😴'}</span>
                <span style={styles.eyeStateText}>{eyeState}</span>
              </div>
            </div>

            {/* Timer indicator */}
            {timerActive && (
              <div style={styles.timerIndicator}>
                <span style={styles.timerText}>⏱️ Timer Running...</span>
              </div>
            )}
          </div>

          {/* Results */}
          {elapsedTime && (
            <div style={styles.resultsBox}>
              <h2 style={styles.resultsTitle}>
                You kept your eyes closed for {elapsedTime} seconds! 😅
              </h2>
              <p style={styles.resultsSubtext}>
                {parseFloat(elapsedTime) > 2 ? 'Great job!' : 'Quick blink!'}
              </p>
            </div>
          )}

          {/* Controls */}
          <div style={styles.controlsContainer}>
            <button
              onClick={toggleDetection}
              style={{
                ...styles.button,
                ...(detectionActive ? styles.buttonActive : styles.buttonInactive)
              }}
              onMouseOver={(e) => {
                e.target.style.backgroundColor = detectionActive ? '#dc2626' : '#059669';
              }}
              onMouseOut={(e) => {
                e.target.style.backgroundColor = detectionActive ? '#ef4444' : '#10b981';
              }}
            >
              {detectionActive ? 'Stop Detection' : 'Start Detection'}
            </button>

            <button
              onClick={resetTimer}
              style={{ ...styles.button, ...styles.buttonReset }}
              onMouseOver={(e) => {
                e.target.style.backgroundColor = '#4b5563';
              }}
              onMouseOut={(e) => {
                e.target.style.backgroundColor = '#6b7280';
              }}
            >
              Reset
            </button>
          </div>

          {/* Instructions */}
          <div style={styles.instructionsBox}>
            <h3 style={styles.instructionsTitle}>How to play:</h3>
            <div style={styles.instructionsList}>
              <div style={styles.instructionsItem}>1. Make sure your face is visible in the camera</div>
              <div style={styles.instructionsItem}>2. Click "Start Detection" if not already active</div>
              <div style={styles.instructionsItem}>3. Close your eyes to start the timer</div>
              <div style={styles.instructionsItem}>4. Open your eyes to stop and see your time!</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;