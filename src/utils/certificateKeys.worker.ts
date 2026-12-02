import { generateCertificateKeys, type CertificateKeyRequest, type CertificateKeyResponse } from './certificateKeys';
import { ToolDiagnostic } from './toolDiagnostic';

self.onmessage = async ({ data }: MessageEvent<CertificateKeyRequest>) => {
  try {
    self.postMessage({ result: await generateCertificateKeys(data) } satisfies CertificateKeyResponse);
  } catch (error) {
    self.postMessage({
      error: error instanceof ToolDiagnostic ? error.code : 'generationFailed',
    } satisfies CertificateKeyResponse);
  }
};
