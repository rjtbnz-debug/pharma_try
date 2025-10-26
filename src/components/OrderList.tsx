import { Order } from '../types';
import { OrderCard } from './OrderCard';

interface OrderListProps {
  orders: Order[];
  emptyPlaceholder?: string;
  onSelectOrder?: (order: Order) => void;
}

export function OrderList({ orders, emptyPlaceholder = 'No orders found', onSelectOrder }: OrderListProps) {
  if (!orders.length) {
    return <div className="empty-state">{emptyPlaceholder}</div>;
  }

  return (
    <div>
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} onSelect={onSelectOrder} />
      ))}
    </div>
  );
}
