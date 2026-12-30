import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PosComponent } from './component/pos/pos.component';
import { ProductComponent } from './component/product/product.component';
import { ClientComponent } from './component/client/client.component';
import { BillingComponent } from './component/billing/billing.component';
import { ReportsComponent } from './component/reports/reports.component';
import { ReportDailyComponent } from './component/reports/report-daily/report-daily.component';
import { CierresComponent } from './component/reports/cierres/cierres.component';
import { ReportBillComponent } from './component/reports/report-bill/report-bill.component';
import { LoginComponent } from './component/login/login.component';
import { AuthGuard } from './security/auth.guard';
import { NegocioComponent } from './component/negocio/negocio.component';
import { CategoryComponent } from './component/category/category.component';
import { UserComponent } from './component/user/user.component';

const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  //{ path: '', component: PosComponent },
  { path: 'pos', component: PosComponent, canActivate: [AuthGuard] },
  { path: 'producto', component: ProductComponent, canActivate: [AuthGuard] },
  { path: 'cliente', component: ClientComponent, canActivate: [AuthGuard] },
  {
    path: 'categoria',
    component: CategoryComponent,
    canActivate: [AuthGuard],
    data: { roles: ['admin'] },
  },
  {
    path: 'negocio',
    component: NegocioComponent,
    canActivate: [AuthGuard],
    data: { roles: ['admin'] },
  },
  {
    path: 'user',
    component: UserComponent,
    canActivate: [AuthGuard],
    data: { roles: ['admin'] },
  },
  {
    path: 'facturacion',
    component: BillingComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'reportes',
    component: ReportsComponent,
    children: [
      { path: '', redirectTo: 'reporte-diario', pathMatch: 'full' },
      { path: 'cierres', component: CierresComponent },
      { path: 'reporte-diario', component: ReportDailyComponent },
      { path: 'reporte-ventas', component: ReportBillComponent },
    ],
    canActivate: [AuthGuard],
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
