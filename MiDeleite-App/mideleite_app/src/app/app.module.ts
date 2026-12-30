import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import {
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { PosComponent } from './component/pos/pos.component';
import { BillingComponent } from './component/billing/billing.component';
import { ClientComponent } from './component/client/client.component';
import { ReportDailyComponent } from './component/reports/report-daily/report-daily.component';
import { ReportsComponent } from './component/reports/reports.component';
import { ProductComponent } from './component/product/product.component';
import { HeaderComponent } from './component/header/header.component';
import { CierresComponent } from './component/reports/cierres/cierres.component';
import { ReportBillComponent } from './component/reports/report-bill/report-bill.component';
import { LoginComponent } from './component/login/login.component';
import { JwtInterceptor } from './security/jwt.interceptor';
import { UserComponent } from './component/user/user.component';
import { PaginadorComponent } from './component/paginador/paginador.component';
import { LogoComponent } from './component/logo/logo.component';
import { NegocioComponent } from './component/negocio/negocio.component';
import { CategoryComponent } from './component/category/category.component';
import { AvisosComponent } from './component/avisos/avisos.component';
import { DialogoComponent } from './component/dialogo/dialogo.component';

@NgModule({
  declarations: [
    AppComponent,
    BillingComponent,
    ClientComponent,
    ReportDailyComponent,
    ReportsComponent,
    PosComponent,
    ProductComponent,
    HeaderComponent,
    CierresComponent,
    ReportBillComponent,
    LoginComponent,
    UserComponent,
    PaginadorComponent,
    CategoryComponent,
    NegocioComponent,
    LogoComponent,
    AvisosComponent,
    DialogoComponent,
  ],
  imports: [BrowserModule, AppRoutingModule, FormsModule, ReactiveFormsModule],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
    provideHttpClient(withInterceptorsFromDi()),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
