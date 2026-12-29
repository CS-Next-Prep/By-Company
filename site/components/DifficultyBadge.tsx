type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Unknown' | string;

interface DifficultyBadgeProps {
  difficulty: Difficulty;
}

const classMap: Record<string, string> = {
  Easy:    'badge badge-easy',
  Medium:  'badge badge-medium',
  Hard:    'badge badge-hard',
  Unknown: 'badge badge-unknown',
};

export default function DifficultyBadge({ difficulty }: DifficultyBadgeProps) {
  const className = classMap[difficulty] || 'badge badge-unknown';
  return (
    <span className={className}>
      {difficulty}
    </span>
  );
}
