export function selectWest(accounts: Account[]) {
    const matches = [];
    for (const account of accounts) {
        if (!account.BillingCity || !account.BillingCountry) {
            continue;
        }
        const revenue = account.AnnualRevenue ?? 0;
        const employees = account.NumberOfEmployees ?? 0;
        if (revenue >= 100000 && employees > 50) {
            matches.push({
                id: account.Id,
                name: account.Name,
                city: account.BillingCity,
                country: account.BillingCountry,
                revenue,
                employees
            });
        }
    }
    return matches;
}
