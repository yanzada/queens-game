'use client';

const DIFFICULTIES = [
    { key: 'easy', label: 'Fácil', desc: '5×5' },
    { key: 'medium', label: 'Médio', desc: '6×6' },
    { key: 'hard', label: 'Difícil', desc: '7×7' },
    { key: 'veryHard', label: 'Muito Difícil', desc: '8×8' },
];

export default function DifficultySelector({ current, onSelect }) {
    return (
        <div className="difficulty-selector">
            {DIFFICULTIES.map((d) => (
                <button
                    key={d.key}
                    className={`diff-btn ${current === d.key ? 'diff-btn--active' : ''}`}
                    onClick={() => onSelect(d.key)}
                >
                    <span className="diff-label">{d.label}</span>
                    <span className="diff-desc">{d.desc}</span>
                </button>
            ))}
        </div>
    );
}
