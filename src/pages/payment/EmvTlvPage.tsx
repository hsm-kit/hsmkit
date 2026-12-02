import { createToolPage } from '../../components/common';
import EmvTlvTool from '../../components/payment/EmvTlvTool';

export default createToolPage(EmvTlvTool, {
  seoKey: 'emvTlv',
  canonical: 'https://hsmkit.com/emv-tlv/',
  toolName: 'EMV TLV Decoder',
  toolCategory: 'DeveloperApplication',
});
