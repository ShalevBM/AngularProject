import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { OrderService } from '../../../core/services/order.service';
import { Order, OrderStatus } from '../../../core/models/order.interface';
import { ORDER_STATUS_LABELS } from '../../../core/constants/order-status.labels';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-order-management',
  standalone: true,
  imports: [CommonModule, ConfirmDialogComponent, LoadingSpinnerComponent],
  templateUrl: './order-management.component.html',
  styleUrl: './order-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderManagementComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  orders = signal<Order[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');
  orderPendingDelete = signal<Order | null>(null);
  statusOptions: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  readonly statusLabels = ORDER_STATUS_LABELS;

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.orderService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: orders => {
          this.orders.set(orders);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set('שגיאה בטעינת ההזמנות');
        }
      });
  }

  updateStatus(order: Order, status: OrderStatus): void {
    this.orderService
      .updateStatus(order.id, status)
      .catch(() => this.errorMessage.set('שגיאה בעדכון סטטוס ההזמנה'));
  }

  requestDelete(order: Order): void {
    this.orderPendingDelete.set(order);
  }

  cancelDelete(): void {
    this.orderPendingDelete.set(null);
  }

  async confirmDelete(): Promise<void> {
    const order = this.orderPendingDelete();
    if (!order) {
      return;
    }

    try {
      await this.orderService.delete(order.id);
      this.orderPendingDelete.set(null);
    } catch {
      this.errorMessage.set('שגיאה במחיקת ההזמנה');
      this.orderPendingDelete.set(null);
    }
  }
}
