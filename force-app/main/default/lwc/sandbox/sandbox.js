import { LightningElement, api, wire } from 'lwc';
import search from '@salesforce/apex/SandboxController.search';
import 'wire-service';

// REVIEW_ME
export default class Sandbox extends LightningElement {
  @api visible = true;
  @wire() records;

  refresh() {
    this.template.querySelector('p').innerHTML = 'Loading';
    return search('Acme');
  }
}
