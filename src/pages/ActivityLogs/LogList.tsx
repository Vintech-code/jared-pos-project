import { memo, useMemo } from 'react';
import type { Notification } from '../../services/notificationService';
import { getNotificationColor, getNotificationIcon } from '../../utils/notificationHelpers';

type Props = {
  logs: Notification[];
  typeLabels: Record<string, string>;
  formatDate: (value: string | undefined | null) => string;
};

const LogList = memo(({ logs, typeLabels, formatDate }: Props) => {
  const rendered = useMemo(() => logs.map((log) => {
    const tone = getNotificationColor(log.type);
    const softBg = `${tone}12`;
    const softBorder = `${tone}26`;
    return (
      <div key={log.id} className="px-6 py-4 transition hover:bg-slate-50">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          {/* Main Content */}
          <div className="flex gap-4 flex-1">
            <div
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border text-base"
              style={{ color: tone, backgroundColor: softBg, borderColor: softBorder }}
            >
              {getNotificationIcon(log.type)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-slate-900">{log.message}</p>
                <span
                  className="rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide"
                  style={{ color: tone, backgroundColor: softBg, borderColor: softBorder }}
                >
                  {typeLabels[log.type] || log.type}
                </span>
                {!log.read && (
                  <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                    New
                  </span>
                )}
              </div>
              <div className="mt-2 space-y-1">
                {log.product_name && (
                  <p className="text-sm text-slate-600">
                    <span className="font-medium text-slate-700">Product:</span> {log.product_name}
                  </p>
                )}
                {log.quantity !== undefined && (
                  <p className="text-sm text-slate-600">
                    <span className="font-medium text-slate-700">Quantity:</span> {log.quantity}
                  </p>
                )}
                <p className="text-xs text-slate-500">{formatDate(log.created_at)}</p>
              </div>
            </div>
          </div>

          {/* Metadata */}
          <div className="flex flex-wrap items-center gap-2">
            {log.product_name && (
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap">
                {log.product_name}
              </span>
            )}
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 whitespace-nowrap">
              ID: {log.id}
            </span>
          </div>
        </div>
      </div>
    );
  }), [logs, typeLabels, formatDate]);

  return <>{rendered}</>;
});

export default LogList;
