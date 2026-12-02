import { fireEvent, render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import CipherTool from '../components/cipher/CipherTool';
import ECCTool from '../components/cipher/ECCTool';
import Base64Tool from '../components/generic/Base64Tool';
import CMACTool from '../components/payment/CMACTool';
import AS2805Tool from '../components/payment/AS2805Tool';
import BitmapTool from '../components/payment/BitmapTool';
import MastercardCVC3Tool from '../components/payment/MastercardCVC3Tool';
import PinBlockAESTool from '../components/payment/PinBlockAESTool';
import DUKPTAESTool from '../components/payment/DUKPTAESTool';
import VISACertificatesTool from '../components/payment/VISACertificatesTool';
import HashCalculator from '../components/generic/HashCalculator';
import MessageParserTool from '../components/generic/MessageParserTool';
import { getTranslationSection, routeComponentMap } from '../routeConfig';
import SSLCertificatesTool from '../components/pki/SSLCertificatesTool';
import { pki } from 'node-forge';
import { LanguageProvider } from '../hooks/useLanguage';
import { LanguageContext } from '../hooks/languageContext';
import en from '../locales/en';
import { ThemeProvider } from '../hooks/useTheme';
import { RouteTranslations } from '../components/common/RouteTranslations';
import { englishShell, type TranslationSection } from '../i18n';
import aesVectors from '../../public/test-vectors/aes.json';

const cbcVector = aesVectors.vectors.find(vector => vector.mode === 'CBC')!;

function renderTool(tool: React.ReactElement, section: TranslationSection, path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <LanguageProvider initialLanguage="en" initialTranslations={englishShell}>
        <ThemeProvider>
          <Suspense>
            <RouteTranslations section={section}>{tool}</RouteTranslations>
          </Suspense>
        </ThemeProvider>
      </LanguageProvider>
    </MemoryRouter>,
  );
}

function renderPaymentTool(tool: React.ReactElement) {
  render(
    <LanguageContext.Provider value={{ language: 'en', setLanguage: () => {}, t: en }}>
      <ThemeProvider>
        <MemoryRouter>{tool}</MemoryRouter>
      </ThemeProvider>
    </LanguageContext.Provider>,
  );
}

describe('browser cryptography tools', () => {
  beforeAll(() => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      media,
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
  });

  afterAll(() => vi.unstubAllGlobals());

  it('blocks copying a truncated bitmap and re-enables copy for valid input', () => {
    renderPaymentTool(<BitmapTool />);
    const input = screen.getByPlaceholderText(/B0300054/);
    fireEvent.change(input, { target: { value: '8000000000000000' } });
    expect(screen.getByRole('alert')).toHaveTextContent('secondary bitmap');
    expect(screen.getByRole('button', { name: 'Copy' })).toBeDisabled();
    expect(screen.queryByText('Secondary Bitmap')).not.toBeInTheDocument();

    fireEvent.change(input, { target: { value: '4000000000000000' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy' })).toBeEnabled();
  }, 15_000);

  it('decrypts the example through the AES Format 4 page form', () => {
    renderPaymentTool(<PinBlockAESTool />);
    fireEvent.click(screen.getByText('Decrypt'));
    fireEvent.click(screen.getByRole('button', { name: /Example/ }));
    fireEvent.click(screen.getByRole('button', { name: /Decrypt/ }));
    expect(screen.getByText('441234')).toBeInTheDocument();
  });

  it('shows CVC3 status without accepting keys or returning verification results', () => {
    renderPaymentTool(<MastercardCVC3Tool />);
    expect(screen.getByText(/Mastercard test vectors/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /generate|validate/i })).not.toBeInTheDocument();
  });

  it('keeps AS2805 MAC and OWF available while device operations are suspended', () => {
    renderPaymentTool(<AS2805Tool />);
    expect(screen.getByText(/pending HSM verification/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'MAC' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'OWF' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /generate|translate/i })).not.toBeInTheDocument();
  });

  it('validates hexadecimal input and encodes it through the Base64 tool', async () => {
    renderTool(<Base64Tool />, 'generic');
    fireEvent.click(await screen.findByText('HEXADECIMAL'));
    const data = screen.getByPlaceholderText('Enter hexadecimal data to encode');
    fireEvent.change(data, { target: { value: 'GG' } });
    fireEvent.click(screen.getByRole('button', { name: /Encode/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid hexadecimal input');

    fireEvent.change(data, { target: { value: '48656C6C6F' } });
    fireEvent.click(screen.getByRole('button', { name: /Encode/ }));
    expect(screen.getByText('SGVsbG8=')).toBeInTheDocument();
  });

  it('encrypts and decrypts the exact CBC vector through the AES form', async () => {
    renderTool(<CipherTool />, 'cipher');
    fireEvent.click(await screen.findByText('CBC'));
    fireEvent.change(screen.getByPlaceholderText('32 hex characters'), { target: { value: cbcVector.keyHex } });
    fireEvent.change(screen.getByPlaceholderText('32 hex characters (16 bytes)'), { target: { value: cbcVector.ivHex } });
    const data = screen.getByPlaceholderText('Enter hexadecimal data');

    fireEvent.change(data, { target: { value: cbcVector.plaintextHex } });
    fireEvent.click(screen.getByText('Encrypt'));
    expect(screen.getByText(cbcVector.ciphertextHex)).toBeInTheDocument();

    fireEvent.change(data, { target: { value: cbcVector.ciphertextHex } });
    fireEvent.click(screen.getByText('Decrypt'));
    expect(screen.getByText(cbcVector.plaintextHex)).toBeInTheDocument();

    fireEvent.change(data, { target: { value: '00' } });
    fireEvent.click(screen.getByText('Encrypt'));
    expect(screen.getByRole('alert')).toHaveTextContent('Data length must be multiple of 16 bytes');
    expect(screen.queryByText(cbcVector.plaintextHex)).not.toBeInTheDocument();
  });

  it('encrypts AES-GCM data with a separate tag and rejects an incorrect tag', async () => {
    renderTool(<CipherTool />, 'cipher');
    fireEvent.click(await screen.findByText('GCM'));
    fireEvent.change(screen.getByPlaceholderText('32 hex characters'), { target: { value: '00'.repeat(16) } });
    fireEvent.change(screen.getByPlaceholderText('24 hex characters (12 bytes)'), { target: { value: '00'.repeat(12) } });
    const data = screen.getByPlaceholderText('Enter hexadecimal data');
    fireEvent.change(data, { target: { value: '00'.repeat(16) } });
    fireEvent.click(screen.getByText('Encrypt'));
    expect(await screen.findByText('0388DACE60B6A392F328C2B971B2FE78')).toBeInTheDocument();
    expect(screen.getByText('AB6E47D42CEC13BDF53A67B21257BDDF')).toBeInTheDocument();

    fireEvent.change(data, { target: { value: '0388DACE60B6A392F328C2B971B2FE78' } });
    fireEvent.change(screen.getByLabelText('Authentication tag for decryption (Hex)'), { target: { value: '00'.repeat(16) } });
    fireEvent.click(screen.getByText('Decrypt'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Authentication failed');
    expect(screen.queryByText('Decrypted Result')).not.toBeInTheDocument();
  });

  it('loads the CBC decryption example after a GCM operation and decrypts it', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(aesVectors)));
    try {
      renderTool(<CipherTool />, 'cipher', '/aes-encryption/');
      fireEvent.click(await screen.findByText('GCM'));
      fireEvent.click(screen.getByRole('button', { name: /Example$/ }));
      fireEvent.click(screen.getByText('Encrypt'));
      expect(await screen.findByText('Authentication tag (Hex)')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Load decryption example/ }));
      expect(await screen.findByDisplayValue(cbcVector.ciphertextHex)).toBeInTheDocument();
      expect(screen.queryByText('Encrypted Result')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Authentication tag for decryption (Hex)')).not.toBeInTheDocument();

      fireEvent.click(screen.getByText('Decrypt'));
      expect(screen.getByText(cbcVector.plaintextHex)).toBeInTheDocument();
    } finally {
      fetch.mockRestore();
    }
  });

  it('opens the ECDSA verification panel from a direct link and allows switching to Keys', async () => {
    renderTool(<ECCTool />, 'cipher', '/ecc-encryption/#verify');
    expect(await screen.findByRole('tab', { name: /Verify/, selected: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Verify/ })).toBeVisible();

    fireEvent.click(screen.getByRole('tab', { name: /Keys/ }));
    expect(screen.getByRole('tab', { name: /Keys/, selected: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Import Keys/ })).toBeVisible();
  });

  it('loads built-in AES vectors and runs each through the tool implementation', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(aesVectors)));
    try {
      renderTool(<CipherTool />, 'cipher');
      fireEvent.click(await screen.findByRole('button', { name: 'Run all' }));
      expect(await screen.findAllByText('Pass')).toHaveLength(aesVectors.vectors.length + 2);
      expect(fetch).toHaveBeenCalledWith('/test-vectors/aes.json');
    } finally {
      fetch.mockRestore();
    }
  });

  it('copies a generated CSR without the input private key', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      const { privateKey } = pki.rsa.generateKeyPair({ bits: 512 });
      const encrypted = pki.encryptRsaPrivateKey(privateKey, 'test-passphrase');
      renderTool(<SSLCertificatesTool />, 'pki');
      fireEvent.click(await screen.findByRole('tab', { name: /CSRs/ }));
      fireEvent.change(screen.getByPlaceholderText('Paste encrypted PEM private key'), { target: { value: encrypted } });
      fireEvent.change(screen.getByPlaceholderText('Private key password'), { target: { value: 'test-passphrase' } });
      fireEvent.change(screen.getByPlaceholderText('example.com'), { target: { value: 'example.test' } });
      fireEvent.change(screen.getByLabelText('Subject alternative names (SAN, optional)'), { target: { value: 'api.example.test\n192.0.2.1' } });
      fireEvent.click(screen.getByRole('button', { name: /Generate CSR/ }));
      fireEvent.click(await screen.findByRole('button', { name: /Copy CSR/ }));
      const copied = writeText.mock.calls[0][0];
      expect(copied).toMatch(/^-----BEGIN CERTIFICATE REQUEST-----/);
      expect(copied).not.toContain('PRIVATE KEY');
      expect(pki.certificationRequestFromPem(copied).verify()).toBe(true);
      fireEvent.click(screen.getByRole('tab', { name: /Read CSR/ }));
      fireEvent.change(screen.getByPlaceholderText('Paste PEM encoded CSR (-----BEGIN CERTIFICATE REQUEST-----)'), { target: { value: copied } });
      fireEvent.click(screen.getByRole('button', { name: /Parse CSR/ }));
      expect(await screen.findByText('Signature valid')).toBeInTheDocument();
      expect(screen.getByText('DNS · api.example.test')).toBeInTheDocument();
      expect(screen.getByText('IP · 192.0.2.1')).toBeInTheDocument();
    } finally {
      if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('calculates empty and full-block AES-CMAC through the form', async () => {
    renderTool(<CMACTool />, 'payment');
    fireEvent.change(await screen.findByPlaceholderText('Enter hex key'), { target: { value: cbcVector.keyHex } });
    const calculate = screen.getByText('Calculate CMAC');
    fireEvent.click(calculate);
    expect(screen.getByText('BB1D6929E95937287FA37D129B756746')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Enter hex data'), { target: { value: cbcVector.plaintextHex.slice(0, 32) } });
    fireEvent.click(calculate);
    expect(screen.getByText('070A16B46B4D4144F79BDD9DD04A287C')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('checkbox', { name: /AES CMAC 96/ }));
    fireEvent.click(calculate);
    expect(screen.getByText('070A16B46B4D4144F79BDD9D')).toBeInTheDocument();
  });

  it('uses the RFC 4493 CMAC value through the AES DUKPT MAC tab', async () => {
    renderTool(<DUKPTAESTool />, 'payment');
    fireEvent.click(await screen.findByRole('tab', { name: /DUKPT MAC/i }));
    fireEvent.change(screen.getByPlaceholderText('4EC2A2974ECA53F5691E5273963EBE5C'), { target: { value: cbcVector.keyHex } });
    const data = screen.getByPlaceholderText('Enter hex data');
    fireEvent.change(data, { target: { value: cbcVector.plaintextHex.slice(0, 32) } });
    fireEvent.click(screen.getByRole('button', { name: /Calculate MAC/ }));
    expect(screen.getByText('070A16B46B4D4144F79BDD9DD04A287C')).toBeInTheDocument();
    fireEvent.change(data, { target: { value: '01Z' } });
    fireEvent.click(screen.getByRole('button', { name: /Calculate MAC/ }));
    expect(screen.getByText('Enter hexadecimal data in whole bytes.')).toBeInTheDocument();
  });

  it('labels arbitrary VISA hex as a format result and clears it when the input changes', async () => {
    renderTool(<VISACertificatesTool />, 'payment');
    fireEvent.click(await screen.findByRole('tab', { name: 'Signed Issuer Public Key Data' }));
    const input = screen.getByRole('textbox', { name: 'Signed Issuer Public Key Data:' });
    fireEvent.change(input, { target: { value: '00'.repeat(32) } });
    fireEvent.click(screen.getByRole('button', { name: 'Check format' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Format check passed');
    fireEvent.change(input, { target: { value: '00' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Check format' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter at least 32 bytes.');
  });

  it('hashes an imported local file and updates the expected SHA-256 comparison', async () => {
    const file = new File(['abc'], 'sample.txt');
    const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    renderTool(<HashCalculator />, 'generic');
    fireEvent.click(await screen.findByText('File'));
    const picker = document.querySelector('input[type="file"]')!;
    fireEvent.change(picker, { target: { files: [file] } });
    await screen.findByText(/sample\.txt/);
    const digest = screen.getByPlaceholderText('64 hexadecimal characters');
    fireEvent.change(digest, { target: { value: expected } });
    fireEvent.click(screen.getByRole('button', { name: /Calculate Hash/ }));
    expect(await screen.findByText('Digest matches')).toBeInTheDocument();
    fireEvent.change(digest, { target: { value: '00'.repeat(32) } });
    expect(screen.getByText('Digest does not match')).toBeInTheDocument();
  });

  it('runs imported CMAC vectors without mixing them with the built-in set', async () => {
    const file = new File([JSON.stringify({ vectors: [{
      id: 'my-cmac', algorithm: 'AES', key: cbcVector.keyHex,
      data: cbcVector.plaintextHex.slice(0, 32), expected: '070a16b46b4d4144f79bdd9d',
    }] })], 'cmac.json');
    renderTool(<CMACTool />, 'payment');
    await screen.findByRole('button', { name: 'Import vectors JSON' });
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
    await screen.findByText(/Current vectors.*cmac.json/);
    fireEvent.click(screen.getByRole('button', { name: 'Run all' }));
    expect(await screen.findAllByText('Pass')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Export CSV report' })).toBeEnabled();
  });

  it('uses an imported ISO 8583 profile to decode a private field', async () => {
    const file = new File([JSON.stringify({ base: 'bcd', fields: {
      62: { name: 'Private bytes', encoding: 'binary', length: 2 },
    } })], 'processor.json');
    renderTool(<MessageParserTool />, 'generic');
    fireEvent.click(await screen.findByText('ISO_8583_1987', { exact: true }));
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
    await screen.findByText('processor.json');
    const data = screen.getByPlaceholderText(/Enter hexadecimal message data/);
    fireEvent.change(data, { target: { value: '02000000000000000004AABB' } });
    fireEvent.click(screen.getByRole('button', { name: 'Parse' }));
    expect(await screen.findByText('AABB')).toBeInTheDocument();
    expect(screen.getByText('Private bytes')).toBeInTheDocument();
  });

  it('moves an ISO 8583 message from parser to builder and compares the modified bytes', async () => {
    renderTool(<MessageParserTool />, 'generic');
    fireEvent.click(await screen.findByText('ISO_8583_1987', { exact: true }));
    const header = '0200' + '2000000000000000';
    const original = `${header}000001`;
    fireEvent.change(screen.getByPlaceholderText(/Enter hexadecimal message data/), { target: { value: original } });
    fireEvent.click(screen.getByRole('button', { name: 'Parse' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit in builder' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'DE3' }), { target: { value: '000002' } });
    fireEvent.click(screen.getByRole('button', { name: 'Build message' }));
    const output = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Generated hexadecimal message' }).value;
    expect(output).toBe(`${header}000002`);
    fireEvent.click(screen.getByRole('button', { name: 'Open in parser' }));
    expect(screen.getByText('000002')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Compare', { exact: true }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Expected message' }), { target: { value: original } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Actual message' }), { target: { value: output } });
    fireEvent.click(screen.getByRole('button', { name: 'Compare messages' }));
    fireEvent.click(screen.getByText('Changed'));
    expect(screen.getAllByText(/Byte offset 10/)).toHaveLength(2);
    expect(screen.getByText('00 00 01')).toBeInTheDocument();
  });

  it('loads the checked ISO sample and shows individual DE55 tag differences', async () => {
    renderTool(<MessageParserTool />, 'generic');
    fireEvent.click(await screen.findByText('ISO_8583_1987', { exact: true }));
    fireEvent.click(screen.getByText('Compare', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Load comparison example' }));
    fireEvent.click(screen.getByRole('button', { name: 'Compare messages' }));
    fireEvent.click(await screen.findByText('DE55', { exact: true }));
    expect(screen.getByText('77 / 9F02')).toBeInTheDocument();
    expect(screen.getByText('77 / 9F27')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export redacted diff JSON' })).toBeInTheDocument();
  });

  it('saves only the validated profile definition to browser storage', async () => {
    const storageKey = 'hsmkit-iso8583-profiles';
    localStorage.removeItem(storageKey);
    try {
      renderTool(<MessageParserTool />, 'generic');
      fireEvent.click(await screen.findByText('ISO_8583_1987', { exact: true }));
      fireEvent.click(screen.getByRole('button', { name: 'New profile' }));
      fireEvent.change(screen.getByLabelText('Profile name'), { target: { value: 'Demo profile' } });
      fireEvent.change(screen.getByLabelText('Profile JSON'), { target: { value: '{"base":"invalid"}' } });
      fireEvent.click(screen.getByRole('button', { name: 'Save in this browser' }));
      expect(await screen.findByText(/base: expected ascii, bcd/)).toBeInTheDocument();
      expect(localStorage.getItem(storageKey)).toBeNull();
      fireEvent.change(screen.getByLabelText('Profile JSON'), { target: { value: '{"base":"bcd"}' } });
      fireEvent.click(screen.getByRole('button', { name: 'Save in this browser' }));
      expect(await screen.findByText('Demo profile')).toBeInTheDocument();
      expect(JSON.parse(localStorage.getItem(storageKey)!)).toEqual({ 'custom:Demo profile': {
        base: 'bcd', bitmap: 'binary', fields: {}, mti: 'bcd', tpduBytes: 0,
      } });
    } finally {
      localStorage.removeItem(storageKey);
    }
  });

  it('shows nested TLV offsets and locates a truncated tag in the standalone tool', async () => {
    const EmvTlvPage = routeComponentMap['/emv-tlv'];
    const section = getTranslationSection('/emv-tlv/');
    expect(section).toBe('payment');
    renderTool(<EmvTlvPage />, section!, '/emv-tlv/');
    const input = await screen.findByLabelText('TLV hexadecimal data');
    fireEvent.change(input, { target: { value: '77069F0203000001' } });
    fireEvent.click(screen.getByRole('button', { name: 'Parse' }));
    expect(screen.getByText('Tag tree')).toBeInTheDocument();
    expect(screen.getByText(/Tag offset 2 · Value offset 5/)).toBeInTheDocument();
    fireEvent.change(input, { target: { value: '9F02030000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Parse' }));
    expect(screen.getByText('Truncated tag 9F02 at byte 0')).toBeInTheDocument();
    fireEvent.change(input, { target: { value: '9F020100A' } });
    fireEvent.click(screen.getByRole('button', { name: 'Parse' }));
    expect(screen.getByText('Incomplete hexadecimal byte at byte 4')).toBeInTheDocument();
  });
});
