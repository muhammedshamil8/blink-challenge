import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { useNavigate } from 'react-router-dom';

function LeaderboardPage() {
    const [leaderboard, setLeaderboard] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const loadLeaderboard = async () => {
            try {
                const q = query(
                    collection(db, 'leaderboard'),
                    orderBy('seconds', 'desc'),
                    limit(10)
                );
                const querySnapshot = await getDocs(q);
                const scores = [];
                querySnapshot.forEach((doc) => {
                    scores.push({ id: doc.id, ...doc.data() });
                });
                setLeaderboard(scores);
            } catch (error) {
                console.error('Error loading leaderboard:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadLeaderboard();
    }, []);

    const styles = {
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
            backgroundClip: 'text'
        },
        subtitle: {
            fontSize: '1.3rem',
            color: '#d1d5db',
            marginBottom: '8px'
        },
        leaderboardContainer: {
            maxWidth: '700px',
            width: '100%',
            margin: '0 auto'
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
        emptyState: {
            background: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '16px',
            padding: '40px',
            textAlign: 'center',
            border: '2px dashed rgba(255, 255, 255, 0.3)'
        }
    };

    return (
        <>
            <div style={styles.header}>
                <h1 style={styles.title}>🏆 Hall of Fame</h1>
                <p style={styles.subtitle}>Top 10 Eye Endurance Champions</p>
            </div>

            <div style={styles.leaderboardContainer}>
                {isLoading ? (
                    <div style={{ textAlign: 'center', padding: '40px' }}>
                        <div style={{
                            width: '40px',
                            height: '40px',
                            border: '4px solid rgba(255, 255, 255, 0.3)',
                            borderTop: '4px solid white',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite',
                            margin: '0 auto'
                        }}></div>
                    </div>
                ) : leaderboard.length === 0 ? (
                    <div style={styles.emptyState}>
                        <h3 style={{ marginBottom: '16px' }}>No champions yet! 🥺</h3>
                        <p style={{ marginBottom: '24px' }}>Be the first to set a record!</p>
                        <button
                            onClick={() => navigate('/')}
                            style={{
                                padding: '14px 28px',
                                borderRadius: '12px',
                                fontWeight: '600',
                                border: 'none',
                                cursor: 'pointer',
                                background: 'linear-gradient(45deg, #10b981, #06b6d4)',
                                color: 'white',
                                boxShadow: '0 8px 25px rgba(16, 185, 129, 0.3)'
                            }}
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
                            <span style={{ fontSize: '1.5rem', fontWeight: 'bold', minWidth: '60px' }}>
                                {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                            </span>
                            <span style={{ fontSize: '1.2rem', flex: 1, textAlign: 'left', marginLeft: '16px', fontWeight: '500' }}>
                                {score.name}
                            </span>
                            <span style={{ fontSize: '1.3rem', fontWeight: '600', color: '#06b6d4' }}>
                                {score.seconds}s
                            </span>
                        </div>
                    ))
                )}
            </div>
        </>
    );
}

export default LeaderboardPage;