interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showPercentage?: boolean;
  color?: 'green' | 'orange' | 'red';
}

/** Barra de progresso para metas */
export default function ProgressBar({
  value,
  max = 100,
  label,
  showPercentage = true,
  color = 'green',
}: ProgressBarProps) {
  const percentage = Math.min(100, Math.round((value / max) * 100));

  const colorClass =
    color === 'red' || percentage > 100
      ? 'bg-red-500'
      : color === 'orange' || percentage > 80
      ? 'bg-orange-500'
      : 'bg-primary-500';

  return (
    <div className="w-full">
      {(label || showPercentage) && (
        <div className="flex justify-between text-sm mb-1.5">
          {label && <span className="text-gray-600 dark:text-gray-400">{label}</span>}
          {showPercentage && (
            <span className="font-medium text-gray-900 dark:text-white">{percentage}%</span>
          )}
        </div>
      )}
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
        <div
          className={`h-2.5 rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}
