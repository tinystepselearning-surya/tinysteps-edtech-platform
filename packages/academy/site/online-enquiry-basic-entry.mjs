// Basic public form entry, no Firebase browser SDK initialization.
import {bindOnlineEnquiryForm,createBasicOnlineEnquiryTransport} from './online-enquiry-form.mjs';
const transport=createBasicOnlineEnquiryTransport();
export function bindConfiguredEnquiryForm(form){return bindOnlineEnquiryForm(form,{submit:transport});}
