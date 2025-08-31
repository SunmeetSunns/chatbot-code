import { Component,OnInit,Output,EventEmitter } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router} from '@angular/router';

@Component({
  selector: 'app-place-margin-form',
  templateUrl: './place-margin-form.component.html',
  styleUrls: ['./place-margin-form.component.css']
})
export class PlaceMarginFormComponent implements OnInit {
 @Output() formSubmitted: EventEmitter<boolean> = new EventEmitter<boolean>();
  marginForm: FormGroup;
  currencies: string[] = ['JMD', 'USD'];
  accountList: any;

  constructor(private fb: FormBuilder,private router :Router) {
  }
  ngOnInit(): void {
    if (sessionStorage.getItem('accountList')) {
      this.accountList = JSON.parse(sessionStorage.getItem('accountList'));
    }
    this.marginForm = this.fb.group({
      account: [this.accountList[0]?.account_number, [Validators.required]],
      currency: ['JMD', [Validators.required]],
    });
  }
  submitMarginForm() {
    if (this.marginForm.valid) {
        const formData = this.marginForm.value;
        
        sessionStorage.setItem('commingFromChatBot', 'true');
        sessionStorage.setItem('account_number', this.marginForm.get('account').value);
        sessionStorage.setItem('currency', this.marginForm.get('currency').value);

        this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
            this.router.navigateByUrl('/account/margin-request-orders/enter-details');
        });

        this.formSubmitted.emit(true);
    }
}
}
