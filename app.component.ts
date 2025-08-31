import { Component } from '@angular/core';
import { CommonService } from 'src/services/common.service';
import { ApplicationUrlsUnauth } from 'src/services/constants/api-enums';
import { TranslationLoaderService } from 'src/services/translationLoader.service';
import { isProtractorLocator } from 'protractor/built/locators';
import { AuthService } from 'src/services/auth.service';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { environment } from 'src/environments/environment';
import { retry } from 'rxjs/operators';
import { LoginRegistrationService } from './login-registration/login-registration-service';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
// declare let ga: Function;
@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  showNavBar: boolean;
  signUpFormParams: any;
  passwordConfirmationCode: any;
  toggleNav: boolean = false;
  userName: any;
  isChatboxOpen: any=false;
  showChatbotForSignup: boolean=false;
  show_close_div: boolean=true;
 
  constructor(private loginRegistrationService: LoginRegistrationService, private commonService: CommonService, private translator: TranslationLoaderService, public authService: AuthService, private router: Router, protected gaService: GoogleAnalyticsService,private route : ActivatedRoute) {
    this.router.events.subscribe(event => {

      if (event instanceof NavigationEnd) {
        this.gaService.pageView(event.urlAfterRedirects)
      }
    });
  }
  ngOnInit() {
    this.fetchEncryptedIdFromParam();
    this.checkForResetPasswordScreen();
    let body = {
      "lookup_type": []
    }
    const language = 'es_US';
    this.commonService.postRequest(body, ApplicationUrlsUnauth.lookUpUrl).subscribe(res => {
      if (res) {
        if (res.lookups) {
          this.translator.loadTranslations(language, res.lookups);
          this.commonService.setLookups(res.lookups)
        }
        if (res.env_properties) {
          this.commonService.setEnvProperties(res.env_properties);
        }
        if (res.display_text) {
          this.commonService.setDisplaytext(res.display_text);
        }
      }
    });
    if (this.authService.getToken()) {
      this.authService.startTimer()
    }

    if (!this.authService.checkIfUserIsLoggedIn()) {
      let path = window.location.href;
      if (path.indexOf('signUp') >= 0) {
        this.router.navigateByUrl('/login-registration/signUp');
      }
      else if (path.indexOf('admin-placing-order') >= 0 || path.indexOf('download-cambio-statement') >= 0 || sessionStorage.getItem('adminPlacingOrder') == 'true') {
        this.authService.startVerfFlowTimer();
        if (sessionStorage.getItem('type') == 'equity')
          this.router.navigateByUrl('/market/equity-order/stocks-order/confirm-order');
        else if (sessionStorage.getItem('type') == 'cambio')
          this.router.navigateByUrl('/market/cambio-order/cambio-orders/confirm-order');
        else if (sessionStorage.getItem('type') == 'fixed_income')
          this.router.navigateByUrl('/market/fixed-income-order/security-order/confirm-order');
        else if (sessionStorage.getItem('type') == 'MARGIN_ORDER') {
          this.router.navigateByUrl('/account/margin-request-orders/confirm-details');
        }
        else if (sessionStorage.getItem('type') == 'loans')
          this.router.navigateByUrl('/market/loans/loan-order/confirm-order');
        else
        this.getEncryptedTokenFromParam()
      }
      else {
        this.getOrderIdAndType();
        this.router.navigateByUrl('/login-registration/signIn');
      }
      return;
    }
    if (sessionStorage.getItem('selectedOption')) {
      if (sessionStorage.getItem('selectedOption') == 'manage-applications') {
        this.router.navigateByUrl('/manage/manage-applications');
        return;
      }
    }
  
  }

  closeChatbot(shouldClose: boolean) {
    if (shouldClose) {
      this.isChatboxOpen = false;
    }
  }
 
  showChatbotFormSignup(){
    this.showChatbotForSignup=!this.showChatbotForSignup
  }
  getOrderIdAndType = () => {
    let url = new URL(window.location.href);
    if(url.searchParams.get("orderid")){
    let data = url.searchParams.get("orderid"); 
    let params = {
     id : data.toString().split('?')[0],
     type : (url.searchParams.get("type")).toString().split("%")[0]
    }
    this.loginRegistrationService.broadcastOrderId(params.id,params.type);
    this.router.navigate(['login-registration/signUp-forms'], { queryParams: params });
    }
  }

  checkForResetPasswordScreen = () => {
    let url = new URL(window.location.href);
    if(url.href.indexOf('ResetPassword') >= 0){
      sessionStorage.setItem('code', url.toString().split('?')[1].split('&')[0].split('=')[1]);
      this.passwordConfirmationCode = url.searchParams.get('confirmationCode');
      this.userName = url.searchParams.get('email');
    }
  } 

  getEncryptedTokenFromParam = () => {
    let url = new URL(window.location.href);
    let data = url.searchParams.get("data");
    let document_id = url.searchParams.get("document_id");
    let token = url.searchParams.get('token');
    let module = url.searchParams.get('module');
    if (data) {
      this.authService.setVerificationToken(data);
      if (this.authService.getVerificationToken())
        this.router.navigateByUrl('/unauthenticate/admin-placing-order');
    }
    if (document_id) {
      let fileName = url.searchParams.get('file_name').toString().split('_')[0] +' '+ url.searchParams.get('file_name').toString().split('_')[1];
      sessionStorage.setItem('document_id', document_id);
      sessionStorage.setItem('module', module);
      sessionStorage.setItem('fileName', fileName);
      this.authService.setVerificationToken(token);
      if (this.authService.getVerificationToken())
        this.router.navigateByUrl('/unauthenticate/download-cambio-statement');
    }
  }

  fetchEncryptedIdFromParam = () => {
    let url = new URL(window.location.href);
    let reff = url.searchParams.get("reff");
    if (reff && url.href.includes("signIn")) {
      this.loginRegistrationService.broadcastEncryptedId(reff);
    }
    if (reff && url.href.includes("signUp")) {
      this.signUpFormParams = {
        navigate: true,
        encryptedId: reff
      };
    }
  }
  ngAfterViewInit() {
    this.checkCurrentScreen();
    this.checkEncryptedId();
    this.checkResetPasswordScreen();
  }

  checkResetPasswordScreen = () => {
    if(!this.passwordConfirmationCode)
    return;

    this.router.navigate(['/login-registration/ResetPassword'], { queryParams: { passwordConfirmationCode: this.passwordConfirmationCode , userName: this.userName}})
  }

  checkEncryptedId = () => {
    if (!this.signUpFormParams || !this.signUpFormParams.navigate)
      return;

    let params = {
      alreadyHaveAnAccount: false,
      encryptedId: this.signUpFormParams.encryptedId
    }
    this.router.navigate(['login-registration/signUp-forms'], { queryParams: params });
  }
  checkCurrentScreen() {
    let url = window.location.href;
    if (url.includes('signUp') || url.includes('signIn') || url.includes('login-registration') || url.includes('admin-placing-order') || (sessionStorage.getItem('adminPlacingOrder') == 'true')) {
      this.showNavBar = false;
      return false;
    }
    this.showNavBar = true;
    return true;
  }
openChatBot(){
  this.isChatboxOpen=!this.isChatboxOpen
  this.show_close_div=!this.show_close_div
}
  setBackground() {
    let element = document.getElementById('overlay');
    element.style.display = "block";
  }

  removeBackground() {
    let element = document.getElementById('overlay');
    element.style.display = "none";
  }

  isErrorVisible = () => {
    return environment.alerts.length > 0;
  }
  toggleNavbar = () => {
    this.toggleNav = !this.toggleNav;
  }
}
