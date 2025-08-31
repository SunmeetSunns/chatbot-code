import { Component,OnInit,Output,EventEmitter } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-chatbot-loan-form',
  templateUrl: './chatbot-loan-form.component.html',
  styleUrls: ['./chatbot-loan-form.component.css']
})
export class ChatbotLoanFormComponent implements OnInit {

   @Output() formSubmitted: EventEmitter<boolean> = new EventEmitter<boolean>();
  loanForm: FormGroup;
  currencies: string[] = ['JMD', 'USD', 'EUR', 'INR']; // Dropdown options

  constructor(private fb: FormBuilder,private router:Router) {
    this.loanForm = this.fb.group({
      loanAmount: ['10000', [Validators.required, Validators.min(1)]],
      interestRate: ['8', [Validators.required, Validators.min(0)]],
      tenureInYear: ['5', [Validators.required, Validators.min(1)]],
      loanCurrency: ['JMD', Validators.required]
    });
  }
ngOnInit(): void {
    
}
submitForm() {
  if (this.loanForm.valid) {
      const formData = this.loanForm.value;
      sessionStorage.setItem('commingFromChatBot', 'true');
      sessionStorage.setItem('calculationDetails', JSON.stringify(formData));
      sessionStorage.removeItem('loanNo');
      const currentUrl = this.router.url;
      const targetUrl = "/loans/amortization";
      if (currentUrl === targetUrl) {
        window.location.reload();
      } else {
        this.router.navigateByUrl(targetUrl);
      }
      this.formSubmitted.emit(true);
  }
}
}
