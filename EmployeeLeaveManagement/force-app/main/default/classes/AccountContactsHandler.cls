public class AccountContactsHandler {
    public void getcontacts(){
        Map<Id,List<Contact>> accContactsMap = new Map<Id,List<Contact>>();
        List<Account> accntList = [SELECT ID, Name, (SELECT ID,FirstName From Contacts) FROM Account];
        for(Account acc : accntList){
            accContactsMap.put(acc.Id,acc.Contacts);
        }
        List<Contact> contList = accntList[0].Contacts;
        System.debug(accContactsMap);
    }
}