import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';

interface ActiveItems {
  [key: string]: boolean;
  activePos: boolean;

  activeProduct: boolean;
  activeClient: boolean;
  activeBill: boolean;
  activeReport: boolean;
  activeUser: boolean;
}

@Component({
    selector: 'app-header',
    templateUrl: './header.component.html',
    styleUrls: ['./header.component.css'],
    standalone: false
})
export class HeaderComponent implements OnInit {
  activeItems: ActiveItems = {
    activePos: true,
    activeProduct: false,
    activeClient: false,
    activeBill: false,
    activeReport: false,
    activeUser: false,
  };

  user = this.authService.userData;
  constructor(private authService: AuthService, private router: Router) {
    this.user = this.authService.userData;
  }

  ngOnInit(): void {}

  changeActive(active: string) {
    Object.keys(this.activeItems).forEach((key) => {
      this.activeItems[key] = false;
    });
    // Activar solo la seleccionada
    this.activeItems[active] = true;
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
