import { OrderStatus } from '../models/order.interface';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'ממתין',
  processing: 'בטיפול',
  shipped: 'נשלח',
  delivered: 'נמסר',
  cancelled: 'בוטל'
};
