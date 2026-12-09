import { Injectable } from '@angular/core';
import { POS_MenuProvider } from 'src/app/services/static/services.service';

@Injectable({ providedIn: 'root' })
export class POS_MenuService extends POS_MenuProvider {
	uploadMenuIcon(isParent: boolean, id: number, file: File) {
		const base = isParent ? 'POS/Menu/UploadPOSMenuIcons/' : 'POS/Menu/UploadPOSMenuDetailIcons/';
		return this.commonService.upload(
			{
				method: 'UPLOAD',
				url: () => base + id,
			},
			file
		);
	}

	itemSearch(query: any) {
		return this.commonService.connect('GET', 'POS/Menu/ItemSearch/', query);
	}
}