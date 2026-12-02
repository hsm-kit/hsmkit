import { createToolPage } from '../../components/common';
import AS2805MACTool from '../../components/payment/AS2805MACTool';

export default createToolPage(AS2805MACTool, {
  seoKey: 'as2805Mac',
  canonical: 'https://hsmkit.com/payments-mac-as2805',
  toolName: 'AS2805 MAC Calculator',
  toolCategory: 'PaymentSecurity',
});
