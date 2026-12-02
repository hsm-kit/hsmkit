import { createToolPage } from '../../components/common';
import RSADerPublicKeyTool from '../../components/generic/RSADerPublicKeyTool';

export default createToolPage(RSADerPublicKeyTool, {
  seoKey: 'rsaDer',
  canonical: 'https://hsmkit.com/rsa-der-public-key',
  toolName: 'RSA DER Public Key',
  toolCategory: 'DeveloperApplication',
});
