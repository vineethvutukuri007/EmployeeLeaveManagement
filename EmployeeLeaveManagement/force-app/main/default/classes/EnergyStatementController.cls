public with sharing class EnergyStatementController {
    
    /**
     * Get Energy Statement records
     * @param recordId - Optional Account ID or other parent record ID to filter by
     * @param limitCount - Number of records to return (default 50)
     * @return List of Energy Statement records
     */
    @AuraEnabled(cacheable=true)
    public static List<Energy_Statement__c> getEnergyStatements(String recordId, Integer limitCount) {
        try {
            // Default limit if not provided
            Integer recordLimit = (limitCount != null && limitCount > 0) ? limitCount : 50;
            
            // Build query
            String query = 'SELECT Id, Statement_Month__c, Usage_kWh__c, Status__c ';
            query += 'FROM Energy_Statement__c ';
            
            // Add filter if recordId is provided (assuming Account__c lookup field exists)
            if (String.isNotBlank(recordId)) {
                query += 'WHERE Account__c = :recordId ';
            }
            
            // Order by most recent first
            query += 'ORDER BY Statement_Month__c DESC ';
            query += 'LIMIT :recordLimit';
            
            return Database.query(query);
            
        } catch (Exception e) {
            throw new AuraHandledException('Error fetching Energy Statements: ' + e.getMessage());
        }
    }
    
    /**
     * Get all Energy Statement records (no filter)
     * @return List of Energy Statement records
     */
    @AuraEnabled(cacheable=true)
    public static List<Energy_Statement__c> getAllEnergyStatements() {
        try {
            return [
                SELECT Id, Statement_Month__c, Usage_kWh__c, Status__c
                FROM Energy_Statement__c
                ORDER BY Statement_Month__c DESC
                LIMIT 100
            ];
        } catch (Exception e) {
            throw new AuraHandledException('Error fetching Energy Statements: ' + e.getMessage());
        }
    }
}