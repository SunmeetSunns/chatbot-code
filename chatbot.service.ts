import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from 'src/services/auth.service';
import { BaseUrls } from './constants/api-enums';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ChatbotService {
  
  constructor(private http: HttpClient, private auth: AuthService) {}

  // Use a getter to dynamically determine the API URL
  private get apiUrl(): string {
    return this.auth.checkIfUserIsLoggedIn() 
      ? environment.baseUrlDev + BaseUrls.baseApiUrl + 'auth/webhook'
      : environment.baseUrlDev + BaseUrls.baseApiUrl + 'webhook';
  }

  sendMessage(message: string): Observable<any> {
    const requestBody = {
      queryInput: {
        text: {
          text: message,
          languageCode: 'en'
        }
      }
    };

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'x-app-version': '1.0.0',
      'ClientVersion': 'WEB:1',
      'Authorization': `Bearer ${this.getToken()}`
    });

    return this.http.post<any>(this.apiUrl, requestBody, { headers }).pipe(
      catchError(this.handleError)
    );
  }

  private getToken(): any {
    return sessionStorage.getItem('token');
  }

  private handleError(error: HttpErrorResponse) {
    console.error('API Error:', error);
    return throwError(() => new Error(error.message || 'Server Error'));
  }
}
