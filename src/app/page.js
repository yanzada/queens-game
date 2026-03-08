'use client';

import { useEffect, useState, useCallback } from 'react';
import GameBoard from '@/components/GameBoard';
import DifficultySelector from '@/components/DifficultySelector';
import VictoryModal from '@/components/VictoryModal';
import { useGameState } from '@/hooks/useGameState';
import { generateHint } from '@/lib/hintGenerator';

export default function Home() {
  const {
    puzzle,
    board,
    difficulty,
    timer,
    moves,
    isWon,
    autoMarkX,
    errors,
    setAutoMarkX,
    newGame,
    handleCellClick,
    handleCellDoubleClick,
    resetBoard,
  } = useGameState();

  const [showSettings, setShowSettings] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [hint, setHint] = useState(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const formatTime = useCallback((seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }, []);

  const handleNewGame = useCallback((diff) => {
    setIsLoading(true);
    setHint(null);
    setShowHint(false);
    requestAnimationFrame(() => {
      setTimeout(() => {
        newGame(diff);
        setIsLoading(false);
      }, 10);
    });
  }, [newGame]);

  const handleHint = useCallback(() => {
    if (!puzzle) return;
    const h = generateHint(board, puzzle);
    setHint(h);
    setShowHint(true);
  }, [board, puzzle]);

  if (!mounted) {
    return (
      <main className="app">
        <header className="header">
          <div className="header-content">
            <h1 className="title">
              <span className="title-icon">👑</span>
              Queens
            </h1>
            <p className="subtitle">Puzzle de Lógica</p>
          </div>
        </header>
      </main>
    );
  }

  return (
    <main className="app">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <h1 className="title">
            <span className="title-icon">👑</span>
            Queens
          </h1>
          <p className="subtitle">Puzzle de Lógica</p>
        </div>
      </header>

      {/* Difficulty Selector */}
      <DifficultySelector current={difficulty} onSelect={handleNewGame} />

      {/* Game Controls */}
      {puzzle && (
        <div className="controls">
          <div className="controls-left">
            <div className="stat-display">
              <span className="stat-icon-small">⏱️</span>
              <span className="stat-text">{formatTime(timer)}</span>
            </div>
            <div className="stat-display">
              <span className="stat-icon-small">👆</span>
              <span className="stat-text">{moves}</span>
            </div>
          </div>
          <div className="controls-right">
            <button
              className="control-btn control-btn--hint"
              onClick={handleHint}
              title="Dica"
            >
              💡
            </button>
            <button
              className="control-btn"
              onClick={() => setShowSettings(!showSettings)}
              title="Configurações"
            >
              ⚙️
            </button>
            <button className="control-btn" onClick={resetBoard} title="Reiniciar">
              🔄
            </button>
            <button
              className="control-btn control-btn--primary"
              onClick={() => handleNewGame(difficulty)}
              title="Novo Jogo"
            >
              🎲
            </button>
          </div>
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && (
        <div className="settings-panel">
          <label className="setting-item">
            <span className="setting-label">Auto-marcar ✕ ao colocar Rainha</span>
            <div
              className={`toggle ${autoMarkX ? 'toggle--active' : ''}`}
              onClick={() => setAutoMarkX(!autoMarkX)}
            >
              <div className="toggle-thumb" />
            </div>
          </label>
          <div className="setting-info">
            <span className="info-icon">💡</span>
            <span>Clique uma vez = ✕ &nbsp;|&nbsp; Dois cliques rápidos = 👑</span>
          </div>
        </div>
      )}

      {/* Hint Panel */}
      {showHint && hint && (
        <div className="hint-panel">
          <div className="hint-header">
            <span className="hint-icon">💡</span>
            <span className="hint-title">Dica</span>
            <button className="hint-close" onClick={() => setShowHint(false)}>✕</button>
          </div>
          <p className="hint-text">{hint.message}</p>
        </div>
      )}

      {/* Game Board */}
      {isLoading ? (
        <div className="loading">
          <div className="loading-spinner" />
          <p>Gerando puzzle...</p>
        </div>
      ) : puzzle ? (
        <GameBoard
          puzzle={puzzle}
          board={board}
          errors={errors}
          hintCells={showHint && hint ? hint.cells : []}
          onCellClick={handleCellClick}
          onCellDoubleClick={handleCellDoubleClick}
        />
      ) : (
        <div className="start-screen">
          <div className="start-crown">👑</div>
          <h2>Bem-vindo ao Queens!</h2>
          <p>Coloque uma rainha em cada linha, coluna e região colorida.</p>
          <p className="start-rules">Rainhas não podem se tocar, nem na diagonal.</p>
          <button className="start-btn" onClick={() => handleNewGame('easy')}>
            Começar a Jogar
          </button>
        </div>
      )}

      {/* How to play */}
      {puzzle && (
        <div className="how-to-play">
          <details>
            <summary>📖 Como jogar</summary>
            <div className="rules-content">
              <ul>
                <li><strong>1 clique</strong> = marcar ✕ (onde a rainha não pode estar)</li>
                <li><strong>2 cliques rápidos</strong> = colocar 👑 Rainha</li>
                <li>Coloque exatamente <strong>1 rainha</strong> por linha, coluna e região colorida</li>
                <li>Rainhas <strong>não podem se tocar</strong>, nem na diagonal</li>
                <li>O puzzle sempre pode ser resolvido por <strong>lógica</strong>, sem chute!</li>
              </ul>
            </div>
          </details>
        </div>
      )}

      {/* Victory Modal */}
      {isWon && (
        <VictoryModal
          timer={timer}
          moves={moves}
          onPlayAgain={() => handleNewGame(difficulty)}
          onClose={() => { }}
        />
      )}
    </main>
  );
}
