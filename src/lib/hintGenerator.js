/**
 * Hint Generator - Direct & Specific
 * Uses the puzzle solution + deep contradiction analysis to explain
 * exactly which cell to pick and WHY every other option fails.
 */

import { CELL_EMPTY, CELL_X, CELL_QUEEN } from '@/hooks/useGameState';

export function generateHint(board, puzzle) {
    if (!puzzle) return null;

    const n = puzzle.size;
    const solution = puzzle.solution;

    // Build current constraint state
    const possible = Array.from({ length: n }, () => Array(n).fill(true));
    const placedQueens = [];

    for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
            if (board[r][c] === CELL_X) {
                possible[r][c] = false;
            } else if (board[r][c] === CELL_QUEEN) {
                placedQueens.push([r, c]);
                eliminateFrom(possible, n, r, c, puzzle.regions);
            }
        }
    }

    const regionsWithQueens = new Set(placedQueens.map(([r, c]) => puzzle.regions[r][c]));
    const rowsWithQueens = new Set(placedQueens.map(([r]) => r));
    const colsWithQueens = new Set(placedQueens.map(([, c]) => c));
    const cn = (regId) => getColorName(puzzle.colors[regId]);

    // ─── PRIORITY 1: Find forced placement (only 1 option) ──────────────

    // Check regions
    for (let regId = 0; regId < n; regId++) {
        if (regionsWithQueens.has(regId)) continue;
        const cells = getCellsInRegion(n, regId, possible, puzzle.regions);
        if (cells.length === 1) {
            const [r, c] = cells[0];
            const reasons = buildEliminationReasons(n, regId, r, c, placedQueens, puzzle);
            return {
                type: 'direct',
                message: `👑 Coloque a rainha na LINHA ${r + 1}, COLUNA ${c + 1} (região ${cn(regId)})\n\n` +
                    `A região ${cn(regId)} só tem essa posição disponível.\n\n` +
                    `As outras foram eliminadas:\n${reasons}`,
                cells: [[r, c]],
            };
        }
    }

    // Check rows
    for (let r = 0; r < n; r++) {
        if (rowsWithQueens.has(r)) continue;
        const cells = [];
        for (let c = 0; c < n; c++) if (possible[r][c]) cells.push(c);
        if (cells.length === 1) {
            const c = cells[0];
            return {
                type: 'direct',
                message: `👑 Coloque a rainha na LINHA ${r + 1}, COLUNA ${c + 1}\n\n` +
                    `A linha ${r + 1} só tem uma posição livre — todas as outras estão bloqueadas.`,
                cells: [[r, c]],
            };
        }
    }

    // Check columns
    for (let c = 0; c < n; c++) {
        if (colsWithQueens.has(c)) continue;
        const cells = [];
        for (let r = 0; r < n; r++) if (possible[r][c]) cells.push(r);
        if (cells.length === 1) {
            const r = cells[0];
            return {
                type: 'direct',
                message: `👑 Coloque a rainha na LINHA ${r + 1}, COLUNA ${c + 1}\n\n` +
                    `A coluna ${c + 1} só tem uma posição livre — todas as outras estão bloqueadas.`,
                cells: [[r, c]],
            };
        }
    }

    // ─── PRIORITY 2: Region-line elimination ─────────────────────────────

    for (let regId = 0; regId < n; regId++) {
        if (regionsWithQueens.has(regId)) continue;
        const cells = getCellsInRegion(n, regId, possible, puzzle.regions);
        if (cells.length === 0) continue;

        const rows = new Set(cells.map(([r]) => r));
        if (rows.size === 1) {
            const row = [...rows][0];
            const toElim = [];
            for (let c = 0; c < n; c++) {
                if (puzzle.regions[row][c] !== regId && possible[row][c]) toElim.push(c + 1);
            }
            if (toElim.length > 0) {
                return {
                    type: 'eliminate',
                    message: `✕ Marque X na linha ${row + 1}, colunas ${toElim.join(', ')}\n\n` +
                        `Motivo: A região ${cn(regId)} só tem posições na linha ${row + 1}.\n` +
                        `Portanto a rainha dessa linha obrigatoriamente pertence à região ${cn(regId)}.\n` +
                        `Todas as outras células da linha ${row + 1} podem ser eliminadas.`,
                    cells: cells,
                };
            }
        }

        const cols = new Set(cells.map(([, c]) => c));
        if (cols.size === 1) {
            const col = [...cols][0];
            const toElim = [];
            for (let r = 0; r < n; r++) {
                if (puzzle.regions[r][col] !== regId && possible[r][col]) toElim.push(r + 1);
            }
            if (toElim.length > 0) {
                return {
                    type: 'eliminate',
                    message: `✕ Marque X na coluna ${col + 1}, linhas ${toElim.join(', ')}\n\n` +
                        `Motivo: A região ${cn(regId)} só tem posições na coluna ${col + 1}.\n` +
                        `Portanto a rainha dessa coluna obrigatoriamente pertence à região ${cn(regId)}.\n` +
                        `Todas as outras células da coluna ${col + 1} podem ser eliminadas.`,
                    cells: cells,
                };
            }
        }
    }

    // ─── PRIORITY 3: Contradiction-based — simulate each option ─────────

    for (let regId = 0; regId < n; regId++) {
        if (regionsWithQueens.has(regId)) continue;
        const cells = getCellsInRegion(n, regId, possible, puzzle.regions);
        if (cells.length < 2 || cells.length > 5) continue;

        for (const [tr, tc] of cells) {
            if (tr === solution[tr] && tc === solution[tr]) continue; // skip correct answer
            const reason = findContradiction(n, tr, tc, possible, puzzle.regions, regionsWithQueens, puzzle.colors);
            if (reason) {
                return {
                    type: 'eliminate_cell',
                    message: `✕ Elimine a posição (L${tr + 1}, C${tc + 1}) da região ${cn(regId)}\n\n` +
                        `Se colocarmos a rainha ali:\n${reason}\n\n` +
                        `Portanto (L${tr + 1}, C${tc + 1}) é IMPOSSÍVEL. Marque ✕ ali!`,
                    cells: [[tr, tc]],
                };
            }
        }
    }

    // ─── PRIORITY 4: Use solution to give direct answer ──────────────────

    // Find most constrained unplaced queen
    let bestRow = -1, bestCount = Infinity;
    for (let r = 0; r < n; r++) {
        if (rowsWithQueens.has(r)) continue;
        let count = 0;
        for (let c = 0; c < n; c++) if (possible[r][c]) count++;
        if (count > 0 && count < bestCount) {
            bestCount = count;
            bestRow = r;
        }
    }

    if (bestRow >= 0) {
        const r = bestRow;
        const c = solution[r];
        const regId = puzzle.regions[r][c];

        // Build specific reasons why each wrong option fails
        const wrongOptions = [];
        for (let cc = 0; cc < n; cc++) {
            if (cc === c || !possible[r][cc]) continue;
            const reason = findContradiction(n, r, cc, possible, puzzle.regions, regionsWithQueens, puzzle.colors);
            if (reason) {
                wrongOptions.push(`❌ (L${r + 1},C${cc + 1}): ${reason.split('\n')[0]}`);
            } else {
                // If we can't find contradiction via simple simulation, explain via solution
                wrongOptions.push(`❌ (L${r + 1},C${cc + 1}): Leva a um beco sem saída nas próximas jogadas`);
            }
        }

        const wrongText = wrongOptions.length > 0
            ? `\nPor que as outras opções falham:\n${wrongOptions.join('\n')}\n`
            : '';

        return {
            type: 'direct',
            message: `👑 Coloque a rainha na LINHA ${r + 1}, COLUNA ${c + 1} (região ${cn(regId)})\n` +
                wrongText +
                `\n✅ (L${r + 1},C${c + 1}) é a posição correta!`,
            cells: [[r, c]],
        };
    }

    return {
        type: 'general',
        message: '💡 Procure regiões com poucas posições possíveis e elimine por exclusão!',
        cells: [],
    };
}

// ─── Helpers ────────────────────────────────────────────────────────────

function eliminateFrom(possible, n, r, c, regions) {
    possible[r][c] = false;
    for (let cc = 0; cc < n; cc++) possible[r][cc] = false;
    for (let rr = 0; rr < n; rr++) possible[rr][c] = false;
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < n && nc >= 0 && nc < n) possible[nr][nc] = false;
        }
    }
    const regId = regions[r][c];
    for (let rr = 0; rr < n; rr++)
        for (let cc = 0; cc < n; cc++)
            if (regions[rr][cc] === regId) possible[rr][cc] = false;
}

function getCellsInRegion(n, regId, possible, regions) {
    const cells = [];
    for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++)
            if (regions[r][c] === regId && possible[r][c]) cells.push([r, c]);
    return cells;
}

function buildEliminationReasons(n, regId, qr, qc, placedQueens, puzzle) {
    const reasons = [];
    for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
            if (puzzle.regions[r][c] !== regId || (r === qr && c === qc)) continue;
            for (const [pr, pc] of placedQueens) {
                if (pr === r) {
                    reasons.push(`• (L${r + 1},C${c + 1}): mesma linha que a rainha em (L${pr + 1},C${pc + 1})`);
                    break;
                }
                if (pc === c) {
                    reasons.push(`• (L${r + 1},C${c + 1}): mesma coluna que a rainha em (L${pr + 1},C${pc + 1})`);
                    break;
                }
                if (Math.abs(pr - r) <= 1 && Math.abs(pc - c) <= 1) {
                    reasons.push(`• (L${r + 1},C${c + 1}): adjacente à rainha em (L${pr + 1},C${pc + 1})`);
                    break;
                }
            }
        }
    }
    return [...new Set(reasons)].slice(0, 6).join('\n') || '• Eliminadas por restrições de linha/coluna/adjacência';
}

/** Simulate placing queen at (tr,tc) and find a specific contradiction */
function findContradiction(n, tr, tc, possible, regions, regionsWithQueens, colors) {
    const sim = possible.map(row => [...row]);
    // Eliminate from simulated placement
    for (let cc = 0; cc < n; cc++) sim[tr][cc] = false;
    for (let rr = 0; rr < n; rr++) sim[rr][tc] = false;
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            const nr = tr + dr, nc = tc + dc;
            if (nr >= 0 && nr < n && nc >= 0 && nc < n) sim[nr][nc] = false;
        }
    }
    const regId = regions[tr][tc];
    for (let rr = 0; rr < n; rr++)
        for (let cc = 0; cc < n; cc++)
            if (regions[rr][cc] === regId) sim[rr][cc] = false;

    // Check rows — any row with no queen and no options?
    for (let r = 0; r < n; r++) {
        if (r === tr) continue;
        let hasOption = false;
        for (let c = 0; c < n; c++) if (sim[r][c]) { hasOption = true; break; }
        if (!hasOption) {
            return `A linha ${r + 1} ficaria completamente bloqueada — sem nenhuma posição para rainha`;
        }
    }

    // Check columns
    for (let c = 0; c < n; c++) {
        if (c === tc) continue;
        let hasOption = false;
        for (let r = 0; r < n; r++) if (sim[r][c]) { hasOption = true; break; }
        if (!hasOption) {
            return `A coluna ${c + 1} ficaria completamente bloqueada — sem nenhuma posição para rainha`;
        }
    }

    // Check regions
    for (let rid = 0; rid < n; rid++) {
        if (rid === regId || regionsWithQueens.has(rid)) continue;
        let hasOption = false;
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (regions[r][c] === rid && sim[r][c]) { hasOption = true; break; }
            }
            if (hasOption) break;
        }
        if (!hasOption) {
            const colorName = getColorName(colors[rid]);
            return `A região ${colorName} ficaria sem nenhuma posição livre — impossível colocar rainha nela`;
        }
    }

    // deeper: check if placing creates a chain reaction
    // Try one more level of propagation
    let changed = true;
    const placed2 = [[tr, tc]];
    while (changed) {
        changed = false;
        // Check for forced placements
        for (let r = 0; r < n; r++) {
            if (placed2.some(([pr]) => pr === r)) continue;
            const opts = [];
            for (let c = 0; c < n; c++) if (sim[r][c]) opts.push(c);
            if (opts.length === 0) return `Após propagação: a linha ${r + 1} ficaria sem opções`;
            if (opts.length === 1) {
                const c = opts[0];
                placed2.push([r, c]);
                // eliminate
                for (let cc = 0; cc < n; cc++) sim[r][cc] = false;
                for (let rr = 0; rr < n; rr++) sim[rr][c] = false;
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        const nr = r + dr, nc = c + dc;
                        if (nr >= 0 && nr < n && nc >= 0 && nc < n) sim[nr][nc] = false;
                    }
                }
                const rid = regions[r][c];
                for (let rr = 0; rr < n; rr++)
                    for (let cc = 0; cc < n; cc++)
                        if (regions[rr][cc] === rid) sim[rr][cc] = false;
                changed = true;
            }
        }
    }

    return null;
}

function getColorName(hex) {
    const m = {
        '#E8647C': 'rosa', '#4ECDC4': 'turquesa', '#F7B731': 'amarela',
        '#7C5CE7': 'roxa', '#FF8A5C': 'coral', '#26DE81': 'verde',
        '#45AAF2': 'azul', '#FC5C65': 'vermelha', '#FD9644': 'laranja',
        '#A55EEA': 'violeta',
    };
    return m[hex] || 'colorida';
}
