import type { WireAdapter } from 'wire-service';
import search from '@salesforce/apex/Accounts.search';

export type Adapter = WireAdapter;

export function lookup(): Promise<unknown> {
    return search('Acme');
}

export function ready(): Event {
    return new Event('ready');
}
