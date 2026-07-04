import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of, switchMap } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { OrderService } from '../../../core/services/order.service';
import { Order } from '../../../core/models/order.interface';
import { ORDER_STATUS_LABELS } from '../../../core/constants/order-status.labels';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-order-history',
  standalone: true,
  imports: [CommonModule, LoadingSpinnerComponent],
  templateUrl: './order-history.component.html',
  styleUrl: './order-history.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderHistoryComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  orders = signal<Order[]>([]);
  isLoading = signal(true);
  readonly statusLabels = ORDER_STATUS_LABELS;

  constructor(
    private authService: AuthService,
    private orderService: OrderService
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$
      .pipe(
        switchMap(user => (user ? this.orderService.getByUser(user.uid) : of([]))),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(orders => {
        this.orders.set(orders);
        this.isLoading.set(false);
      });
  }
}
