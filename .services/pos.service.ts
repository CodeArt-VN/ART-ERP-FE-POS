import { Injectable } from '@angular/core';
import { POSConfig, POSDataSource } from './interface.model';
import { CommonService } from 'src/app/services/core/common.service';
import { EnvService } from 'src/app/services/core/env.service';
import { SALE_OrderProvider } from 'src/app/services/static/services.service';
import { POSEnviromentDataService } from './pos-env-data.service';
import { POSNotifyService } from './pos-notify.service';

@Injectable({
	providedIn: 'root',
})
export class POSService extends SALE_OrderProvider {
	dataSource: POSDataSource;
	systemConfig: POSConfig = null;

	constructor(
		public commonService: CommonService,
		public dataSourceService: POSEnviromentDataService,
		public notifyService: POSNotifyService,
		public env: EnvService
	) {
		super(commonService);
		this.env?.ready?.then((_) => {});
	}

	public getEnviromentDataSource(IDBranch, forceReload = false) {
		return this.dataSourceService.getEnviromentDataSource(IDBranch, forceReload).then((data: any) => {
			this.dataSource = data.DataSources;
			this.systemConfig = data.SystemConfig;
			this.notifyService.systemConfig = this.systemConfig;
			return data;
		});
	}

	readPosOrders(query: any) {
		return this.commonService.connect('GET', 'SALE/Order/POS_Order', query).toPromise();
	}

	checkPOSNewOrderLines(query: any) {
		return this.commonService.connect('GET', 'SALE/Order/CheckPOSNewOrderLines/', query).toPromise();
	}

	checkPOSModifiedDate(query: any) {
		return this.commonService.connect('GET', 'SALE/Order/CheckPOSModifiedDate', query).toPromise();
	}

	getOrdersPOS(query: { Id: number }) {
		return this.commonService.connect('GET', 'SALE/Order/GetOrdersPOS', query).toPromise();
	}

	cancelOrders(cancelData: any) {
		return this.commonService.connect('POST', 'SALE/Order/CancelOrders/', cancelData).toPromise();
	}

	cancelReduceOrderLines(cancelData: any) {
		return this.commonService.connect('POST', 'SALE/Order/CancelReduceOrderLines/', cancelData).toPromise();
	}

	toggleBillStatus(postDTO: any) {
		return this.commonService.connect('POST', 'SALE/Order/toggleBillStatus/', postDTO).toPromise();
	}

	updatePosOrderDiscount(body: any) {
		return this.commonService.connect('POST', 'SALE/Order/UpdatePosOrderDiscount/', body).toPromise();
	}

	exportPOSOrderList(query: any) {
		return this.commonService.connect('GET', 'SALE/Order/ExportPOSOrderList', query).toPromise();
	}

	splitPosOrder(postItem: any) {
		return this.commonService.connect('POST', 'SALE/Order/SplitPosOrder/', postItem).toPromise();
	}

	mergeOrders(item: any) {
		return this.commonService.connect('POST', 'SALE/Order/MergeOrders/', item).toPromise();
	}
}
