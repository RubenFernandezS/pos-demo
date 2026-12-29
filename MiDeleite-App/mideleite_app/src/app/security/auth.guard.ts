import { Injectable } from '@angular/core';
import {
  Router,
  CanActivate,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
} from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  /*canActivate(route: ActivatedRouteSnapshot) {
    const user = this.authservice.userData;

    if (user) {
      return true;
    }

    this.router.navigate(['/login']);
    return false;
  }*/
  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    if (this.authService.isAuthenticated) {
      const roles: string[] | undefined = route.data['roles'];
      if (!roles || roles.includes(this.authService.userData!.role)) {
        return true;
      }
      this.router.navigate(['/pos']);
      return false;
    }

    // Guardar la URL a la que intentaba acceder
    this.router.navigate(['/login'], {
      queryParams: { returnUrl: state.url },
    });
    return false;
  }
}
