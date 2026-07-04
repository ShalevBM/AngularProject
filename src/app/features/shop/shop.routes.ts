import { Routes } from '@angular/router';
import { ShopLayoutComponent } from './shop-layout/shop-layout.component';
import { authGuard } from '../../core/guards/auth.guard';

export const SHOP_ROUTES: Routes = [
  {
    path: '',
    component: ShopLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./product-catalog/product-catalog.component').then(
            m => m.ProductCatalogComponent
          )
      },
      {
        path: 'category/:id',
        loadComponent: () =>
          import('./category-products/category-products.component').then(
            m => m.CategoryProductsComponent
          )
      },
      {
        path: 'product/:id',
        loadComponent: () =>
          import('./product-details/product-details.component').then(
            m => m.ProductDetailsComponent
          )
      },
      {
        path: 'cart',
        loadComponent: () => import('./cart/cart.component').then(m => m.CartComponent)
      },
      {
        path: 'checkout',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./checkout/checkout.component').then(m => m.CheckoutComponent)
      },
      {
        path: 'orders',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./order-history/order-history.component').then(m => m.OrderHistoryComponent)
      },
      {
        path: 'profile',
        canActivate: [authGuard],
        loadComponent: () => import('./profile/profile.component').then(m => m.ProfileComponent)
      },
      {
        path: 'about',
        loadComponent: () => import('./about/about.component').then(m => m.AboutComponent)
      },
      {
        path: 'contact',
        loadComponent: () => import('./contact/contact.component').then(m => m.ContactComponent)
      }
    ]
  }
];
