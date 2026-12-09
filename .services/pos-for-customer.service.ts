import { Injectable } from '@angular/core';
import { CommonService } from 'src/app/services/core/common.service';

@Injectable({ providedIn: 'root' })
export class POSForCustomerService {
	constructor(public commonService: CommonService) {}

	welcome(tableId: number | string) {
		return this.commonService.connect('GET', 'POS/ForCustomer/Welcome/' + tableId, null).toPromise();
	}

	orderOfTable(tableId: number | string, query?: any) {
		return this.commonService.connect('GET', 'POS/ForCustomer/OrderOfTable/' + tableId, query).toPromise();
	}

	table(tableId: number | string, query?: any) {
		return this.commonService.connect('GET', 'POS/ForCustomer/Table/' + tableId, query).toPromise();
	}

	menu(query?: any) {
		return this.commonService.connect('GET', 'POS/ForCustomer/Menu', query).toPromise();
	}

	deal(query?: any) {
		return this.commonService.connect('GET', 'POS/ForCustomer/Deal', query).toPromise();
	}

	branch(branchId: number, query?: any) {
		return this.commonService.connect('GET', 'POS/ForCustomer/Branch/' + branchId, query).toPromise();
	}

	payment(query?: any) {
		return this.commonService.connect('GET', 'POS/ForCustomer/Payment', query).toPromise();
	}

	memo(query?: any) {
		return this.commonService.connect('GET', 'POS/ForCustomer/Memo', query).toPromise();
	}

	checkIPCustomer(query: any) {
		return this.commonService.connect('GET', 'POS/ForCustomer/CheckIPCustomer', query).toPromise();
	}

	checkPOSModifiedDate(query: any) {
		return this.commonService.connect('GET', 'POS/ForCustomer/CheckPOSModifiedDate', query).toPromise();
	}

	callStaff(itemModel: any) {
		return this.commonService.connect('POST', 'POS/ForCustomer/CallStaff', itemModel).toPromise();
	}

	toggleBillStatus(postDTO: any) {
		return this.commonService.connect('POST', 'POS/ForCustomer/toggleBillStatus/', postDTO).toPromise();
	}

	getOrdersOfTable(tableId: number | string) {
		return this.commonService.connect('GET', 'POS/ForCustomer/OrdersOfTable/' + tableId, null).toPromise();
	}

	getChildrenOrder(parentId: number | string) {
		return this.commonService.connect('GET', 'POS/ForCustomer/ChildrenOrder/' + parentId, null).toPromise();
	}

	getParentOrder(parentId: number | string) {
		return this.commonService.connect('GET', 'POS/ForCustomer/ParentOrder/' + parentId, null).toPromise();
	}
}