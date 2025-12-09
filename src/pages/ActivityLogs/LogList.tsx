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
      <div key={log.id} className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl border text-slate-700"
            style={{ color: tone, backgroundColor: softBg, borderColor: softBorder }}
          >
            {getNotificationIcon(log.type)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-900">{log.message}</p>
              <span
                className="rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
                style={{ color: tone, backgroundColor: softBg, borderColor: softBorder }}
              >
                {typeLabels[log.type] || log.type}
              </span>
              {!log.read && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Unread</span>}
            </div>
            {log.product_name && (
              <p className="mt-1 text-xs font-medium text-slate-600">Product: {log.product_name}</p>
            )}
            {log.quantity !== undefined && (
              <p className="text-xs text-slate-500">Quantity: {log.quantity}</p>
            )}
            <p className="mt-1 text-xs text-slate-400">{formatDate(log.created_at)}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {log.product_name && (
            <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{log.product_name}</span>
          )}
          <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">ID: {log.id}</span>
        </div>
      </div>
    );
  }), [logs, typeLabels, formatDate]);

  return <>{rendered}</>;
});

export default LogList;
