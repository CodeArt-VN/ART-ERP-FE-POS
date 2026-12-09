import { Injectable } from '@angular/core';
import { CommonService } from 'src/app/services/core/common.service';

@Injectable({ providedIn: 'root' })
export class POS_WorkOrderService {
	constructor(public commonService: CommonService) {}

	getService(id: number | string) {
		return this.commonService.connect('GET', 'POS/WorkOrder/GetService/' + id, null).toPromise();
	}

	changeStatus(orderResult: any) {
		return this.commonService.connect('POST', 'POS/WorkOrder/ChangeStatus', orderResult).toPromise();
	}
}