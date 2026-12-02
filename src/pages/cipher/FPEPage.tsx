import { createToolPage } from '../../components/common';
import FPETool from '../../components/cipher/FPETool';

export default createToolPage(FPETool, {
  seoKey: 'fpe',
  canonical: 'https://hsmkit.com/fpe-encryption',
  toolName: 'Format-Preserving Encryption (FF1/FF3-1)',
  toolCategory: 'SecurityApplication',
});
