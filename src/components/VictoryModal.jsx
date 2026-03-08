'use client';

import { useEffect, useState } from 'react';

export default function VictoryModal({ timer, moves, onPlayAgain, onClose }) {
    const [confetti, setConfetti] = useState([]);

    useEffect(() => {
        // Generate confetti particles
        const particles = Array.from({ length: 50 }, (_, i) => ({
            id: i,
            left: Math.random() * 100,
            delay: Math.random() * 2,
            duration: 2 + Math.random() * 3,
            color: ['#FF6B6B', '#4ECDC4', '#FFD93D', '#6C5CE7', '#FF8A5C', '#FD79A8'][
                Math.floor(Math.random() * 6)
            ],
            size: 6 + Math.random() * 8,
        }));
        setConfetti(particles);
    }, []);

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <div className="victory-overlay" onClick={onClose}>
            <div className="confetti-container">
                {confetti.map((p) => (
                    <div
                        key={p.id}
                        className="confetti-piece"
                        style={{
                            left: `${p.left}%`,
                            animationDelay: `${p.delay}s`,
                            animationDuration: `${p.duration}s`,
                            backgroundColor: p.color,
                            width: `${p.size}px`,
                            height: `${p.size}px`,
                        }}
                    />
                ))}
            </div>
            <div className="victory-modal" onClick={(e) => e.stopPropagation()}>
                <div className="victory-crown">👑</div>
                <h2 className="victory-title">Parabéns!</h2>
                <p className="victory-subtitle">Você resolveu o puzzle!</p>
                <div className="victory-stats">
                    <div className="stat">
                        <span className="stat-icon">⏱️</span>
                        <span className="stat-value">{formatTime(timer)}</span>
                        <span className="stat-label">Tempo</span>
                    </div>
                    <div className="stat">
                        <span className="stat-icon">👆</span>
                        <span className="stat-value">{moves}</span>
                        <span className="stat-label">Jogadas</span>
                    </div>
                </div>
                <button className="victory-btn" onClick={onPlayAgain}>
                    Jogar Novamente
                </button>
            </div>
        </div>
    );
}
