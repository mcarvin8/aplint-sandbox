public with sharing class WestAccounts {
    public static List<Account> selectWest(List<Account> accounts) {
        List<Account> selected = new List<Account>();
        // Comments do not count toward the threshold.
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
