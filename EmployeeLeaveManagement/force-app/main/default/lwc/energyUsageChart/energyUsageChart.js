import { LightningElement, api, wire } from 'lwc';
import getEnergyStatements from '@salesforce/apex/EnergyStatementController.getEnergyStatements';
import getAllEnergyStatements from '@salesforce/apex/EnergyStatementController.getAllEnergyStatements';

export default class EnergyUsageChart extends LightningElement {
    // For record pages: Accept recordId
    @api recordId;
    
    // Configuration: Set to true to fetch data automatically from Salesforce
    _autoFetch = false;
    
    @api
    get autoFetch() {
        return this._autoFetch;
    }
    set autoFetch(value) {
        console.log('autoFetch property set to:', value);
        this._autoFetch = value === true || value === 'true' || value === '1';
        // Trigger fetch when autoFetch is set
        if (this._autoFetch && !this.omniJsonData) {
            this.attemptFetch();
        }
    }
    
    // Maximum number of records to fetch
    @api recordLimit = 50;
    
    // Component state
    error;
    energyData = [];
    _omniJsonData;
    isLoading = false;
    
    // Track if we've already fetched data
    hasFetchedData = false;

    // Lifecycle hook - called when component is inserted into DOM
    connectedCallback() {
        console.log('Component connected. autoFetch:', this._autoFetch, 'recordId:', this.recordId);
        // Check if data is passed from OmniScript
        if (this.hasValidOmniScriptData()) {
            console.log('Valid OmniScript data detected, processing...');
            this.processOmniScriptData();
        } else if (this._autoFetch) {
            console.log('No valid OmniScript data, will attempt auto-fetch');
            // Attempt to fetch with a delay to allow properties to settle
            this.attemptFetch();
        }
    }

    // Attempt to fetch data with multiple retry attempts
    attemptFetch() {
        console.log('attemptFetch() called');
        // Try immediately
        setTimeout(() => this.tryFetch(1), 50);
        // Try again after 200ms in case recordId arrives late
        setTimeout(() => this.tryFetch(2), 200);
        // Final try after 500ms
        setTimeout(() => this.tryFetch(3), 500);
    }

    tryFetch(attempt) {
        console.log('--- tryFetch attempt', attempt, '---');
        console.log('hasFetchedData:', this.hasFetchedData);
        console.log('_autoFetch:', this._autoFetch);
        console.log('omniJsonData:', this.omniJsonData);
        console.log('omniJsonData type:', typeof this.omniJsonData);
        
        // Check if omniJsonData has actual data
        const hasValidOmniData = this.hasValidOmniScriptData();
        console.log('hasValidOmniData:', hasValidOmniData);
        
        console.log('Condition check:', !this.hasFetchedData && this._autoFetch && !hasValidOmniData);
        
        if (!this.hasFetchedData && this._autoFetch && !hasValidOmniData) {
            console.log('✓ All conditions met! Calling fetchDataFromSalesforce()');
            this.fetchDataFromSalesforce();
        } else {
            console.log('✗ Conditions NOT met. Not fetching.');
            if (this.hasFetchedData) console.log('  Reason: Already fetched');
            if (!this._autoFetch) console.log('  Reason: autoFetch is false');
            if (hasValidOmniData) console.log('  Reason: Valid omniJsonData exists');
        }
    }

    // Check if omniJsonData contains valid data
    hasValidOmniScriptData() {
        if (!this.omniJsonData) {
            console.log('hasValidOmniScriptData: omniJsonData is null/undefined');
            return false;
        }
        
        // If it's a string, check if it's not empty
        if (typeof this.omniJsonData === 'string') {
            const isValid = this.omniJsonData.trim().length > 0;
            console.log('hasValidOmniScriptData: string with length', this.omniJsonData.trim().length, '=', isValid);
            return isValid;
        }
        
        // If it's an object, check if it has properties
        if (typeof this.omniJsonData === 'object') {
            // Check if it's an array with data
            if (Array.isArray(this.omniJsonData)) {
                console.log('hasValidOmniScriptData: array with length', this.omniJsonData.length);
                return this.omniJsonData.length > 0;
            }
            
            // Check if object has any keys (not empty object)
            const keys = Object.keys(this.omniJsonData);
            console.log('hasValidOmniScriptData: object with keys:', keys);
            console.log('hasValidOmniScriptData: key count:', keys.length);
            
            // Log the actual values
            if (keys.length > 0) {
                keys.forEach(key => {
                    console.log(`  Key "${key}":`, this.omniJsonData[key]);
                });
            }
            
            // IGNORE if the object only has OmniScript metadata keys
            // Common OmniScript metadata keys that don't contain our data
            const ignoreKeys = ['omniJsonData', 'vlcSObjectType'];
            const meaningfulKeys = keys.filter(key => !ignoreKeys.includes(key));
            console.log('hasValidOmniScriptData: meaningful keys:', meaningfulKeys);
            
            if (meaningfulKeys.length === 0) {
                console.log('hasValidOmniScriptData: Only metadata keys, treating as empty');
                return false;
            }
            
            // Check if any key has actual data
            const hasData = meaningfulKeys.some(key => {
                const value = this.omniJsonData[key];
                if (value === null || value === undefined) return false;
                if (Array.isArray(value)) return value.length > 0;
                if (typeof value === 'object') return Object.keys(value).length > 0;
                return true;
            });
            
            console.log('hasValidOmniScriptData: final result =', hasData);
            return hasData;
        }
        
        console.log('hasValidOmniScriptData: unknown type, returning false');
        return false;
    }

    // Fetch data from Salesforce using Apex
    fetchDataFromSalesforce() {
        // Prevent duplicate fetches
        if (this.hasFetchedData) {
            console.log('Already fetched data, skipping...');
            return;
        }

        console.log('========================================');
        console.log('STARTING DATA FETCH');
        console.log('autoFetch:', this._autoFetch);
        console.log('recordId:', this.recordId);
        console.log('recordLimit:', this.recordLimit);
        console.log('========================================');

        this.hasFetchedData = true;
        this.isLoading = true;
        this.error = undefined;

        // Determine which method to call based on recordId
        const fetchPromise = this.recordId 
            ? getEnergyStatements({ recordId: this.recordId, limitCount: this.recordLimit })
            : getAllEnergyStatements();

        console.log('Calling Apex method...');

        fetchPromise
            .then(result => {
                console.log('========================================');
                console.log('✅ SUCCESS: Fetched', result ? result.length : 0, 'records');
                console.log('========================================');
                
                if (result && result.length > 0) {
                    console.log('Sample record:', result[0]);
                    // Convert Apex result to expected format
                    this.energyData = result.map(record => ({
                        Statement_Month__c: record.Statement_Month__c,
                        Usage_kWh__c: record.Usage_kWh__c,
                        Status__c: record.Status__c,
                        Id: record.Id
                    }));
                    this.formatDataForDisplay();
                    console.log('Data formatted, energyData.length:', this.energyData.length);
                } else {
                    console.log('⚠️ No records returned from Apex');
                    this.energyData = [];
                }
                this.isLoading = false;
            })
            .catch(error => {
                console.log('========================================');
                console.log('❌ ERROR fetching data');
                console.log('Error message:', error.body?.message || error.message);
                console.log('Full error:', JSON.stringify(error));
                console.log('========================================');
                
                this.error = 'Error fetching data: ' + (error.body?.message || error.message);
                this.energyData = [];
                this.isLoading = false;
                this.hasFetchedData = false; // Allow retry
            });
    }

    // Process data from OmniScript
    processOmniScriptData() {
        console.log('========================================');
        console.log('PROCESSING OMNISCRIPT DATA');
        console.log('========================================');
        
        try {
            let data;
            
            // OmniScript passes data as JSON string or object
            if (typeof this.omniJsonData === 'string') {
                console.log('omniJsonData is string, parsing...');
                data = JSON.parse(this.omniJsonData);
            } else {
                console.log('omniJsonData is object, using directly');
                data = this.omniJsonData;
            }

            console.log('Parsed data:', data);
            console.log('Data keys:', Object.keys(data));

            // Extract energy statements from OmniScript data
            if (data.EnergyStatements) {
                console.log('Found data.EnergyStatements');
                this.energyData = data.EnergyStatements;
            } else if (Array.isArray(data)) {
                console.log('Data is array');
                this.energyData = data;
            } else if (data.records) {
                console.log('Found data.records');
                this.energyData = data.records;
            } else {
                console.log('⚠️ No recognized data structure found!');
                console.log('Available keys:', Object.keys(data));
                this.energyData = [];
            }

            console.log('Extracted energyData:', this.energyData);
            console.log('energyData length:', this.energyData.length);

            // If no data was extracted, fall back to auto-fetch
            if (!this.energyData || this.energyData.length === 0) {
                console.log('⚠️ No data extracted from OmniScript, falling back to auto-fetch');
                if (this._autoFetch) {
                    this.fetchDataFromSalesforce();
                    return;
                }
            }

            // Process and format the data for display
            this.formatDataForDisplay();
            console.log('========================================');
        } catch (error) {
            this.error = 'Error processing data: ' + error.message;
            console.error('❌ Error processing OmniScript data:', error);
            console.log('========================================');
        }
    }

    // Format data for table display
    formatDataForDisplay() {
        if (!this.energyData || this.energyData.length === 0) {
            return;
        }

        // Sort by statement month (most recent first)
        this.energyData = [...this.energyData].sort((a, b) => {
            const dateA = new Date(a.Statement_Month__c || a.StatementMonth);
            const dateB = new Date(b.Statement_Month__c || b.StatementMonth);
            return dateB - dateA; // Descending order
        });

        // Format each record
        this.energyData = this.energyData.map((item, index) => {
            const month = item.Statement_Month__c || item.StatementMonth || item.Month;
            const usage = item.Usage_kWh__c || item.Usage_kWh || item.UsageKwh || item.Usage || 0;
            const status = item.Status__c || item.Status || 'Unknown';

            return {
                id: item.Id || `row-${index}`,
                monthFormatted: this.formatDate(month),
                monthRaw: month,
                usage: parseFloat(usage).toFixed(2),
                status: status,
                statusClass: this.getStatusClass(status)
            };
        });
    }

    // Format date for display
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }

    // Get CSS class based on status
    getStatusClass(status) {
        if (status === 'Paid') return 'status-paid';
        if (status === 'Due') return 'status-due';
        if (status === 'Overdue') return 'status-overdue';
        return 'status-unknown';
    }

    // Watch for changes to omniJsonData
    @api
    get omniJsonData() {
        return this._omniJsonData;
    }
    set omniJsonData(value) {
        this._omniJsonData = value;
        if (value) {
            this.processOmniScriptData();
        }
    }

    // Calculate total usage
    get totalUsage() {
        if (!this.energyData || this.energyData.length === 0) return '0.00';
        const total = this.energyData.reduce((sum, item) => {
            return sum + parseFloat(item.usage || 0);
        }, 0);
        return total.toFixed(2);
    }

    // Get count by status
    get paidCount() {
        if (!this.energyData) return 0;
        return this.energyData.filter(item => item.status === 'Paid').length;
    }

    get dueCount() {
        if (!this.energyData) return 0;
        return this.energyData.filter(item => item.status === 'Due').length;
    }

    get overdueCount() {
        if (!this.energyData) return 0;
        return this.energyData.filter(item => item.status === 'Overdue').length;
    }

    // Getter to check if we have data
    get hasData() {
        return this.energyData && this.energyData.length > 0;
    }

    // Debug info badge
    get debugInfo() {
        if (this.isLoading) return 'Loading...';
        if (this.error) return 'Error!';
        if (this.hasData) return `${this.energyData.length} records`;
        if (this._autoFetch) return 'AutoFetch ON - No data';
        return 'Waiting for data';
    }

    // Manual refresh method
    @api
    refresh() {
        console.log('Manual refresh called');
        this.hasFetchedData = false;
        if (this._autoFetch) {
            this.fetchDataFromSalesforce();
        } else if (this.omniJsonData) {
            this.processOmniScriptData();
        }
    }

    // Getter for showing fallback message
    get showFallback() {
        return !this.chartjsInitialized || this.error;
    }
}