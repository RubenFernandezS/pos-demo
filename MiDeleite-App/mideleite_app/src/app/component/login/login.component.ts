import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';
import { DemoService } from 'src/app/services/demo.service';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.css'],
    standalone: false
})
export class LoginComponent implements OnInit {
  username: string = '';
  password: string = '';
  showPassword: boolean = false;
  login: boolean = false;
  loginError: string = '';
  readonly demo = this.demoService.datos;

  constructor(
    private authService: AuthService,
    private router: Router,
    private demoService: DemoService,
  ) {
    if (this.authService.userData) {
      this.router.navigate(['/pos']);
    }
  }

  ngOnInit() {}

  entrarDemo(usuario: string, clave: string) {
    this.username = usuario;
    this.password = clave;
    this.onLogin();
  }

  onLogin() {
    this.authService.login(this.username, this.password).subscribe({
      next: (data) => {
        if (data.success) {
          this.router.navigate(['/pos']);
        } else {
          this.login = true;
          this.loginError = data.message;
          setTimeout(() => {
            this.login = false;
          }, 6000);
        }
      },
      error: (err) => {
        this.login = true;
        this.loginError =
          err.error?.message || 'No se pudo conectar con el servidor';
        setTimeout(() => {
          this.login = false;
        }, 6000);
      },
    });
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }
}
