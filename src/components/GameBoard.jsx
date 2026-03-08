'use client';

import Cell from './Cell';

export default function GameBoard({ puzzle, board, errors, hintCells = [], onCellClick, onCellDoubleClick }) {
    if (!puzzle) return null;

    const n = puzzle.size;
    const hintSet = new Set(hintCells.map(([r, c]) => `${r},${c}`));

    return (
        <div className="board-container">
            <div
                className="board"
                style={{
                    gridTemplateColumns: `repeat(${n}, 1fr)`,
                    gridTemplateRows: `repeat(${n}, 1fr)`,
                }}
            >
                {board.map((row, r) =>
                    row.map((cellState, c) => {
                        const regionId = puzzle.regions[r][c];
                        const color = puzzle.colors[regionId];
                        const isError = errors.includes(`${r},${c}`);
                        const isHint = hintSet.has(`${r},${c}`);

                        const borderClasses = [];
                        if (r === 0 || puzzle.regions[r - 1][c] !== regionId) borderClasses.push('border-top');
                        if (r === n - 1 || puzzle.regions[r + 1]?.[c] !== regionId) borderClasses.push('border-bottom');
                        if (c === 0 || puzzle.regions[r][c - 1] !== regionId) borderClasses.push('border-left');
                        if (c === n - 1 || puzzle.regions[r][c + 1] !== regionId) borderClasses.push('border-right');

                        return (
                            <div key={`${r}-${c}`} className={`cell-wrapper ${borderClasses.join(' ')}`}>
                                <Cell
                                    row={r}
                                    col={c}
                                    state={cellState}
                                    color={color}
                                    isError={isError}
                                    isHint={isHint}
                                    onClick={onCellClick}
                                    onDoubleClick={onCellDoubleClick}
                                />
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
