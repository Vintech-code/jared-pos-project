import { useState } from 'react';
import { Bell, BellDot } from 'lucide-react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './NotificationBell.css';
import { useNotifications } from '../../hooks/useNotifications.ts';
import { 
  formatNotificationDate, 
  getNotificationIcon, 
  getNotificationColor, 
  useNotificationNavigation 
} from '../../utils/notificationHelpers.tsx';

const typeLabels: Record<string, string> = {
  product_added: 'Product Added',
  inventory_update: 'Inventory Updated',
  customer_added: 'Customer Added',
  damaged_product_reported: 'Damaged Report',
  product_received: 'Stock Received',
  product_deducted: 'Stock Deducted',
  product_archived: 'Product Archived',
  product_configured: 'Product Configured',
  product_unhidden: 'Product Unhidden',
  customer_product_added: 'Customer Purchase',
  out_of_stock: 'Out of Stock',
  critical_stock: 'Critical Stock',
  low_stock: 'Low Stock',
  product_refunded: 'Product Refunded',
  inventory_deducted: 'Inventory Deducted'
};

const numberWords: Record<number, string> = {
  0: 'zero',
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
  9: 'nine',
  10: 'ten'
};

const formatItemCount = (quantity: number) => {
  const noun = quantity === 1 ? 'item' : 'items';
  const word = numberWords[quantity];
  const display = word ? `${word.charAt(0).toUpperCase()}${word.slice(1)}` : quantity;
  return `${display} ${noun}`;
};

const formatMessage = (message: string) => {
  if (!message) return '';
  let text = message;
  text = text.replace(/\s*\(\d+\s+items?\)\.?$/i, '');
  text = text.replace(/Purchase\s+PUR-(\d{6,})-(\d+)/i, 'Purchase Order #$1-$2');
  text = text.replace(/PUR-(\d{6,})-(\d+)/i, 'Order #$1-$2');
  return text.trim();
};

const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const { handleNotificationClick } = useNotificationNavigation();

  const handleNotificationItemClick = async (notification: any) => {
    try {
      await markAsRead(notification.id);
      handleNotificationClick(notification);
      setIsOpen(false);
    } catch (error) {
      toast.error('Could not mark as read');
    }
  };

  return (
    <div className="notification-bell">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="notification-button"
        aria-label="Toggle notifications"
      >
        {unreadCount > 0 ? (
          <BellDot style={{ width: 24, height: 24 }} />
        ) : (
          <Bell style={{ width: 24, height: 24 }} />
        )}

        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown">
          <div className="notification-header">
            <h4 className="notification-title">
              <Bell style={{ width: 20, height: 20, color: '#f59e0b' }} />
              Notifications
              {unreadCount > 0 && (
                <span className="notification-count-badge">
                  {unreadCount}
                </span>
              )}
            </h4>
            <button
              onClick={markAllAsRead}
              className="mark-all-button"
            >
              Mark all as read
            </button>
          </div>

          <div className="notification-list">
            {loading ? (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <br />Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="empty-state">
                <Bell className="empty-icon" />
                <br />No notifications yet
              </div>
            ) : (
              [...notifications]
                .slice()
                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                .map(notification => (
                (() => {
                  const tone = getNotificationColor(notification.type);
                  const softBg = `${tone}1a`; // ~10% opacity
                  const softBorder = `${tone}33`; // ~20% opacity
                  const cleanMessage = formatMessage(notification.message || '');
                  const formattedItemCount = notification.quantity !== undefined && notification.quantity !== null
                    ? formatItemCount(notification.quantity)
                    : null;
                  return (
                <div
                  key={notification.id}
                  onClick={() => handleNotificationItemClick(notification)}
                  className={`notification-item ${!notification.read ? 'unread' : 'read'}`}
                >
                  <div className="notification-content">
                    <div 
                      className="notification-icon" 
                      style={{ color: tone, backgroundColor: softBg, borderColor: softBorder }}
                    >
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="notification-text">
                      <div className="flex items-center gap-2">
                        <p className="notification-message">
                          {cleanMessage}
                        </p>
                        {notification.type && (
                          <span className="notification-type-pill" style={{ color: tone, backgroundColor: softBg, borderColor: softBorder }}>
                            {typeLabels[notification.type] || notification.type}
                          </span>
                        )}
                      </div>
                      {notification.product_name && (
                        <p className="notification-product">{notification.product_name}</p>
                      )}
                      {formattedItemCount && (
                        <p className="notification-quantity">
                          Quantity: {formattedItemCount}
                        </p>
                      )}
                      <p className="notification-date">
                        {formatNotificationDate(notification.created_at)}
                      </p>
                    </div>
                    {!notification.read && (
                      <div className="notification-unread-dot"></div>
                    )}
                  </div>
                </div>
                );
              })()
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;