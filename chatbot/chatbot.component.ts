import { Component, ElementRef, OnInit, ViewChild, Output, EventEmitter } from '@angular/core';
import { ChatbotService } from '../../services/chatbot.service';
import { AuthService } from 'src/services/auth.service';
import { Router } from '@angular/router';
import { CommonService } from 'src/services/common.service';
import { ApplicationUrlsAuth } from 'src/services/constants/api-enums';
import { BaseResponseModel } from 'src/services/model/baseResponse.model';

@Component({
  selector: 'app-chatbot',
  templateUrl: './chatbot.component.html',
  styleUrls: ['./chatbot.component.css'],
})
export class ChatbotComponent implements OnInit {
  @ViewChild('chatMessages') chatMessages!: ElementRef;
  baseResponseModel: BaseResponseModel = new BaseResponseModel();

  messages: { text: string, sender: string }[] = [
    { text: `Hey there! 😊 Welcome to NFT`, sender: 'bot' },
    { text: `I'm John, your virtual assistant. How can I assist you today?`, sender: 'bot' },
  ];

  buttons: string[] = [];
  userInput = '';
  showButtons: boolean = false;
  dropdownOpen: boolean = false;
  helpButtonVisible: boolean = true;
  quickReplyUsed: boolean = false;
  isTyping: boolean = false;
  userLoggedIn: any = false;
  showForm: boolean = false;
  intentName: any;
  selectedLoanNo: string;
  loanCalculation: boolean = false;
  statementForm: boolean = false;
  queryForm: boolean = false;
  @Output() chatbotClosed: EventEmitter<boolean> = new EventEmitter<boolean>();
  botparameters: any;
  marginForm: boolean;
  constructor(private chatbotService: ChatbotService, public auth: AuthService, public router: Router
    ,private commonService:CommonService
  ) { }

  ngOnInit(): void {
    this.userLoggedIn = this.auth.checkIfUserIsLoggedIn();
    this.buttons = this.userLoggedIn
      ? ["My Accounts", "My Profile","Statements", "View Transactions", "Products"]
      : ["About Us", "How do I sign up?", "How to reset password?", "How to verify my account?", "Raise Query"];

    if (this.userLoggedIn) this.loadChatHistory();
  }

  saveChatHistory() {
    sessionStorage.setItem('chatbotMessages', JSON.stringify(this.messages));
  }

  loadChatHistory() {
    const storedMessages = sessionStorage.getItem('chatbotMessages');
    this.messages = storedMessages ? JSON.parse(storedMessages) : [
      { text: `Hey there! 😊 Welcome to NFT`, sender: 'bot' },
      { text: `I'm John, your virtual assistant. How can I assist you today?`, sender: 'bot' }
    ];
    this.sendQuickReply('Need Help?');
    this.scrollToBottom();
  }


  sendMessage(text?) {
    if(text){
      this.userInput=text
    }
    if (!this.userInput.trim()) return;
    this.messages.push({ text: this.userInput, sender: 'user' });
    this.saveChatHistory();
    this.scrollToBottom();
    this.startTypingIndicator();

    const userMessage = this.userInput;
    this.userInput = '';
    const startTime = Date.now();

    this.chatbotService.sendMessage(userMessage).subscribe(response => {
      const apiResponseTime = Date.now() - startTime;
      const minWaitTime = 2000;
      const remainingTime = Math.max(0, minWaitTime - apiResponseTime);

      setTimeout(() => {
        this.handleBotResponse(response);
      }, remainingTime);
    });

    this.showButtons = false;
    this.helpButtonVisible = false;
  }

  startTypingIndicator() {
    this.isTyping = true;
  }

  showHelpButtons() {
    this.showButtons = true;
    this.helpButtonVisible = false;
    this.scrollToBottom();
  }

  toggleDropdown() {
    this.dropdownOpen = !this.dropdownOpen;
  }

  formatMessage(text: string): string {
    return text
      .split('\n')
      .map(line => {
        const markdownLinkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s]+)\)/g;
        if (markdownLinkRegex.test(line)) {
          return line.replace(markdownLinkRegex, '<a href="$2" target="_blank">$1</a>');
        }
        return line;
      })
      .join('<br/>');
  }

  scrollToBottom() {
    setTimeout(() => {
      if (this.chatMessages?.nativeElement) {
        this.chatMessages.nativeElement.scrollTo({
          top: this.chatMessages.nativeElement.scrollHeight,
          behavior: 'smooth'
        });
      }
    }, 100);
  }

  botButtons: string[] = [];

  handleBotResponse(response: any) {
    this.isTyping = false;
    const botMessage = this.formatMessage(response?.response) || "I'm not sure how to respond.";
    this.messages.push({ text: botMessage, sender: 'bot' });
    this.saveChatHistory();

    // Extract new buttons and reset quickReplyUsed
    const newButtons = response?.payload?.richContent ? this.extractBotButtons(response.payload.richContent) : [];
    this.botparameters = response?.payload?.richContent ? this.extractAccountParameter(response.payload.richContent) : [];
    if (newButtons.length > 0) {
      this.quickReplyUsed = false; // Reset quick reply flag
    }
    this.intentName = response?.intent
    this.botButtons = newButtons;
    this.showButtons = false;
    this.helpButtonVisible = false;
    this.scrollToBottom();
  }

  extractAccountParameter(richContent: any): string | null {
    return richContent
      .flat()
      .filter((item: any) => item.event?.parameters?.account)
      .map((item: any) => item.event.parameters.account)[0] || null; // Return first found account or null
  }


  extractBotButtons(richContent: any): string[] {
    return richContent
      .flat()
      .filter((item: any) => item.type === "button")
      .map((button: any) => button.text);
  }

  sendQuickReply(text: string) {
    if (this.quickReplyUsed) return;

    // Reset all boolean flags before setting a new one
    this.loanCalculation = false;
    this.statementForm = false;
    this.queryForm = false;
    this.showForm = false;
    this.marginForm = false;

    if (text === 'Click to Continue') {
      this.showForm = true;

      switch (this.intentName) {
        case 'loan_calculation':
          this.loanCalculation = true;
          break;
        case 'statement':
          this.statementForm = true;
          break;
        case 'raise_query':
          this.queryForm = true;
          break;
        case 'place_margin':
          this.marginForm = true;
          break;
      }

      this.scrollToBottom();
    }
    else if (this.intentName === 'view-recent-transactions') {
      this.selectedLoanNo = this.botparameters;
      this.redirectToTransactions(this.selectedLoanNo);
    }
    else if (this.intentName === 'existing_loans') {
      this.selectedLoanNo = text;
      if (String(text).includes('Back')) {
        this.sendMessage(text)
      }
      else {
        this.redirectToLoan(this.selectedLoanNo);
      }

    }
    else if (this.intentName === 'existing_margin') {
      this.selectedLoanNo = text;
      if (String(text).includes('Back')) {
        this.sendMessage(text)
      } else {
        this.redirectToMargin(this.selectedLoanNo);
      }
    }
    else if (['My_Stocks', 'recent_equity_orders', 'live_stock_prices', 'buy-sell-stocks'].includes(this.intentName)) {
      this.redirectToEquitySuboptions(this.intentName);
    }
    else if (['My_Currencies_Cambio', 'recent_cambio_orders', 'Cambio_Board_Rates', 'New_Cambio_Order', 'Live_Trading_Cambio']
      .includes(this.intentName?.trim() || '')) {
        console.log(this.intentName)
      this.redirectToCambioSuboptions(this.intentName);
    }

    else if (text === 'Request Loan') {
      this.redirectToPlaceLoan();
    }
    else if (this.intentName === 'My_Profile') {
      this.redirectToMyProfile();
    }
    else if (this.intentName === 'getAccounts') {
      this.selectedLoanNo = text;
      if (String(text).includes('Back')) {
        this.sendMessage(text)
      } else {
        this.openAccountSummary(this.selectedLoanNo);
      }

    }
    else {
      this.messages.push({ text, sender: 'user' });
      this.scrollToBottom();
      this.startTypingIndicator();

      const startTime = Date.now();

      this.chatbotService.sendMessage(text).subscribe(response => {
        const apiResponseTime = Date.now() - startTime;
        const minWaitTime = 2000;
        const remainingTime = Math.max(0, minWaitTime - apiResponseTime);

        setTimeout(() => {
          this.handleBotResponse(response);
        }, remainingTime);
      });
    }

    // Disable buttons after quick reply is used
    this.showButtons = false;
    this.quickReplyUsed = true;
    this.botButtons = [];
  }
  redirectToMyProfile() {
    const currentUrl = this.router.url;
    let targetUrl = '/profile'
    if (currentUrl === targetUrl) {
      window.location.reload();
    } else {
      this.router.navigateByUrl(targetUrl);
    }
    this.handleFormSubmission(true);
  }
  redirectToCambioSuboptions(currentIntent: string) {
    console.log(currentIntent)
    if (!currentIntent) {
        console.warn("Invalid intent received.");
        return;
    }

    const trimmedIntent = currentIntent.trim();
    const currentUrl = this.router?.url;
    let targetUrl = '';

    switch (trimmedIntent) {
        case 'New_Cambio_Order':
            targetUrl = '/market/cambio-order/cambio-orders/enter-order;type=board';
            break;
        case 'recent_cambio_orders':
            targetUrl = '/market/cambio-order/recent-activity';
            break;
        case 'Live_Trading_Cambio':
            targetUrl = '/market/cambio-order/cambio-orders/enter-order;type=live';
            break;
        case 'Cambio_Board_Rates':
        case 'My_Currencies_Cambio':
            targetUrl = '/market/cambio-order/cambio-dashboard';
            break;
        default:
            console.warn(`Unhandled currentIntent: ${trimmedIntent}`);
            return; // Exit the function if the intent is unknown
    }

    // Ensure targetUrl is valid before proceeding
    if (targetUrl) {
        if (currentUrl === targetUrl) {
            window.location.reload();
        } else {
            this.router?.navigateByUrl(targetUrl);
        }
    }

    this.handleFormSubmission(true);
}

  redirectToEquitySuboptions(currentIntent: any) {
    const currentUrl = this.router.url;
    let targetUrl;

    if (currentIntent === 'My_Stocks') {
      targetUrl = 'market/equity-order/market-dashboard';
    }
    else if (currentIntent === 'recent_equity_orders') {
      targetUrl = 'market/equity-order/recent-activity';
    }
    else if (['live_stock_prices', 'buy-sell-stocks'].includes(currentIntent)) {
      targetUrl = 'market/equity-order/stocks';
    }

    // Ensure the targetUrl is not empty before proceeding
    if (targetUrl) {
      if (currentUrl === targetUrl) {
        window.location.reload();
      } else {
        this.router.navigateByUrl(targetUrl);
      }
    } else {
      console.warn(`Unhandled currentIntent: ${currentIntent}`);
    }

    this.handleFormSubmission(true);
  }
openAccountSummary(accountNo:any){

    let body = {
      "frame_type": "month",
      "frame_length": 1,
      "page_number": 1,
      "no_of_items": 12,
      "account_number": accountNo
    }
    this.commonService.postRequest(body, ApplicationUrlsAuth.accountSummary).subscribe(res => {
      if(res){
        this.baseResponseModel.data = res;
        sessionStorage.setItem('accountSummary', JSON.stringify(this.baseResponseModel));
        this.router.navigateByUrl('/account/account-summary');
      }
    })
    this.handleFormSubmission(true)

  
}
  redirectToTransactions(account) {
    sessionStorage.setItem('commingFromChatBot', 'true');
    sessionStorage.setItem('view_transaction_account', account);
    const currentUrl = this.router.url;
    const targetUrl = "/account/recent-account-activity";

    if (currentUrl === targetUrl) {
      window.location.reload();
    } else {
      this.router.navigateByUrl(targetUrl);
    }
    // this.router.navigateByUrl("/account/recent-account-activity");
    this.handleFormSubmission(true)

  }
  redirectToPlaceLoan() {
    const currentUrl = this.router.url;
    const targetUrl = "/loans/loan-contracts/enter-details";

    if (currentUrl === targetUrl) {
      window.location.reload();
    } else {
      this.router.navigateByUrl(targetUrl);
    }
    // this.router.navigate(['']);
    this.handleFormSubmission(true);
  }
  redirectToLoan(text: any) {
    sessionStorage.setItem('loanNo', text);
    sessionStorage.setItem('commingFromChatBot', 'true');
    const currentUrl = this.router.url;
    const targetUrl = "/loans/amortization";

    if (currentUrl === targetUrl) {
      window.location.reload();
    } else {
      this.router.navigateByUrl(targetUrl);
    }
    this.handleFormSubmission(true)
  }
  redirectToMargin(text: any) {

    sessionStorage.setItem('orderId', text)
    const currentUrl = this.router.url;
    const targetUrl = 'account/margin-request-orders/request-summary';

    if (currentUrl === targetUrl) {
      window.location.reload();
    } else {
      this.router.navigateByUrl(targetUrl);
    }


    this.router.navigate(['account/margin-request-orders/request-summary'])
    this.handleFormSubmission(true)

  }
  selectDropdownOption(text: string) {
    this.messages.push({ text, sender: 'user' });
    this.scrollToBottom();
    this.startTypingIndicator();
    const startTime = Date.now();

    this.chatbotService.sendMessage(text).subscribe(response => {
      const apiResponseTime = Date.now() - startTime;
      const minWaitTime = 2000;
      const remainingTime = Math.max(0, minWaitTime - apiResponseTime);

      setTimeout(() => {
        this.handleBotResponse(response);
      }, remainingTime);
    });

    this.dropdownOpen = false;
    this.botButtons = [];
  }

  handleFormSubmission(shouldClose: boolean) {
    if (shouldClose) {
      this.chatbotClosed.emit(true); // Notify App Component
    }
  }
  handleQueryResponse(text: any) {
    if (text) {
      this.showForm = false;
      this.messages.push({ text, sender: 'bot' });
      this.scrollToBottom();
    }
  }
}
