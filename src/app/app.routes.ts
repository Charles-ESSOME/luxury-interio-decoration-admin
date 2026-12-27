import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { authChildGuard, authGuard } from './core/auth/auth.guard';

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
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
            {
                path: 'dashboard',
                loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent)
            },
            {
                path: 'products',
                loadComponent: () => import('./pages/products/product-list/product-list.component').then(m => m.ProductListComponent)
            },
            {
                path: 'products/new',
                loadComponent: () => import('./pages/products/product-form/product-form.component').then(m => m.ProductFormComponent)
            },
            {
                path: 'products/edit/:id',
                loadComponent: () => import('./pages/products/product-form/product-form.component').then(m => m.ProductFormComponent)
            },
            {
                path: 'orders',
                loadComponent: () => import('./pages/orders/order-list/order-list.component').then(m => m.OrderListComponent)
            },
            {
                path: 'orders/:id',
                loadComponent: () => import('./pages/orders/order-detail/order-detail.component').then(m => m.OrderDetailComponent)
            },
            {
                path: 'bookings',
                loadComponent: () => import('./pages/bookings/booking-list/booking-list.component').then(m => m.BookingListComponent)
            },
            {
                path: 'users',
                loadComponent: () => import('./pages/users/user-list.component').then(m => m.UserListComponent)
            },
            {
                path: 'referrals',
                loadComponent: () => import('./pages/referrals/referral-list.component').then(m => m.ReferralListComponent)
            },
            {
                path: 'referrals/referrers/:id',
                loadComponent: () => import('./pages/referrals/referrer-detail.component').then(m => m.ReferrerDetailComponent)
            },
            {
                path: 'coupons',
                loadComponent: () => import('./pages/coupons/coupon-list.component').then(m => m.CouponListComponent)
            },
            {
                path: 'blog',
                loadComponent: () => import('./pages/blog/blog-list/blog-list.component').then(m => m.BlogListComponent)
            },
            {
                path: 'blog/new',
                loadComponent: () => import('./pages/blog/blog-form/blog-form.component').then(m => m.BlogFormComponent)
            },
            {
                path: 'blog/edit/:id',
                loadComponent: () => import('./pages/blog/blog-form/blog-form.component').then(m => m.BlogFormComponent)
            },
            {
                path: 'categories',
                loadComponent: () => import('./pages/categories/category-list/category-list.component').then(m => m.CategoryListComponent)
            },
            {
                path: 'categories/new',
                loadComponent: () => import('./pages/categories/category-form/category-form.component').then(m => m.CategoryFormComponent)
            },
            {
                path: 'categories/edit/:id',
                loadComponent: () => import('./pages/categories/category-form/category-form.component').then(m => m.CategoryFormComponent)
            },
            {
                path: 'gallery',
                loadComponent: () => import('./pages/gallery/gallery-list/gallery-list.component').then(m => m.GalleryListComponent)
            },
            {
                path: 'gallery/new',
                loadComponent: () => import('./pages/gallery/gallery-form/gallery-form.component').then(m => m.GalleryFormComponent)
            },
            {
                path: 'gallery/edit/:id',
                loadComponent: () => import('./pages/gallery/gallery-form/gallery-form.component').then(m => m.GalleryFormComponent)
            },
            {
                path: 'account/password',
                loadComponent: () => import('./pages/account/change-password/change-password.component').then(m => m.ChangePasswordComponent)
            },
        ]
    },
    { path: '**', redirectTo: '/dashboard' }
];
