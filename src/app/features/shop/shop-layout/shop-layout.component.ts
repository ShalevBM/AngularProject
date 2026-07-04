import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-shop-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  templateUrl: './shop-layout.component.html',
  styleUrl: './shop-layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShopLayoutComponent {}
