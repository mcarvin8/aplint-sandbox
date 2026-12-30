public with sharing class EastAccounts {
    public static List<Account> selectEast(List<Account> accounts) {
        List<Account> selected = new List<Account>();
        for (Account account : accounts) {
            if (account.AnnualRevenue == null || account.AnnualRevenue < 100000) {
                continue;
            }
            if (String.isBlank(account.BillingCity) || String.isBlank(account.BillingCountry)) {
                continue;
            }
            if (account.NumberOfEmployees != null && account.NumberOfEmployees > 50) {
                selected.add(account);
            }
        }
        return selected;
    }
}
