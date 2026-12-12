import { ChangeDetectorRef, Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AlertController, LoadingController, ModalController, NavController, NavParams } from '@ionic/angular/lazy';
import { PaymentModalComponent } from 'src/app/modals/payment-modal/payment-modal.component';
import { PageBase } from 'src/app/page-base';
import { CommonService } from 'src/app/services/core/common.service';
import { EnvService } from 'src/app/services/core/env.service';
import { lib } from 'src/app/services/static/global-functions';
import { BANK_IncomingPaymentDetailProvider, BANK_IncomingPaymentProvider } from 'src/app/services/static/services.service';
import { environment } from 'src/environments/environment';
import { POSService } from '../.services/pos.service';

@Component({
	selector: 'app-pos-payment-modal',
	templateUrl: './pos-payment-modal.page.html',
	styleUrls: ['./pos-payment-modal.page.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	standalone: false,
})
export class POSPaymentModalPage extends PageBase {
	DebtAmount = 0;
	PaidAmounted = 0;
	statusList;
	typeList;
	payments;
	@Input() onUpdateItem: Function;
	constructor(
		public pageProvider: BANK_IncomingPaymentDetailProvider,
		public IncomingPaymentProvider: BANK_IncomingPaymentProvider,
		public commonService: CommonService,
		public posService: POSService,
		public env: EnvService,
		public navCtrl: NavController,
		public route: ActivatedRoute,

		public modalController: ModalController,
		public alertCtrl: AlertController,
		public navParams: NavParams,
		public formBuilder: FormBuilder,
		public cdr: ChangeDetectorRef,
		public loadingController: LoadingController
	) {
		super();
	}
	ngOnInit() {
		this.pageConfig.subscribePOSOrderPaymentUpdate = this.env.getEvents().subscribe((data) => {
			switch (data.code) {
				case 'app:POSOrderPaymentUpdate':
					this.pushPayment(data);
					break;
			}
		});
		super.ngOnInit();
	}
	ngOnDestroy() {
		this.pageConfig?.subscribePOSOrderPaymentUpdate?.unsubscribe();
		super.ngOnDestroy();
	}

	loadData(event) {
		Object.assign(this.query, {
			SortBy: '[Id_desc]',
			IDSaleOrder: this.item.Id,
			IsDeleted: false,
		});
		super.loadData(event);
		this.env.getStatus('PaymentStatus').then((data) => {
			this.statusList = data;
		});
		this.env.getType('PaymentType').then((data) => {
			this.typeList = data;
		});
	}
	loadedData(event) {
		super.loadedData(event);
		this.items.forEach((p, index) => {
			if (p.IncomingPayment.Status == 'Processing') {
				this.getStatus(index, p.IncomingPayment.Id);
			}
		});
		this.calcPayment();
	}
	private convertUrl(str) {
		return str.replace('=', '').replace('=', '').replace('+', '-').replace('_', '/');
	}
	private calcPayment() {
		let PaidAmounted = this.items
			?.filter((x) => x.IncomingPayment.Status == 'Success' && x.IncomingPayment.IsRefundTransaction == false)
			.map((x) => x.IncomingPayment.Amount)
			.reduce((a, b) => +a + +b, 0);
		let RefundAmount = this.items
			?.filter((x) => x.IncomingPayment.Status == 'Success' && x.IncomingPayment.IsRefundTransaction == true)
			.map((x) => x.IncomingPayment.Amount)
			.reduce((a, b) => +a + +b, 0);
		this.payments = this.items?.filter((x) => x.IncomingPayment.IsRefundTransaction == false);
		this.payments.forEach((e) => {
			let TotalRefund = this.items
				?.filter((x) => x.IncomingPayment.Status == 'Success' && x.IncomingPayment.IDOriginalTransaction == e.IncomingPayment.Id)
				.map((x) => x.IncomingPayment.Amount)
				.reduce((a, b) => +a + +b, 0);
			let PendingRefund = this.items
				?.filter((x) => x.IncomingPayment.Status == 'Processing' && x.IncomingPayment.IDOriginalTransaction == e.IncomingPayment.Id)
				.map((x) => x.IncomingPayment.Amount)
				.reduce((a, b) => +a + +b, 0);
			e.IncomingPayment.PaymentCode = lib.dateFormat(e.IncomingPayment.CreatedDate, 'yyMMdd') + '_' + e.IncomingPayment.Id;
			e.IncomingPayment.CreatedDateText = lib.dateFormat(e.IncomingPayment.CreatedDate, 'dd/mm/yyyy');
			e.IncomingPayment.CreatedTimeText = lib.dateFormat(e.IncomingPayment.CreatedDate, 'hh:MM');
			e.IncomingPayment.TypeText = lib.getAttrib(e.IncomingPayment.Type, this.typeList, 'Name', '--', 'Code');
			e.IncomingPayment.StatusText = lib.getAttrib(e.IncomingPayment.Status, this.statusList, 'Name', '--', 'Code');
			e.IncomingPayment.StatusColor = lib.getAttrib(e.IncomingPayment.Status, this.statusList, 'Color', 'dark', 'Code');
			e.IncomingPayment.TotalRefund = TotalRefund || 0;
			e.IncomingPayment.PendingRefund = PendingRefund || 0;
			e.IncomingPayment.RefundBlockingAmount = e.IncomingPayment.TotalRefund + e.IncomingPayment.PendingRefund;
			e.IncomingPayment.Refund = this.items?.filter((x) => x.IncomingPayment.IDOriginalTransaction == e.IncomingPayment.Id);
			e.IncomingPayment.Refund.forEach((r) => {
				r.IncomingPayment.TypeText = lib.getAttrib(r.IncomingPayment.Type, this.typeList, 'Name', '--', 'Code');
				r.IncomingPayment.StatusText = lib.getAttrib(r.IncomingPayment.Status, this.statusList, 'Name', '--', 'Code');
			});
		});
		this.PaidAmounted = PaidAmounted - RefundAmount;
		this.DebtAmount = this.item.CalcTotalOriginal - this.PaidAmounted;
	}
	getStatus(i, id) {
		this.IncomingPaymentProvider.getAnItem(id)
			.then((data) => {
				this.items[i].IncomingPayment.Status = data['Status'];
				if (data['IsRefundTransaction'] == true) {
					switch (data['Status']) {
						case 'Success':
							this.env.showMessage('Refund successful', 'success');
							break;
						case 'Fail':
							this.env.showMessage('Refund failed', 'danger');
							break;
						default:
							this.env.showMessage('Refund pending', 'warning');
							break;
					}
				} else {
					switch (data['Status']) {
						case 'Success':
							this.env.showMessage('Payment successful', 'success');
							break;
						case 'Fail':
							this.env.showMessage('Transaction failed', 'danger');
							break;
						default:
							this.env.showMessage('Waiting for customers to pay', 'warning');
							break;
					}
				}
				this.calcPayment();
			})
			.catch((err) => {
				console.log(err);
			});
	}
	async goToRefund(i) {
		if (!this.pageConfig.canRefund) {
			this.env.showMessage('You have not been authorized to refund', 'danger');
			return false;
		}
		if (parseInt(i.IncomingPayment.RefundBlockingAmount || 0) >= parseInt(i.IncomingPayment.Amount)) {
			this.env.showMessage('Refunds cannot be continued on this transaction', 'danger');
			return false;
		}
		let RefundAmount = i.IncomingPayment.Amount - (i.IncomingPayment.RefundBlockingAmount || 0);
		let idTransaction = i.IncomingPayment.Id;
		if (this.isGrabPayment(i.IncomingPayment)) {
			await this.refundGrabPayment(i, RefundAmount);
			return;
		}
		// let payment = {
		// 	IDBranch: this.item.IDBranch,
		// 	IDStaff: this.env.user.StaffID,
		// 	IDCustomer: this.item.IDContact,
		// 	IDSaleOrder: this.item.Id,
		// 	DebtAmount: RefundAmount,
		// 	IsActiveInputAmount: true,
		// 	IsActiveTypeCash: true,
		// 	IsRefundTransaction: true,
		// 	IDOriginalTransaction: i.IDIncomingPayment,
		// 	IsActiveTypeZalopayApp: false,
		// 	IsActiveTypeATM: false,
		// 	IsActiveTypeCC: false,
		// 	Timestamp: Date.now(),
		// };
		this.onUpdateItem({ RefundAmount: RefundAmount, IDTransaction: idTransaction });

		// if (
		// 	i.IncomingPayment.Type != 'Cash' &&
		// 	i.IncomingPayment.Type != 'Card' &&
		// 	i.IncomingPayment.Type != 'Transfer' &&
		// 	i.IncomingPayment.Type != 'Debt' &&
		// 	i.IncomingPayment.Type != 'BOD'
		// ) {
		// 	payment.IsActiveTypeCash = false;
		// }
		// if (i.IncomingPayment.Type == 'ATM') {
		// 	payment.IsActiveTypeATM = true;
		// }
		// if (i.IncomingPayment.Type == 'CC') {
		// 	payment.IsActiveTypeCC = true;
		// }
		// if (i.IncomingPayment.Type == 'ZalopayApp') {
		// 	payment.IsActiveTypeZalopayApp = true;
		// }
		// let str = window.btoa(JSON.stringify(payment));
		// let code = this.convertUrl(str);
		// let url = environment.appDomain + 'Payment?Code=' + code;
		// window.open(url, '_blank');
	}
	private isGrabPayment(payment) {
		return payment?.Type == 'GrabPay' && payment?.SubType == 'Grab';
	}
	private async refundGrabPayment(item, refundAmount) {
		if (this.submitAttempt) return;

		const incomingPayment = item?.IncomingPayment;
		const orderID = incomingPayment?.ReferenceNumber;
		if (!orderID) {
			this.env.showMessage('Grab orderID not found', 'danger');
			return;
		}
		this.submitAttempt = true;
		const loading = await this.loadingController.create({
			message: 'Refunding Grab payment...',
		});
		await loading.present();
		try {
			const payload = {
				IDSaleOrder: this.item.Id,
				IDIncomingPayment: incomingPayment.Id,
				IDOriginalTransaction: incomingPayment.Id,
				Amount: refundAmount,
				RefundAmount: refundAmount,
				Type: 'GrabPay',
				SubType: 'Grab',
				IsRefundTransaction: true,
				orderID,
				isFullRefund: true,
				refundAmountInMin: Math.round(refundAmount),
				saleOrder: this.item,
			};
			const response: any = await this.IncomingPaymentProvider.save(payload);
			if (response?.success === false) {
				this.env.showMessage(response?.message || 'Grab refund failed', 'danger');
				return;
			}
			this.env.showMessage(response?.message || 'Refund request sent. Waiting for Grab confirmation', 'warning');
			this.refresh();
		} catch (err) {
			this.env.showMessage(err?.error?.message || err?.error?.Message || 'Grab refund failed', 'danger');
		} finally {
			this.submitAttempt = false;
			await loading.dismiss();
		}
	}
	toDetail(code) {
		let url = environment.appDomain + 'Payment?Code=' + code;
		window.open(url, '_blank');
	}
	pushPayment(data) {
		const value = typeof data?.value === 'string' ? JSON.parse(data.value) : data?.value;
		const incomingPaymentId = value?.Id;
		if (!incomingPaymentId) {
			this.refresh();
			return;
		}
		let query: any = {
			IDIncomingPayment: incomingPaymentId,
			IDSaleOrder: this.item.Id,
		};
		this.pageProvider.read(query).then((result: any) => {
			if (result['count'] > 0 && result['data'][0].IDSaleOrder == this.item.Id) {
				let index = this.items.findIndex((i) => i.IncomingPayment.Id == incomingPaymentId);
				console.log(index);
				if (index == -1) {
					result['data'].forEach((e) => {
						this.items.unshift(e);
					});
				} else {
					this.items[index].IncomingPayment.Status = result['data'][0].IncomingPayment.Status;
				}
				this.calcPayment();
			}
		});
	}
}
