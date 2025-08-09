import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import GameUI from './components/GameUI';

function GamePage() {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const navigate = useNavigate();

    const [gameStarted, setGameStarted] = useState(false);
    const [cameraReady, setCameraReady] = useState(false);
    const [eyeState, setEyeState] = useState('open');
    const [timerActive, setTimerActive] = useState(false);
    const [startTime, setStartTime] = useState(null);
    const [elapsedTime, setElapsedTime] = useState(null);
    const [detectionActive, setDetectionActive] = useState(false);
    const [showResultModal, setShowResultModal] = useState(false);
    const [playerName, setPlayerName] = useState('');
    const [sensitivity, setSensitivity] = useState(0.2);
    const [isLoading, setIsLoading] = useState(false);
    const [showFakeButton, setShowFakeButton] = useState(false);
    const [fakeStartTime, setFakeStartTime] = useState(null);
    const [lastDetectionTime, setLastDetectionTime] = useState(null);

    // ... (Keep all the game logic functions from previous implementation)

    const saveScore = async () => {
        if (!playerName.trim() || !elapsedTime) return;

        try {
            setIsLoading(true);
            await addDoc(collection(db, 'leaderboard'), {
                name: playerName.trim(),
                seconds: parseFloat(elapsedTime),
                timestamp: new Date().toISOString()
            });
            setShowResultModal(false);
            setPlayerName('');
            resetGame();
            navigate('/leaderboard');
        } catch (error) {
            console.error('Error saving score:', error);
            alert('Error saving score. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <GameUI
            videoRef={videoRef}
            canvasRef={canvasRef}
            gameStarted={gameStarted}
            cameraReady={cameraReady}
            eyeState={eyeState}
            timerActive={timerActive}
            startTime={startTime}
            fakeStartTime={fakeStartTime}
            showFakeButton={showFakeButton}
            isLoading={isLoading}
            showResultModal={showResultModal}
            playerName={playerName}
            elapsedTime={elapsedTime}
            sensitivity={sensitivity}
            setPlayerName={setPlayerName}
            startGame={startGame}
            stopGame={stopGame}
            resetGame={resetGame}
            startFakeBlink={startFakeBlink}
            stopFakeBlink={stopFakeBlink}
            saveScore={saveScore}
            setShowResultModal={setShowResultModal}
        />
    );
}

export default GamePage;