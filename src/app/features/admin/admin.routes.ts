import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './admin-layout/admin-layout.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      { path: '', redirectTo: 'products', pathMatch: 'full' },
      {
        path: 'products',
        loadComponent: () =>
          import('./product-list/product-list.component').then(m => m.ProductListComponent)
      },
      {
        path: 'products/new',
        loadComponent: () =>
          import('./product-form/product-form.component').then(m => m.ProductFormComponent)
      },
      {
        path: 'products/edit/:id',
        loadComponent: () =>
          import('./product-form/product-form.component').then(m => m.ProductFormComponent)
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./category-list/category-list.component').then(m => m.CategoryListComponent)
      },
      {
        path: 'categories/new',
        loadComponent: () =>
          import('./category-form/category-form.component').then(m => m.CategoryFormComponent)
      },
      {
        path: 'categories/edit/:id',
        loadComponent: () =>
          import('./category-form/category-form.component').then(m => m.CategoryFormComponent)
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./order-management/order-management.component').then(
            m => m.OrderManagementComponent
          )
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./user-management/user-management.component').then(
            m => m.UserManagementComponent
          )
      }
    ]
  }
];
