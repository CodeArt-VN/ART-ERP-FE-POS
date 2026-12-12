import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';

import { POSMergeModalPage } from './pos-merge-modal.page';

describe('POSMergeModalPage', () => {
	let component: POSMergeModalPage;
	let fixture: ComponentFixture<POSMergeModalPage>;

	beforeEach(waitForAsync(() => {
		TestBed.configureTestingModule({
			declarations: [POSMergeModalPage],
			schemas: [CUSTOM_ELEMENTS_SCHEMA],
		}).compileComponents();
	}));

	beforeEach(() => {
		fixture = TestBed.createComponent(POSMergeModalPage);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
