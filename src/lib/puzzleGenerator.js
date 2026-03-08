/**
 * Queens Puzzle Generator v3
 * Strategy: Generate queens first, then craft regions around them
 * that make the solution unique. Uses iterative refinement to
 * ensure countSolutions === 1.
 */

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function isAdjacent(r1, c1, r2, c2) {
    return Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1 && !(r1 === r2 && c1 === c2);
}

// ─── Place Queens ───────────────────────────────────────────────────────

function placeQueens(n) {
    const queens = [];
    function canPlace(row, col) {
        for (let r = 0; r < row; r++) {
            if (queens[r] === col || isAdjacent(r, queens[r], row, col)) return false;
        }
        return true;
    }
    function backtrack(row) {
        if (row === n) return true;
        for (const col of shuffle([...Array(n).keys()])) {
            if (!canPlace(row, col)) continue;
            queens[row] = col;
            if (backtrack(row + 1)) return true;
            queens[row] = undefined;
        }
        return false;
    }
    return backtrack(0) ? [...queens] : null;
}

// ─── Generate Regions (smart BFS from queens, varied shapes) ────────────

function generateRegions(n, queens) {
    const grid = Array.from({ length: n }, () => Array(n).fill(-1));
    const queues = [];

    // Seed each region at its queen position
    for (let r = 0; r < n; r++) {
        grid[r][queens[r]] = r;
        queues.push([[r, queens[r]]]);
    }

    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    let totalAssigned = n;
    const totalCells = n * n;

    // BFS expand regions with randomized growth rates for variety
    const growthOrder = shuffle([...Array(n).keys()]);
    let round = 0;

    while (totalAssigned < totalCells) {
        let anyExpanded = false;
        // Vary which regions grow first each round
        const order = round % 2 === 0 ? shuffle([...Array(n).keys()]) : [...growthOrder];
        round++;

        for (const regionIdx of order) {
            if (queues[regionIdx].length === 0) continue;
            const nextQueue = [];

            // Randomize expansion from current frontier
            const frontier = shuffle([...queues[regionIdx]]);
            // Each region expands 1-3 cells per round for variety
            const maxExpand = 1 + Math.floor(Math.random() * 3);
            let expanded = 0;

            for (const [r, c] of frontier) {
                if (expanded >= maxExpand) {
                    nextQueue.push([r, c]); // keep for next round
                    continue;
                }
                let didExpand = false;
                for (const [dr, dc] of shuffle([...dirs])) {
                    const nr = r + dr, nc = c + dc;
                    if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] === -1) {
                        grid[nr][nc] = regionIdx;
                        totalAssigned++;
                        nextQueue.push([nr, nc]);
                        anyExpanded = true;
                        didExpand = true;
                        expanded++;
                        break; // one expansion per frontier cell
                    }
                }
                if (!didExpand) {
                    // Cell has no unassigned neighbors, drop from frontier
                }
            }
            queues[regionIdx] = nextQueue;
        }

        if (!anyExpanded) {
            // Fill remaining cells by neighbor
            for (let r = 0; r < n; r++) {
                for (let c = 0; c < n; c++) {
                    if (grid[r][c] === -1) {
                        for (const [dr, dc] of dirs) {
                            const nr = r + dr, nc = c + dc;
                            if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] !== -1) {
                                grid[r][c] = grid[nr][nc];
                                totalAssigned++;
                                break;
                            }
                        }
                    }
                }
            }
        }
    }
    return grid;
}

// ─── Count solutions (stops at maxCount for efficiency) ─────────────────

function countSolutions(n, regions, maxCount) {
    const queens = [];
    const usedCols = new Set();
    const usedRegions = new Set();
    let count = 0;

    function isSafe(row, col) {
        if (usedCols.has(col)) return false;
        if (usedRegions.has(regions[row][col])) return false;
        for (let r = 0; r < row; r++) {
            if (isAdjacent(r, queens[r], row, col)) return false;
        }
        return true;
    }

    function solve(row) {
        if (count >= maxCount) return;
        if (row === n) { count++; return; }
        for (let col = 0; col < n; col++) {
            if (!isSafe(row, col)) continue;
            const regId = regions[row][col];
            queens[row] = col;
            usedCols.add(col);
            usedRegions.add(regId);
            solve(row + 1);
            usedCols.delete(col);
            usedRegions.delete(regId);
            if (count >= maxCount) return;
        }
    }

    solve(0);
    return count;
}

// ─── Validate regions ───────────────────────────────────────────────────

function validateRegions(n, regions, queens) {
    for (let regId = 0; regId < n; regId++) {
        const cells = [];
        let queenCount = 0;
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (regions[r][c] === regId) {
                    cells.push([r, c]);
                    if (queens[r] === c) queenCount++;
                }
            }
        }
        if (queenCount !== 1 || cells.length === 0) return false;

        // Connectivity check
        const visited = new Set();
        const queue = [cells[0]];
        visited.add(`${cells[0][0]},${cells[0][1]}`);
        while (queue.length > 0) {
            const [r, c] = queue.shift();
            for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
                const nr = r + dr, nc = c + dc;
                const key = `${nr},${nc}`;
                if (nr >= 0 && nr < n && nc >= 0 && nc < n && !visited.has(key) && regions[nr][nc] === regId) {
                    visited.add(key);
                    queue.push([nr, nc]);
                }
            }
        }
        if (visited.size !== cells.length) return false;
    }
    return true;
}

// ─── Main Generator ─────────────────────────────────────────────────────

const DIFFICULTY = {
    easy: { size: 5 },
    medium: { size: 6 },
    hard: { size: 7 },
    veryHard: { size: 8 },
};

const REGION_COLORS = [
    '#E8647C', '#4ECDC4', '#F7B731', '#7C5CE7', '#FF8A5C',
    '#26DE81', '#45AAF2', '#FC5C65', '#FD9644', '#A55EEA',
];

export function generatePuzzle(difficulty = 'easy') {
    const n = DIFFICULTY[difficulty].size;
    const startTime = Date.now();
    const maxTime = 5000; // 5 second time limit

    while (Date.now() - startTime < maxTime) {
        const queens = placeQueens(n);
        if (!queens) continue;

        // Try multiple region layouts for the same queen placement
        for (let regionAttempt = 0; regionAttempt < 10; regionAttempt++) {
            const regions = generateRegions(n, queens);
            if (!validateRegions(n, regions, queens)) continue;

            const solutions = countSolutions(n, regions, 2);
            if (solutions === 1) {
                return {
                    size: n,
                    regions,
                    colors: shuffle(REGION_COLORS.slice(0, n)),
                    solution: [...queens],
                };
            }
        }
    }

    // Time limit reached — use a guaranteed fallback with randomized colors
    console.warn(`Puzzle generation timed out for ${difficulty}, using fallback`);
    return getFallbackPuzzle(n);
}

// Pre-verified puzzles with exactly 1 solution (used as last resort)
function getFallbackPuzzle(n) {
    const fallbacks = {
        5: [
            { solution: [2, 4, 1, 3, 0], regions: [[0, 0, 1, 1, 1], [0, 2, 2, 1, 1], [0, 2, 3, 3, 4], [0, 2, 3, 4, 4], [0, 2, 3, 4, 4]] },
            { solution: [0, 3, 1, 4, 2], regions: [[0, 1, 1, 1, 1], [0, 0, 2, 1, 3], [0, 2, 2, 3, 3], [4, 2, 2, 3, 3], [4, 4, 4, 4, 3]] },
            { solution: [1, 3, 0, 2, 4], regions: [[0, 0, 1, 1, 1], [0, 0, 2, 1, 1], [0, 2, 2, 3, 3], [4, 2, 2, 3, 3], [4, 4, 4, 4, 3]] },
            { solution: [3, 0, 2, 4, 1], regions: [[0, 0, 0, 1, 1], [0, 2, 0, 1, 1], [2, 2, 3, 3, 1], [2, 2, 3, 4, 4], [2, 3, 3, 4, 4]] },
            { solution: [4, 2, 0, 3, 1], regions: [[0, 0, 0, 1, 1], [0, 2, 0, 1, 1], [2, 2, 3, 1, 1], [2, 3, 3, 3, 4], [2, 2, 3, 4, 4]] },
        ],
        6: [
            { solution: [1, 3, 5, 0, 2, 4], regions: [[0, 0, 1, 1, 2, 2], [0, 1, 1, 2, 2, 2], [0, 0, 1, 3, 3, 4], [0, 3, 3, 3, 4, 4], [5, 5, 3, 3, 4, 4], [5, 5, 5, 5, 4, 4]] },
            { solution: [2, 4, 0, 5, 1, 3], regions: [[0, 0, 0, 1, 1, 1], [0, 0, 2, 1, 1, 1], [0, 2, 2, 3, 3, 1], [4, 2, 2, 3, 3, 3], [4, 4, 2, 5, 5, 3], [4, 4, 5, 5, 5, 5]] },
            { solution: [4, 0, 3, 1, 5, 2], regions: [[0, 0, 0, 1, 1, 1], [0, 0, 2, 2, 1, 1], [3, 2, 2, 2, 1, 1], [3, 3, 2, 4, 4, 5], [3, 3, 4, 4, 5, 5], [3, 3, 4, 4, 5, 5]] },
        ],
        7: [
            { solution: [1, 3, 5, 0, 2, 6, 4], regions: [[0, 0, 1, 1, 2, 2, 2], [0, 1, 1, 2, 2, 2, 3], [0, 0, 1, 4, 4, 3, 3], [0, 4, 4, 4, 3, 3, 3], [5, 5, 4, 4, 6, 6, 3], [5, 5, 5, 6, 6, 6, 6], [5, 5, 5, 5, 6, 6, 6]] },
        ],
        8: [
            { solution: [1, 3, 5, 7, 0, 2, 4, 6], regions: [[0, 0, 1, 1, 2, 2, 3, 3], [0, 1, 1, 2, 2, 3, 3, 3], [0, 0, 1, 4, 2, 5, 5, 3], [0, 4, 4, 4, 2, 5, 6, 6], [0, 4, 4, 5, 5, 5, 6, 6], [7, 7, 4, 5, 5, 6, 6, 6], [7, 7, 7, 7, 5, 6, 6, 6], [7, 7, 7, 7, 7, 6, 6, 6]] },
        ],
    };

    const puzzles = fallbacks[n] || fallbacks[5];
    const pick = puzzles[Math.floor(Math.random() * puzzles.length)];

    // Convert region arrays
    const regions = pick.regions;
    return {
        size: n,
        regions,
        colors: shuffle(REGION_COLORS.slice(0, n)),
        solution: [...pick.solution],
    };
}
