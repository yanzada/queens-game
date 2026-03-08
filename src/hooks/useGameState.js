'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { generatePuzzle } from '@/lib/puzzleGenerator';

// Cell states
export const CELL_EMPTY = 0;
export const CELL_X = 1;
export const CELL_QUEEN = 2;

export function useGameState() {
    const [puzzle, setPuzzle] = useState(null);
    const [board, setBoard] = useState([]);
    const [difficulty, setDifficulty] = useState('easy');
    const [timer, setTimer] = useState(0);
    const [isRunning, setIsRunning] = useState(false);
    const [moves, setMoves] = useState(0);
    const [isWon, setIsWon] = useState(false);
    const [autoMarkX, setAutoMarkX] = useState(true);
    const [errors, setErrors] = useState([]);
    const [autoMarks, setAutoMarks] = useState({});
    const timerRef = useRef(null);

    useEffect(() => {
        if (isRunning && !isWon) {
            timerRef.current = setInterval(() => {
                setTimer((t) => t + 1);
            }, 1000);
        }
        return () => clearInterval(timerRef.current);
    }, [isRunning, isWon]);

    const newGame = useCallback((diff) => {
        const d = diff || difficulty;
        setDifficulty(d);
        const p = generatePuzzle(d);
        setPuzzle(p);
        setBoard(
            Array.from({ length: p.size }, () => Array(p.size).fill(CELL_EMPTY))
        );
        setTimer(0);
        setMoves(0);
        setIsWon(false);
        setIsRunning(true);
        setErrors([]);
        setAutoMarks({});
        clearInterval(timerRef.current);
    }, [difficulty]);

    // ★ Win check: validate ALL constraints, not just stored solution
    const checkWin = useCallback(
        (currentBoard) => {
            if (!puzzle) return false;
            const n = puzzle.size;

            const queens = [];
            for (let r = 0; r < n; r++) {
                for (let c = 0; c < n; c++) {
                    if (currentBoard[r][c] === CELL_QUEEN) {
                        queens.push([r, c]);
                    }
                }
            }

            // Need exactly n queens
            if (queens.length !== n) return false;

            // Check one queen per row
            const rows = new Set(queens.map(([r]) => r));
            if (rows.size !== n) return false;

            // Check one queen per column
            const cols = new Set(queens.map(([, c]) => c));
            if (cols.size !== n) return false;

            // Check one queen per region
            const regions = new Set(queens.map(([r, c]) => puzzle.regions[r][c]));
            if (regions.size !== n) return false;

            // Check no adjacency (including diagonals)
            for (let i = 0; i < queens.length; i++) {
                for (let j = i + 1; j < queens.length; j++) {
                    const [r1, c1] = queens[i];
                    const [r2, c2] = queens[j];
                    if (Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1) {
                        return false;
                    }
                }
            }

            return true;
        },
        [puzzle]
    );

    const findErrors = useCallback(
        (currentBoard) => {
            if (!puzzle) return [];
            const n = puzzle.size;
            const errorCells = [];
            const queens = [];
            for (let r = 0; r < n; r++) {
                for (let c = 0; c < n; c++) {
                    if (currentBoard[r][c] === CELL_QUEEN) queens.push([r, c]);
                }
            }
            for (let i = 0; i < queens.length; i++) {
                for (let j = i + 1; j < queens.length; j++) {
                    const [r1, c1] = queens[i];
                    const [r2, c2] = queens[j];
                    if (r1 === r2 || c1 === c2 ||
                        (Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1) ||
                        puzzle.regions[r1][c1] === puzzle.regions[r2][c2]) {
                        errorCells.push(`${r1},${c1}`, `${r2},${c2}`);
                    }
                }
            }
            return [...new Set(errorCells)];
        },
        [puzzle]
    );

    const getAutoXCells = useCallback(
        (currentBoard, row, col) => {
            if (!puzzle) return [];
            const n = puzzle.size;
            const marked = [];
            const regionId = puzzle.regions[row][col];

            const tryMark = (r, c) => {
                if (currentBoard[r][c] === CELL_EMPTY) marked.push(`${r},${c}`);
            };

            for (let c = 0; c < n; c++) if (c !== col) tryMark(row, c);
            for (let r = 0; r < n; r++) if (r !== row) tryMark(r, col);
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (dr === 0 && dc === 0) continue;
                    const nr = row + dr, nc = col + dc;
                    if (nr >= 0 && nr < n && nc >= 0 && nc < n) tryMark(nr, nc);
                }
            }
            for (let r = 0; r < n; r++) {
                for (let c = 0; c < n; c++) {
                    if (puzzle.regions[r][c] === regionId && !(r === row && c === col)) {
                        tryMark(r, c);
                    }
                }
            }
            return [...new Set(marked)];
        },
        [puzzle]
    );

    const placeQueenOnBoard = useCallback(
        (prevBoard, row, col, prevAutoMarks) => {
            const newBoard = prevBoard.map((r) => [...r]);
            newBoard[row][col] = CELL_QUEEN;
            let newAutoMarks = { ...prevAutoMarks };

            if (autoMarkX) {
                const cellsToMark = getAutoXCells(prevBoard, row, col);
                for (const key of cellsToMark) {
                    const [r, c] = key.split(',').map(Number);
                    if (newBoard[r][c] === CELL_EMPTY) newBoard[r][c] = CELL_X;
                }
                newAutoMarks[`${row},${col}`] = cellsToMark;
            }
            return { board: newBoard, autoMarks: newAutoMarks };
        },
        [autoMarkX, getAutoXCells]
    );

    const removeQueenFromBoard = useCallback(
        (prevBoard, row, col, prevAutoMarks) => {
            const newBoard = prevBoard.map((r) => [...r]);
            newBoard[row][col] = CELL_EMPTY;
            const queenKey = `${row},${col}`;
            const markedByThisQueen = prevAutoMarks[queenKey] || [];
            const newAutoMarks = { ...prevAutoMarks };
            delete newAutoMarks[queenKey];

            const stillMarked = new Set();
            for (const [, cells] of Object.entries(newAutoMarks)) {
                for (const cell of cells) stillMarked.add(cell);
            }
            for (const cellKey of markedByThisQueen) {
                if (!stillMarked.has(cellKey)) {
                    const [r, c] = cellKey.split(',').map(Number);
                    if (newBoard[r][c] === CELL_X) newBoard[r][c] = CELL_EMPTY;
                }
            }
            return { board: newBoard, autoMarks: newAutoMarks };
        },
        []
    );

    const handleCellClick = useCallback(
        (row, col) => {
            if (!puzzle || isWon) return;
            if (!isRunning) setIsRunning(true);

            setBoard((prev) => {
                const currentState = prev[row][col];
                if (currentState === CELL_QUEEN) {
                    const result = removeQueenFromBoard(prev, row, col, autoMarks);
                    setAutoMarks(result.autoMarks);
                    setMoves((m) => m + 1);
                    setErrors(findErrors(result.board));
                    return result.board;
                }
                const newBoard = prev.map((r) => [...r]);
                if (currentState === CELL_EMPTY) newBoard[row][col] = CELL_X;
                else if (currentState === CELL_X) newBoard[row][col] = CELL_EMPTY;

                setMoves((m) => m + 1);
                setErrors(findErrors(newBoard));
                if (checkWin(newBoard)) { setIsWon(true); setIsRunning(false); }
                return newBoard;
            });
        },
        [puzzle, isWon, isRunning, autoMarks, checkWin, findErrors, removeQueenFromBoard]
    );

    const handleCellDoubleClick = useCallback(
        (row, col) => {
            if (!puzzle || isWon) return;
            if (!isRunning) setIsRunning(true);

            setBoard((prev) => {
                const currentState = prev[row][col];
                if (currentState === CELL_QUEEN) {
                    const result = removeQueenFromBoard(prev, row, col, autoMarks);
                    setAutoMarks(result.autoMarks);
                    setMoves((m) => m + 1);
                    setErrors(findErrors(result.board));
                    return result.board;
                }
                const result = placeQueenOnBoard(prev, row, col, autoMarks);
                setAutoMarks(result.autoMarks);
                setMoves((m) => m + 1);
                setErrors(findErrors(result.board));
                if (checkWin(result.board)) { setIsWon(true); setIsRunning(false); }
                return result.board;
            });
        },
        [puzzle, isWon, isRunning, autoMarks, placeQueenOnBoard, removeQueenFromBoard, checkWin, findErrors]
    );

    const resetBoard = useCallback(() => {
        if (!puzzle) return;
        setBoard(Array.from({ length: puzzle.size }, () => Array(puzzle.size).fill(CELL_EMPTY)));
        setTimer(0);
        setMoves(0);
        setIsWon(false);
        setIsRunning(true);
        setErrors([]);
        setAutoMarks({});
    }, [puzzle]);

    return {
        puzzle, board, difficulty, timer, moves, isWon,
        autoMarkX, errors, setAutoMarkX, newGame,
        handleCellClick, handleCellDoubleClick, resetBoard,
    };
}
