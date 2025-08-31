import { Component, OnInit ,Output,EventEmitter} from '@angular/core';
import { FormGroup, FormBuilder, Validators,FormControl } from '@angular/forms';
import { CommonService } from 'src/services/common.service';
import { ApplicationUrlsAuth } from 'src/services/constants/api-enums';
import { ValidationUtil } from 'src/services/utils/validation-utils';


@Component({
  selector: 'app-query-form',
  templateUrl: './query-form.component.html',
  styleUrls: ['./query-form.component.css']
})
export class QueryFormComponent implements OnInit {
  queryForm: FormGroup;
  @Output() formSubmitted: EventEmitter<boolean> = new EventEmitter<boolean>();
  @Output() querySubmitted:EventEmitter<any>=new EventEmitter<any>();
  profileInformation: any;
  validationUtil: ValidationUtil = new ValidationUtil();
  requestSubmitted: boolean;
  supportNumber: any;
  constructor(private fb: FormBuilder,public commonService:CommonService) {}

  ngOnInit(): void {
    this.getAccountList();
    this.buildForm();
   
  }
  buildForm() {
   this.queryForm = new FormGroup({
        "account": new FormControl('PS', [Validators.required, this.validationUtil.optionFieldValidator]),
        "typeOfProduct": new FormControl('PS', [Validators.required, this.validationUtil.optionFieldValidator]),
        "typeOfComplaint": new FormControl('', [Validators.required]),
        "subject": new FormControl('', [Validators.required]),
        "message": new FormControl('', [Validators.required])
      });
  }
 getAccountList = () => {
    this.commonService.getRequest(ApplicationUrlsAuth.basicProfile)
      .subscribe((res) => {
        this.profileInformation = res;
      })
  }
  // submitForm(): void {
  //   if (this.queryForm.valid) {
  //     console.log('Query Form Data Submitted:', this.queryForm.value);
  //     this.formSubmitted.emit(true);
  //     // Perform further actions like sending the data to the backend
  //   }
  // }
  submitForm = () => {
    this.queryForm.markAllAsTouched();
    this.queryForm.markAsDirty();

    if (this.queryForm.invalid || !this.profileInformation || !this.profileInformation.user_profile.contact_info.primary_email
      || !this.profileInformation.my_accounts.trn || !this.profileInformation.user_profile.client_info) {
      // this.submitted = true;
      return;
    }
   
    this.commonService.postRequestForDocUploadWithoutExtractData(this.getAppendedFormData(), ApplicationUrlsAuth.helpSupport)
      .subscribe((res) => {
        if (res && res.success) {
          this.requestSubmitted = true;
          this.supportNumber = res.data.customer_support.case_number;
          this.querySubmitted.emit(`Your query has been submitted successfully! Your Query ID is ${this.supportNumber}` );
        }
        this.queryForm.reset();
      });
      // this.formSubmitted.emit(true);
  }
  getAppendedFormData = () => {
    let data = new FormData();
    data.append("request[type]", "Cases");
    data.append("request[trn]", this.profileInformation.my_accounts.trn);
    data.append("request[case_origin_c]", "Mil Portal");
    data.append("request[email]", this.profileInformation.user_profile.contact_info.primary_email);
    data.append("request[name]", this.profileInformation.user_profile.client_info.first_name + this.profileInformation.user_profile.client_info.last_name);
    data.append("request[description]", this.queryForm.get('message').value);
    data.append("request[subject]", this.queryForm.get('subject').value);
    data.append("request[product_type_c]", this.queryForm.get('typeOfProduct').value);
    data.append("request[complaint_type_c]", this.queryForm.get('typeOfComplaint').value);
    data.append("request[account_no]", this.queryForm.get('account').value);
    // data.append("request[file_name]", (this.browsedDocument) ? this.browsedDocument : new File([],""));
    data.append("request[date_entered]", new Date().toISOString().split('T')[0] + " " + new Date().toISOString().split('T')[1].substring(0, new Date().toISOString().split('T')[1].length - 1));
    return data;
  }
  resetForm(): void {
    this.queryForm.reset();
  }
}
