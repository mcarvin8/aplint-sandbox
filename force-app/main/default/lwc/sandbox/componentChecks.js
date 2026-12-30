import { LightningElement, api, createContextProvider, unsupported } from 'lwc';
import { UnstableAuraControllerMethod } from 'force/ldsAuraControllerMethod';
import { graphql } from 'lightning/uiGraphQLApi';
import 'c/legacy';
import 'forcegen/widget';

export class ComponentChecks extends LightningElement {
  @api label;
  static observedAttributes = ['title'];

  constructor() {
    super();
    this.title = 'Sandbox';
  }

  refresh(moduleName) {
    this.label = this.template.firstChild.textContent;
    setTimeout(() => this.dispatchEvent(new Event('ready')), 0);
    // eslint-disable-next-line no-console
    console.log(import(moduleName));
    return import('c/detail' /* invalid hint */);
  }
}
