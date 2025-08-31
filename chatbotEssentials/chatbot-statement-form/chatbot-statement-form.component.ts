import { Component, OnInit ,Output,EventEmitter} from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { CommonService } from 'src/services/common.service';
import { ApplicationUrlsAuth } from 'src/services/constants/api-enums';

@Component({
  selector: 'app-chatbot-statement-form',
  templateUrl: './chatbot-statement-form.component.html',
  styleUrls: ['./chatbot-statement-form.component.css']
})
export class ChatbotStatementFormComponent implements OnInit {
  @Output() formSubmitted: EventEmitter<boolean> = new EventEmitter<boolean>();
  statementForm: FormGroup;
  months: string[] = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  currentYear: number = new Date().getFullYear();
  currentMonth: string = this.months[new Date().getMonth()];
  accountList: any;

  constructor(private fb: FormBuilder, public commonService: CommonService,) {
  }
  ngOnInit(): void {
    if (sessionStorage.getItem('accountList')) {
      this.accountList = JSON.parse(sessionStorage.getItem('accountList'));
    }
    this.statementForm = this.fb.group({
      account: [this.accountList[0]?.account_number, [Validators.required]],
      year: [this.currentYear, [Validators.required, Validators.min(2023), Validators.max(new Date().getFullYear())]],
      month: [this.currentMonth, Validators.required]
    });
  }
  submitForm(value, item = 'Statement') {
    if (this.statementForm.valid) {
      const formData = this.statementForm.value;

      let url = ApplicationUrlsAuth.chatbot_statement;

        this.commonService.postRequestForDocDownload(formData, url).subscribe(res => {
          if (navigator.msSaveBlob) {
            var newBlob = new Blob([res], { type: "application/pdf" })
            navigator.msSaveBlob(newBlob, item + '.pdf');
          }
          else {
            let link = document.createElement('a');
            if (link.download !== undefined) {
              let url = URL.createObjectURL(res);
              if (value == "download") {
                link.setAttribute('href', url);
                link.setAttribute('download', item);
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }
              if (value == "view")
                window.open(url);
            }
          }
        })
        this.formSubmitted.emit(true);
    }
  }
}
