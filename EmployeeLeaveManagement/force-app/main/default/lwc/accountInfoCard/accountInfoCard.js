import { LightningElement, api, wire } from 'lwc';
import { getRecord } from 'lightning/uiRecordApi';

// Define the fields to retrieve from Account
const FIELDS = [
    'Account.Name',
    'Account.AccountNumber',
    'Account.BillingStreet',
    'Account.BillingCity',
    'Account.BillingState',
    'Account.BillingPostalCode',
    'Account.BillingCountry'
];

export default class AccountInfoCard extends LightningElement {
    // recordId is automatically provided when used in OmniStudio FlexCard or record page
    @api recordId;
    
    accountName;
    accountNumber;
    billingAddress;
    error;

    // Wire the getRecord adapter to retrieve Account data
    @wire(getRecord, { recordId: '$recordId', fields: FIELDS })
    wiredAccount({ error, data }) {
        if (data) {
            // Extract field values
            this.accountName = data.fields.Name.value;
            this.accountNumber = data.fields.AccountNumber.value;
            
            // Build the complete billing address
            this.billingAddress = this.formatBillingAddress(data);
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this.accountName = undefined;
            this.accountNumber = undefined;
            this.billingAddress = undefined;
        }
    }

    // Format the billing address from individual fields
    formatBillingAddress(data) {
        const street = data.fields.BillingStreet.value || '';
        const city = data.fields.BillingCity.value || '';
        const state = data.fields.BillingState.value || '';
        const postalCode = data.fields.BillingPostalCode.value || '';
        const country = data.fields.BillingCountry.value || '';

        let addressParts = [];
        
        if (street) {
            addressParts.push(street);
        }
        
        let cityStateZip = [];
        if (city) cityStateZip.push(city);
        if (state) cityStateZip.push(state);
        if (postalCode) cityStateZip.push(postalCode);
        
        if (cityStateZip.length > 0) {
            addressParts.push(cityStateZip.join(', '));
        }
        
        if (country) {
            addressParts.push(country);
        }

        return addressParts.length > 0 ? addressParts.join('\n') : 'No billing address available';
    }

    // Getter to check if we have valid account data
    get hasAccountData() {
        return this.accountName !== undefined;
    }
}