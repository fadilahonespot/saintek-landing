import { memo } from 'react';
import { formatGrade } from '../utils/format';

interface GradeBadgeProps {
  grade: string | null | undefined;
  className?: string;
}

/**
 * Komponen badge untuk grade dengan React.memo untuk optimasi
 */
const GradeBadge = memo(function GradeBadge({ grade, className = '' }: GradeBadgeProps) {
  if (!grade) return null;

  const getGradeColor = (g: string) => {
    const colors: Record<string, string> = {
      A: 'bg-green-100 text-green-700',
      'A-': 'bg-green-100 text-green-700',
      'B+': 'bg-blue-100 text-blue-700',
      B: 'bg-blue-100 text-blue-700',
      'B-': 'bg-blue-100 text-blue-700',
      'C+': 'bg-yellow-100 text-yellow-700',
      C: 'bg-yellow-100 text-yellow-700',
      'C-': 'bg-orange-100 text-orange-700',
      D: 'bg-red-100 text-red-700',
      E: 'bg-red-100 text-red-700',
    };
    return colors[g] || 'bg-slate-100 text-slate-700';
  };

  const formattedGrade = formatGrade(grade);
  const colorClass = getGradeColor(formattedGrade);

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${colorClass} ${className}`}>
      {formattedGrade}
    </span>
  );
});

GradeBadge.displayName = 'GradeBadge';

export default GradeBadge;
