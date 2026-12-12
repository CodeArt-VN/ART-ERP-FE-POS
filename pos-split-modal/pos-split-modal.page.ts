import { SALE_OrderService } from 'src/app/pages/SALE/.services/sale-order.service';
import { BANK_IncomingPaymentService } from 'src/app/pages/ACCOUNTANT/.services/bank-incoming-payment.service';
import { Component, ChangeDetectorRef, Input, ChangeDetectionStrategy } from '@angular/core';
import { NavController, ModalController, NavParams, LoadingController, AlertController } from '@ionic/angular/lazy';
import { PageBase } from 'src/app/page-base';
import { ActivatedRoute } from '@angular/router';
import { EnvService } from 'src/app/services/core/env.service';
import {
	CRM_ContactProvider,
	POS_TableGroupProvider,
	POS_TableProvider,
	SALE_OrderDetailProvider,
	SALE_OrderProvider,
	WMS_ItemProvider,
} from 'src/app/services/static/services.service';
import { FormBuilder, Validators, FormControl, FormArray } from '@angular/forms';
import { NgSelectConfig } from '@ng-select/ng-select';
import { concat, of, Subject } from 'rxjs';
import { catchError, distinctUntilChanged, switchMap, tap } from 'rxjs/operators';
import { lib } from 'src/app/services/static/global-functions';
import { POSService } from '../.services/pos.service';
import { BANK_IncomingPaymentDetailService } from 'src/app/pages/ACCOUNTANT/.services/bank-incoming-payment-detail.service';

@Component({
	selector: 'app-pos-split-modal',
	templateUrl: './pos-split-modal.page.html',
	styleUrls: ['./pos-split-modal.page.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	standalone: false,
})
export class POSSplitModalPage extends PageBase {
	@Input() selectedOrder;
	@Input() orders;
	@Input() POSAllowDecimalQuantity = false;
	initContactsIds = [];
	initOrderedTables = [];
	initOrderedContacts = [];
	tables = [];
	currentTable;
	quantityEditSequence = 0;
	paymentReceived = 0;
	paymentTargetSplitIndex = -1;
	paymentValidationMessage = '';

	constructor(
		public pageProvider: SALE_OrderService,
		public posService: POSService,
		public incomingPaymentDetailService: BANK_IncomingPaymentDetailService,
		public orderDetailProvider: SALE_OrderDetailProvider,
		public contactProvider: CRM_ContactProvider,
		public itemProvider: WMS_ItemProvider,

		public tableGroupProvider: POS_TableGroupProvider,
		public tableProvider: POS_TableProvider,

		public env: EnvService,
		public navCtrl: NavController,
		public route: ActivatedRoute,

		public modalController: ModalController,
		public alertCtrl: AlertController,
		public navParams: NavParams,
		public formBuilder: FormBuilder,
		public cdr: ChangeDetectorRef,
		public loadingController: LoadingController,
		private config: NgSelectConfig
	) {
		super();
		this.pageConfig.isDetailPage = false;
		this.pageConfig.pageName = 'SplitSaleOrder';
		this.config.notFoundText = 'Không tìm thấy dữ liệu phù hợp...';
		this.config.clearAllText = 'Xóa hết';
	}

	loadData(event) {
		this.tableProvider.read({ IsDeleted: false }).then((result: any) => {
			this.tables = result.data;
			let currentTableIndex = this.tables.findIndex((d) => d.Id == this.selectedOrder.Tables[0]);
			//this.tables.splice(currentTableIndex, 1);
		});

		if (!this.selectedOrder) {
			this.selectedOrder = this.orders[0];
			this.orders.forEach((o) => {
				if (o.Status.Status == 'New' || o.Status.Status == 'Picking' || o.Status.Status == 'Delivered') {
					if (this.initOrderedContacts.findIndex((f) => f.Id == o.IDContact) == -1) {
						this.initOrderedContacts.push({
							Id: o.IDContact,
							IDAdress: o.IDAddress,
							Name: o.CustomerName,
							WorkPhone: o.WorkPhone,
							AddressLine1: o.AddressLine1,
						});
					}

					this.initOrderedTables.push({
						Id: o.Tables[0],
						Name: o.TableName,
					});

					let currentTableIndex = this.tables.findIndex((d) => d.Id == o.Tables[0]);
					if (currentTableIndex != -1) {
						this.tables.splice(currentTableIndex, 1);
					}
				}
			});
		}

		this.tableProvider.getAnItem(this.selectedOrder.Tables[0]).then((value) => {
			this.currentTable = value;

			this.item = { Id: this.selectedOrder.Id, SplitedOrders: [] };
			this.item.SplitedOrders.push({
				isFirst: true,
				IDContact: this.selectedOrder.IDContact,
				IDAddress: this.selectedOrder.IDAddress,
				ContactName: this.selectedOrder._Customer.Name,
				IDTable: this.selectedOrder.Tables[0],
				IDType: 293,
				TableName: this.selectedOrder._Tables[0].Name,
				Type: this.selectedOrder.Type,
				SubType: this.selectedOrder.SubType,
				Status: this.selectedOrder.Status,
			});
			// this.item.SplitedOrders.push({
			// 	isFirst: false,
			// 	IDContact: null,
			// 	IDAddress: null,
			// 	ContactName: null,
			// 	IDTable: null,
			// 	IDType: 293,
			// 	TableName: null,
			// 	Type: this.selectedOrder.Type,
			// 	SubType: this.selectedOrder.SubType,
			// 	Status: this.selectedOrder.Status,
			// });
			// isFirst: false,
			// 		IDContact: null,
			// 		IDAddress: null,
			// 		ContactName: null,
			// 		IDTable: null,
			// 		IDType: 293,
			// 		TableName: null,
			// 		Type: this.selectedOrder.Type,
			// 		SubType: this.selectedOrder.SubType,
			// 		Status: this.selectedOrder.Status,
			// 		OrderLines: JSON.parse(JSON.stringify(this.items)),
			this.initOrderedContacts.push({
				Id: this.selectedOrder.IDContact,
				IDAddress: this.selectedOrder.IDAddress,
				Name: this.selectedOrder._Customer.Name,
				WorkPhone: this.selectedOrder._Customer.WorkPhone,
				AddressLine1: this.selectedOrder._Customer.Address.AddressLine1,
			});

			this.contactListSelected.push({
				Id: this.selectedOrder.IDContact,
				IDAddress: this.selectedOrder.IDAddress,
				Name: this.selectedOrder._Customer.Name,
				WorkPhone: this.selectedOrder._Customer.WorkPhone,
				AddressLine1: this.selectedOrder._Customer.Address.AddressLine1,
			});

			if (this.initOrderedTables.findIndex((f) => f.Id == this.currentTable.Id) == -1) {
				this.initOrderedTables.push({
					Id: this.selectedOrder.Tables[0],
					Name: this.selectedOrder._Tables[0].Name,
				});
			}

			this.orderDetailProvider.read({ IDOrder: this.selectedOrder.Id }).then((result: any) => {
				this.items = result.data.filter((d) => !d.IDParent);
				this.items.forEach((i) => {
					i.SubItems = [];
					result.data
						.filter((d) => d.IDParent == i.Id)
						.forEach((j) => {
							j.OriginalQuantity = j.Quantity / i.Quantity;
							i.SubItems.push(j);
						});
				});
				this.item.SplitedOrders[0].OrderLines = JSON.parse(JSON.stringify(this.items));
				this.addSplitedOrder();

				this.calcOrders();
				this.getPaymentReceived(this.selectedOrder.Id)
					.then((amount) => {
						this.paymentReceived = amount;
						this.checkValid();
					})
					.catch(() => {
						this.paymentReceived = 0;
						this.isCanSplit = false;
						this.paymentValidationMessage = 'Cannot verify payment before splitting this bill.';
					});

				this.loadedData(event);

				let ids = this.items.map((i) => i.IDItem);

				if (ids.length) {
					this.itemProvider
						.search({
							IgnoredBranch: true,
							Id: JSON.stringify(ids),
							IDSO: this.selectedOrder.Id,
						})
						.toPromise()
						.then((result: any) => {
							result.forEach((i) => {
								if (this.itemListSelected.findIndex((d) => d.Id == i.Id) == -1) {
									this.itemListSelected.push(i);
								}
								let lines = this.items.filter((d) => d.IDItem == i.Id);
								lines.forEach((line) => {
									line._itemData = i;
								});
							});
						})
						.finally(() => {
							this.itemSearch();
						});
				} else {
					this.itemSearch();
				}
			});
		});
	}

	loadedData(event) {
		this.contactSearch();
		this.tableSearch();
		super.loadedData(event);
		console.log(this.selectedOrder);
	}
	generateUniqueNames(orders) {
		var counts = {};
		var result = [];
		for (var i = 0; i < orders.length; i++) {
			var order = orders[i];
			if (order.TableName in counts) {
				counts[order.TableName]++;
				result.push(order.TableName + '-' + counts[order.TableName]);
			} else {
				if (!order.TableName) order.TableName = 'Unknown-' + i;
				counts[order.TableName] = 1;
				result.push(order.TableName);
			}
		}
		for (var j = 0; j < result.length; j++) {
			if (result[j] in counts && counts[result[j]] > 1) {
				var count = counts[result[j]];
				var baseName = result[j].replace(/-\d+$/, '');
				for (var k = 1; k <= count; k++) {
					var newName = baseName + '-' + k;
					if (result.indexOf(newName) === -1) {
						result[j] = newName;
						counts[newName] = counts[result[j]];
						delete counts[result[j]];
						break;
					}
				}
			}
		}
		return result;
	}

	contactList$;
	contactListLoading = false;
	contactListInput$ = new Subject<string>();
	contactListSelected = [];
	contactSelected = null;
	contactSearch() {
		this.contactListLoading = false;
		this.contactList$ = concat(
			of(this.contactListSelected),
			this.contactListInput$.pipe(
				distinctUntilChanged(),
				tap(() => (this.contactListLoading = true)),
				switchMap((term) =>
					this.contactProvider
						.search({
							Take: 20,
							Skip: 0,
							SkipMCP: true,
							Keyword: term ? term : this.item.IDContact,
						})
						.pipe(
							catchError(() => of([])), // empty list on error
							tap(() => (this.contactListLoading = false))
						)
				)
			)
		);
	}

	tableList$;
	tableListLoading = false;
	tableListInput$ = new Subject<string>();
	tableListSelected = [];
	tableSelected = null;
	tableSearch() {
		this.tableListLoading = false;
		this.tableList$ = concat(
			//of(this.tableListSelected),
			this.tableListInput$.pipe(
				distinctUntilChanged(),
				tap(() => (this.tableListLoading = true)),
				switchMap((term) =>
					this.tableProvider
						.search({
							Take: 20,
							Skip: 0,
							Name: term ? term : this.currentTable.Id,
						})
						.pipe(
							catchError(() => of([])), // empty list on error
							tap(() => (this.tableListLoading = false))
						)
				)
			)
		);
	}

	itemList$;
	itemListLoading = false;
	itemListInput$ = new Subject<string>();
	itemListSelected = [];

	itemSearch() {
		this.itemListLoading = false;
		this.itemList$ = concat(
			of(this.itemListSelected),
			this.itemListInput$.pipe(
				distinctUntilChanged(),
				tap(() => (this.itemListLoading = true)),
				switchMap((term) =>
					this.itemProvider.search({ Take: 20, Skip: 0, Keyword: term }).pipe(
						catchError(() => of([])), // empty list on error
						tap(() => (this.itemListLoading = false))
					)
				)
			)
		);
	}

	splitOrder() {
		return new Promise((resolve, reject) => {
			if (!this.item.Ids.length || !this.item.IDContact) {
				this.env.showMessage('Please check the invoice to combine and select customer', 'warning');
			} else if (this.submitAttempt == false) {
				this.submitAttempt = true;
				if (!this.item.IDBranch) {
					this.item.IDBranch = this.env.selectedBranch;
				}

				this.posService
					.mergeOrders(this.item)
					.then((savedItem: any) => {
						this.env.showMessage('Saving completed!', 'warning');
						resolve(savedItem.Id);
						this.submitAttempt = false;
						this.closeModalView();
					})
					.catch((err) => {
						this.env.showMessage('Cannot save, please try again!', 'danger');
						this.cdr.detectChanges();
						this.submitAttempt = false;
						reject(err);
					});
			}
		});
	}

	changedIDContact(i, o) {
		if (i) {
			this.contactSelected = i;
			if (this.contactListSelected.findIndex((d) => d.Id == i.Id) == -1) {
				this.contactListSelected.push(i);
				this.contactSearch();
			}
			o.ContactName = i.Name;
			o.IDAddress = i.IDAddress;
		}
		this.checkValid();
	}

	changedIDTable(i, o) {
		if (i) {
			this.tableSelected = i;
			if (this.tableListSelected.findIndex((d) => d.Id == i.Id) == -1) {
				this.tableListSelected.push(i);
				this.tableSearch();
			}
			o.TableName = i.Name;
		}
		this.checkValid();
	}
	checkTableStatus(o) {}

	segmentView = 's1';
	segmentChanged(ev: any) {
		this.segmentView = ev.detail.value;
	}

	addSplitedOrder() {
		let newSplitOrder = {
			isFirst: false,
			IDContact: null,
			IDAddress: null,
			ContactName: null,
			IDTable: null,
			IDType: 293,
			TableName: null,
			Type: this.selectedOrder.Type,
			SubType: this.selectedOrder.SubType,
			Status: this.selectedOrder.Status,
			OrderLines: JSON.parse(JSON.stringify(this.items)),
		};
		newSplitOrder.OrderLines.forEach((i) => {
			i.Quantity = 0;
			i.ShippedQuantity = 0;
			i.OriginalDiscount1 = 0;
			i.OriginalDiscount2 = 0;
			i.OriginalDiscountFromSalesman = 0;
			i.Code = lib.generateUID(this.env.user.StaffID);
			i.SubItems.forEach((sub) => {
				sub.Code = lib.generateUID(this.env.user.StaffID);
			});
			this.calcOrderLine(i);
		});
		this.item.SplitedOrders.push(newSplitOrder);
		this.calcOrders();
		this.checkValid();
	}

	removeSplitedOrder(o) {
		const index = this.item.SplitedOrders.indexOf(o);
		if (index > -1) {
			this.item.SplitedOrders.splice(index, 1);
		}
		this.calcOrders();
		this.checkValid();
	}

	calcOrders() {
		this.items.forEach((i) => {
			i.splitDetail = [];
			for (let j = 0; j < this.item.SplitedOrders.length; j++) {
				const o = this.item.SplitedOrders[j];
				i.splitDetail.push(o.OrderLines.find((d) => d.Id == i.Id));
			}
			this.remainderForItem(i);
		});
	}

	changedCalc(originalRow, editingRow, prop) {
		if (prop !== 'Quantity') {
			return;
		}

		const maxValue = this.toQuantity(originalRow[prop]);
		const splitDetails = originalRow.splitDetail || [];
		const editingIdx = splitDetails.indexOf(editingRow);
		const previousValue = this.toQuantity(editingRow._previousQuantity);
		const rawNextValue = this.POSAllowDecimalQuantity ? this.toQuantity(editingRow[prop]) : Math.floor(this.toQuantity(editingRow[prop]));
		const nextValue = this.roundQuantity(Math.max(0, Math.min(rawNextValue, maxValue))); // clamp value
		const delta = this.roundQuantity(nextValue - previousValue); // change difference

		editingRow[prop] = nextValue;

		if (delta > 0) {
			let needed = delta;
			const priorities = this.getTransferPriority(splitDetails, editingIdx);
			for (const sourceRow of priorities) {
				if (needed <= 0) {
					break;
				}
				const sourceValue = this.toQuantity(sourceRow[prop]); // source quantity
				const deducted = Math.min(sourceValue, needed); // amount to take
				sourceRow[prop] = this.roundQuantity(sourceValue - deducted); // reduce source
				needed = this.roundQuantity(needed - deducted);
			}
			if (needed > 0) {
				editingRow[prop] = this.roundQuantity(nextValue - needed); // rollback excess
			}
		}

		if (delta < 0) {
			const returned = Math.abs(delta);
			const firstRow = splitDetails[0];

			if (firstRow === editingRow) {
				if (splitDetails.length > 1) {
					const nextRow = splitDetails[1]; // next row
					nextRow[prop] = this.roundQuantity(this.toQuantity(nextRow[prop]) + returned); // give next row
				}
			} else {
				firstRow[prop] = this.roundQuantity(this.toQuantity(firstRow[prop]) + returned); // return to remainder
			}
		}

		this.remainderForItem(originalRow); // recalc remainder
		editingRow._previousQuantity = this.toQuantity(editingRow[prop]); // update previous
		this.checkValid();
	}

	isCanSplit = false;
	checkValid() {
		this.isCanSplit = true;
		this.paymentValidationMessage = '';

		for (let i = 0; i < this.item.SplitedOrders.length; i++) {
			const o = this.item.SplitedOrders[i];
			if (!o.IDContact) {
				this.isCanSplit = false;
				break;
			}

			if (!o.IDTable) {
				this.isCanSplit = false;
				break;
			}

			let totalQty = 0;
			for (let j = 0; j < o.OrderLines.length; j++) {
				const l = o.OrderLines[j];
				totalQty += l.Quantity;
			}
			if (totalQty == 0 && !o.isFirst) {
				this.isCanSplit = false;
				break;
			}
		}

		this.validatePaymentTarget();

		this.isCanSplit;
	}

	validatePaymentTarget(showMessage = false) {
		this.paymentTargetSplitIndex = -1;
		this.paymentValidationMessage = '';

		if (!this.paymentReceived || this.paymentReceived <= 0 || !this.item?.SplitedOrders?.length) {
			return true;
		}

		const target = this.item.SplitedOrders.map((order, index) => ({
			order,
			index,
			total: this.getPayableAmountForSplit(index),
		}))
			.filter((x) => x.total >= this.paymentReceived)
			.sort((a, b) => a.total - b.total)[0];

		if (target) {
			this.paymentTargetSplitIndex = target.index;
			return true;
		}

		this.isCanSplit = false;
		this.paymentValidationMessage = 'Cannot split this bill because no new order total can cover the paid amount.';
		if (showMessage) this.env.showMessage(this.paymentValidationMessage, 'warning');
		return false;
	}

	calcOrderLine(line) {
		line.UoMPrice = line.IsPromotionItem ? 0 : parseInt(line.UoMPrice) || 0;
		line.BuyPrice = parseInt(line.BuyPrice) || 0;

		line.Quantity = this.roundQuantity(this.toQuantity(line.Quantity));
		line.ShippedQuantity = this.roundQuantity(Math.min(this.toQuantity(line.ShippedQuantity), line.Quantity));
		line.OriginalDiscount1 = line.IsPromotionItem ? 0 : parseInt(line.OriginalDiscount1) || 0;
		line.OriginalDiscount2 = line.IsPromotionItem ? 0 : parseInt(line.OriginalDiscount2) || 0;
		line.OriginalDiscountFromSalesman = line.IsPromotionItem ? 0 : parseInt(line.OriginalDiscountFromSalesman) || 0;

		// if (!line.IsPromotionItem && line.OriginalDiscount1 > 0 && line.OriginalDiscount1 < 1000) {
		//     line.OriginalDiscount1 = line.OriginalDiscount1 * 1000;
		// }
		// if (!line.IsPromotionItem && line.OriginalDiscount2 > 0 && line.OriginalDiscount2 < 1000) {
		//     line.OriginalDiscount2 = line.OriginalDiscount2 * 1000;
		// }
		// if (!line.IsPromotionItem && line.OriginalDiscountFromSalesman > 0 && line.OriginalDiscountFromSalesman < 1000) {
		//     line.OriginalDiscountFromSalesman = line.OriginalDiscountFromSalesman * 1000;
		// }

		if (!line.IsPromotionItem && line.OriginalDiscount2 > (line.UoMPrice - line.BuyPrice) * line.Quantity) {
			line.OriginalDiscount2 = (line.UoMPrice - line.BuyPrice) * line.Quantity;
		}

		line.OriginalTotalBeforeDiscount = line.UoMPrice * line.Quantity;
		line.OriginalDiscountByItem = line.OriginalDiscount1 + line.OriginalDiscount2;

		if (line.OriginalDiscountByItem > line.OriginalTotalBeforeDiscount) {
			line.OriginalDiscount1 = 0;
			line.OriginalDiscount2 = 0;
			line.OriginalDiscountByItem = 0;
		}

		line.OriginalDiscountByGroup = 0;
		line.OriginalDiscountByLine = line.OriginalDiscountByItem + line.OriginalDiscountByGroup;
		line.OriginalDiscountByOrder = 0;
		line.OriginalTotalDiscount = line.OriginalDiscountByLine + line.OriginalDiscountByOrder;

		line.OriginalTotalAfterDiscount = line.OriginalTotalBeforeDiscount - line.OriginalTotalDiscount;
		line.OriginalTax = line.OriginalTotalAfterDiscount * (line.TaxRate / 100.0);
		line.OriginalTotalAfterTax = line.OriginalTotalAfterDiscount + line.OriginalTax;

		if (line.OriginalDiscountFromSalesman > line.OriginalTotalAfterTax) {
			line.OriginalDiscountFromSalesman = line.OriginalTotalAfterTax;
		}

		line.ProductWeight = line._ProductWeight * line.Quantity || 0;
		line.ProductDimensions = line._ProductDimensions * line.Quantity || 0;
	}

	splitSaleOrder() {
		let publishEventCode = this.pageConfig.pageName;
		return new Promise((resolve, reject) => {
			if (!this.isCanSplit) {
				this.env.showMessage(this.paymentValidationMessage || 'Please check customer name and order must have at least 01 item.', 'warning');
			} else if (!this.validatePaymentTarget(true)) {
				return;
			} else if (this.submitAttempt == false) {
				this.submitAttempt = true;

				if (!this.item.IDBranch) {
					this.item.IDBranch = this.env.selectedBranch;
				}

				let postItem = lib.cloneObject(this.item);
				postItem.SplitedOrders.forEach((so) => {
					so.OrderLines.forEach((ol) => {
						if (!so.isFirst) ol.Id = 0;
						ol.SubItems.forEach((sub) => {
							sub.Quantity = ol.Quantity * sub.OriginalQuantity;
							if (!so.isFirst) sub.Id = 0;
						});
					});
				});
				this.posService
					.splitPosOrder(postItem)
					.then((savedItem: any) => {
						if (publishEventCode) {
							this.env.publishEvent({ Code: publishEventCode });
						}

						this.env.showMessage('Saving completed!', 'success');
						this.submitAttempt = false;
						this.closeModalView();

						resolve(true);
					})
					.catch((err) => {
						this.env.showMessage('Cannot save, please try again!', 'danger');
						this.cdr?.detectChanges();
						this.submitAttempt = false;
						reject(err);
					});
			}
		});
	}

	async closeModalView() {
		await this.modalController.dismiss();
	}

	remainderForItem(originalItem) {
		if (!originalItem?.splitDetail?.length) {
			return;
		}

		const splitDetails = originalItem.splitDetail; // all rows
		const remainderRow = splitDetails[0]; // remainder holder
		const originalQty = this.toQuantity(originalItem.Quantity); // total quantity
		const editableRows = splitDetails.slice(1); // user rows
		const allocatedQty = editableRows.reduce((sum, row) => sum + this.toQuantity(row.Quantity), 0); // sum allocated

		remainderRow.Quantity = this.roundQuantity(Math.max(0, originalQty - allocatedQty)); // remaining quantity
		this.linePropsByQuantity(originalItem, splitDetails); // recalc props
	}

	linePropsByQuantity(originalItem, splitDetails) {
		const quantityTotal = this.toQuantity(originalItem.Quantity);
		const props = ['ShippedQuantity', 'OriginalDiscount1', 'OriginalDiscount2', 'OriginalDiscountFromSalesman'];

		for (const prop of props) {
			const totalProp = prop == 'ShippedQuantity' ? this.toQuantity(originalItem[prop]) : parseInt(originalItem[prop]) || 0; // total prop value
			let allocated = 0;

			// Allocate split rows first, then assign the remaining value to the original row.
			for (let idx = 1; idx < splitDetails.length; idx++) {
				const line = splitDetails[idx]; // current line
				if (quantityTotal > 0 && totalProp > 0) {
					const splitValue =
						prop == 'ShippedQuantity'
							? this.roundQuantity((totalProp * this.toQuantity(line.Quantity)) / quantityTotal)
							: Math.round((totalProp * this.toQuantity(line.Quantity)) / quantityTotal); // proportional split
					line[prop] = Math.min(splitValue, Math.max(0, this.roundQuantity(totalProp - allocated)));
					allocated += line[prop];
				} else {
					line[prop] = 0; // fallback
				}
			}
			// set Original bill
			splitDetails[0][prop] = Math.max(0, this.roundQuantity(totalProp - allocated)); // remainder gets rest
		}

		splitDetails.forEach((line) => this.keepLineStatusByQuantity(originalItem, line));
		splitDetails.forEach((line) => this.calcOrderLine(line));
	}

	private keepLineStatusByQuantity(originalItem, line) {
		if (!line) return;

		const quantity = this.toQuantity(line.Quantity);
		if (quantity <= 0) {
			line.ShippedQuantity = 0;
			return;
		}

		if (originalItem?.Status) {
			line.Status = originalItem.Status;
		}
	}

	getPayableAmountForSplit(jdx: number): number {
		if (!this.items) return 0;
		return Math.round(
			this.items.reduce((sum, item) => {
				const line = item.splitDetail?.[jdx];
				if (!line) return sum;
				const total = parseFloat(line.OriginalTotalAfterTax) || (parseFloat(line.UoMPrice) || 0) * (parseFloat(line.Quantity) || 0);
				const discountFromSalesman = parseFloat(line.OriginalDiscountFromSalesman) || 0;
				return sum + Math.max(0, total - discountFromSalesman);
			}, 0)
		);
	}

	getTotalAmountForSplit(jdx: number): number {
		if (!this.items) return 0;
		return this.items.reduce((sum, item) => {
			const qty = item.splitDetail?.[jdx]?.Quantity || 0;
			const price = item.UoMPrice || 0;
			return sum + qty * price;
		}, 0);
	}

	capturePreviousQuantity(row) {
		row._previousQuantity = this.toQuantity(row?.Quantity); // store old quantity
	}

	isQuantityInputDisabled(originalRow) {
		return !this.POSAllowDecimalQuantity && this.hasDecimalQuantity(originalRow?.Quantity);
	}

	private hasDecimalQuantity(value): boolean {
		const quantity = this.toQuantity(value);
		return Math.abs(quantity - Math.trunc(quantity)) > Number.EPSILON;
	}

	private toQuantity(value): number {
		if (value == null || value === '') return 0;
		const raw = String(value).trim();
		const normalized = raw.includes('.') ? raw.replace(/,/g, '') : raw.replace(',', '.');
		const quantity = parseFloat(normalized);
		return Number.isFinite(quantity) ? quantity : 0;
	}

	private roundQuantity(value: number): number {
		return Math.round((value + Number.EPSILON) * 100) / 100;
	}

	getTransferPriority(splitDetails, editingIdx: number) {
		const priorities = splitDetails.map((row, idx) => ({ row, idx })).filter((x) => x.idx !== editingIdx); // exclude editing row
		return priorities
			.sort((a, b) => {
				if (editingIdx !== 0) {
					if (a.idx === 0) return -1; // prioritize remainder
					if (b.idx === 0) return 1; // deprioritize others
				}

				const seqA = parseInt(a.row?._quantityEditSeq) || 0;
				const seqB = parseInt(b.row?._quantityEditSeq) || 0;
				if (seqA !== seqB) {
					if (seqA === 0) return 1; // never edited last
					if (seqB === 0) return -1; // edited first
					return seqA - seqB; // earlier first
				}

				return a.idx - b.idx;
			})
			.map((x) => x.row);
	}

	markQuantityEdited(row) {
		this.quantityEditSequence++;
		row._quantityEditSeq = this.quantityEditSequence; // mark edit order
	}

	private getPaymentReceived(IDSaleOrder) {
		return this.incomingPaymentDetailService.readBySaleOrder({ IDSaleOrder }).then((result: any) => {
			const paymentList = Array.isArray(result) ? result : [];
			const paidAmount = paymentList
				.filter((x) => x.IncomingPayment?.Status == 'Success' && x.IncomingPayment?.IsRefundTransaction == false)
				.map((x) => parseFloat(x.Amount) || 0)
				.reduce((a, b) => a + b, 0);
			const refundAmount = paymentList
				.filter((x) => (x.IncomingPayment?.Status == 'Success' || x.IncomingPayment?.Status == 'Processing') && x.IncomingPayment?.IsRefundTransaction == true)
				.map((x) => parseFloat(x.Amount) || 0)
				.reduce((a, b) => a + b, 0);

			return Math.max(0, paidAmount - refundAmount);
		});
	}
}
