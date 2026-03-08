'use client';

import { memo, useCallback, useRef } from 'react';
import { CELL_EMPTY, CELL_X, CELL_QUEEN } from '@/hooks/useGameState';

function Cell({ row, col, state, color, isError, isHint, onClick, onDoubleClick }) {
    const clickTimeout = useRef(null);

    const handleClick = useCallback(
        (e) => {
            e.preventDefault();
            if (clickTimeout.current) {
                clearTimeout(clickTimeout.current);
                clickTimeout.current = null;
                onDoubleClick(row, col);
            } else {
                clickTimeout.current = setTimeout(() => {
                    clickTimeout.current = null;
                    onClick(row, col);
                }, 250);
            }
        },
        [row, col, onClick, onDoubleClick]
    );

    return (
        <div
            className={`cell ${state === CELL_QUEEN ? 'cell--queen' : ''} ${state === CELL_X ? 'cell--x' : ''
                } ${isError ? 'cell--error' : ''} ${isHint ? 'cell--hint' : ''}`}
            style={{ backgroundColor: color }}
            onClick={handleClick}
            role="button"
            tabIndex={0}
            aria-label={`Cell row ${row + 1}, column ${col + 1}, ${state === CELL_QUEEN ? 'queen' : state === CELL_X ? 'marked' : 'empty'
                }`}
        >
            {state === CELL_QUEEN && <span className="queen-icon">👑</span>}
            {state === CELL_X && <span className="x-mark">✕</span>}
        </div>
    );
}

export default memo(Cell);
