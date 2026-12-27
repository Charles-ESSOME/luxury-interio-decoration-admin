import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { authChildGuard, authGuard, permissionGuard } from './core/auth/auth.guard';
import { AuthService } from './core/auth/auth.service';

export const routes: Routes = [
    {
        path: 'login',
        loadComponent: () => import('./pages/auth/login/login.component').then(m => m.LoginComponent)
    },
    {
        path: '',
        component: AdminLayoutComponent,
        canActivate: [authGuard],
        canActivateChild: [authChildGuard],
        children: [
            { path: '', redirectTo: () => inject(AuthService).homeUrl(), pathMatch: 'full' },
            {
                path: 'dashboard',
                canActivate: [permissionGuard('dashboard.view')],
                loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent)
            },
            {
                path: 'products',
                canActivate: [permissionGuard('catalog.manage')],
                loadComponent: () => import('./pages/products/product-list/product-list.component').then(m => m.ProductListComponent)
            },
            {
                path: 'products/new',
                canActivate: [permissionGuard('catalog.manage')],
                loadComponent: () => import('./pages/products/product-form/product-form.component').then(m => m.ProductFormComponent)
            },
            {
                path: 'products/edit/:id',
                canActivate: [permissionGuard('catalog.manage')],
                loadComponent: () => import('./pages/products/product-form/product-form.component').then(m => m.ProductFormComponent)
            },
            {
                path: 'orders',
                canActivate: [permissionGuard('orders.manage')],
                loadComponent: () => import('./pages/orders/order-list/order-list.component').then(m => m.OrderListComponent)
            },
            {
                path: 'orders/:id',
                canActivate: [permissionGuard('orders.manage')],
                loadComponent: () => import('./pages/orders/order-detail/order-detail.component').then(m => m.OrderDetailComponent)
            },
            {
                path: 'bookings',
                canActivate: [permissionGuard('bookings.manage')],
                loadComponent: () => import('./pages/bookings/booking-list/booking-list.component').then(m => m.BookingListComponent)
            },
            {
                path: 'users',
                canActivate: [permissionGuard('users.view')],
                loadComponent: () => import('./pages/users/user-list.component').then(m => m.UserListComponent)
            },
            {
                path: 'users/:id',
                canActivate: [permissionGuard('users.view')],
                loadComponent: () => import('./pages/users/user-detail.component').then(m => m.UserDetailComponent)
            },
            {
                path: 'audit',
                canActivate: [permissionGuard('team.manage')],
                loadComponent: () => import('./pages/audit/audit-list.component').then(m => m.AuditListComponent)
            },
            {
                path: 'referrals',
                canActivate: [permissionGuard('referrals.manage')],
                loadComponent: () => import('./pages/referrals/referral-list.component').then(m => m.ReferralListComponent)
            },
            {
                path: 'referrals/referrers/:id',
                canActivate: [permissionGuard('referrals.manage')],
                loadComponent: () => import('./pages/referrals/referrer-detail.component').then(m => m.ReferrerDetailComponent)
            },
            {
                path: 'coupons',
                canActivate: [permissionGuard('coupons.manage')],
                loadComponent: () => import('./pages/coupons/coupon-list.component').then(m => m.CouponListComponent)
            },
            {
                path: 'blog',
                canActivate: [permissionGuard('content.manage')],
                loadComponent: () => import('./pages/blog/blog-list/blog-list.component').then(m => m.BlogListComponent)
            },
            {
                path: 'blog/new',
                canActivate: [permissionGuard('content.manage')],
                loadComponent: () => import('./pages/blog/blog-form/blog-form.component').then(m => m.BlogFormComponent)
            },
            {
                path: 'blog/edit/:id',
                canActivate: [permissionGuard('content.manage')],
                loadComponent: () => import('./pages/blog/blog-form/blog-form.component').then(m => m.BlogFormComponent)
            },
            {
                path: 'categories',
                canActivate: [permissionGuard('catalog.manage')],
                loadComponent: () => import('./pages/categories/category-list/category-list.component').then(m => m.CategoryListComponent)
            },
            {
                path: 'categories/new',
                canActivate: [permissionGuard('catalog.manage')],
                loadComponent: () => import('./pages/categories/category-form/category-form.component').then(m => m.CategoryFormComponent)
            },
            {
                path: 'categories/edit/:id',
                canActivate: [permissionGuard('catalog.manage')],
                loadComponent: () => import('./pages/categories/category-form/category-form.component').then(m => m.CategoryFormComponent)
            },
            {
                path: 'gallery',
                canActivate: [permissionGuard('content.manage')],
                loadComponent: () => import('./pages/gallery/gallery-list/gallery-list.component').then(m => m.GalleryListComponent)
            },
            {
                path: 'gallery/new',
                canActivate: [permissionGuard('content.manage')],
                loadComponent: () => import('./pages/gallery/gallery-form/gallery-form.component').then(m => m.GalleryFormComponent)
            },
            {
                path: 'gallery/edit/:id',
                canActivate: [permissionGuard('content.manage')],
                loadComponent: () => import('./pages/gallery/gallery-form/gallery-form.component').then(m => m.GalleryFormComponent)
            },
            {
                path: 'account/password',
                loadComponent: () => import('./pages/account/change-password/change-password.component').then(m => m.ChangePasswordComponent)
            },
        ]
    },
    { path: '**', redirectTo: '' }
];
