import { memo } from 'react';
import { Clock, CheckCircle2, XCircle } from 'lucide-react';
import { formatStatusKRS } from '../utils/format';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

/**
 * Komponen badge untuk status KRS dengan React.memo untuk optimasi
 */
const StatusBadge = memo(function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const statusInfo = formatStatusKRS(status);
  
  const icons: Record<string, typeof Clock> = {
    pending: Clock,
    approved: CheckCircle2,
    rejected: XCircle,
    cancelled: XCircle,
  };
  
  const Icon = icons[status] || Clock;

  return (
    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color} ${className}`}>
      <Icon className="h-4 w-4" />
      {statusInfo.label}
    </span>
  );
});

StatusBadge.displayName = 'StatusBadge';

export default StatusBadge;
