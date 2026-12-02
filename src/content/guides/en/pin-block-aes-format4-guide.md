PIN Block Format 4 is the newest ISO 9564 PIN block format, designed specifically for [AES encryption](/guides/aes-encryption-explained/). This guide explains how Format 4 works and why it represents the future of PIN security in payment systems.

## What is PIN Block Format 4?

PIN Block Format 4 (also called ISO-4) is defined in ISO 9564-1 and provides a modern, AES-based method for encrypting PINs. It replaces the legacy [Format 0](/guides/pin-block-formats-iso9564/) which was designed for [3DES](/guides/des-3des-legacy-encryption/) encryption.

Format 4 is part of the broader payment industry migration from 3DES to AES, alongside [AES-DUKPT](/payments-dukpt-aes) and [TR-31 Version D](/guides/what-is-tr31-key-block/) key blocks.

## Format 4 fields

Format 4 uses a 16-byte PIN field and a separate 16-byte PAN field.

- The PIN field starts with a format nibble `4` and a length nibble. The decimal PIN follows. The rest of the first eight bytes is filled with `A`, and the final eight bytes are random.
- The PAN field includes the full card number, including its check digit. The first nibble records the number of digits beyond 12. Shorter PANs are left-padded to 12 digits. Zeros fill the rest of the field.

## Encryption and decryption

The PIN encryption key (PEK) is applied twice. The first AES encryption operates on the PIN field. That encrypted block is XORed with the PAN field, then encrypted again with the same key. Decryption reverses those steps and checks the recovered format, PIN length, decimal digits, and fixed fill. The PAN is bound to the block by the encryption process. The format does not include a separate PAN hash or authentication tag.

The encrypted PIN block is 16 bytes. Check the message profile for how your system carries it in [ISO 8583](/guides/iso8583-payment-messages/).

## Migration Considerations

### HSM Support

Ensure your HSM supports Format 4:
- Thales payShield: Supports Format 4 with AES-DUKPT
- SafeNet Luna: Supports Format 4
- Futurex: Supports Format 4

### Terminal Support

New terminals should support Format 4 natively. Older terminals may need firmware updates.

### Key Management

Format 4 requires AES keys:
- Use [TR-31 Version D](/guides/what-is-tr31-key-block/) for key transport
- Generate AES keys in the HSM
- Consider [AES-DUKPT](/payments-dukpt-aes) for per-transaction keys

### Dual Format Support

During migration, systems may need to support both Format 0 and Format 4:
- Detect format from the control field
- Process accordingly
- Gradually phase out Format 0

## Common Questions

### Why is Format 4 twice the size of Format 0?

AES operates on 16-byte blocks. 3DES operates on 8-byte blocks.

### Can I use Format 4 with 3DES keys?

No. Format 4 is designed exclusively for AES encryption. Use Format 0 or Format 3 for 3DES-based systems.

### Is Format 4 backward compatible?

No. Format 4 is a new format that requires explicit support from terminals, HSMs, and processing systems. It cannot be mixed with Format 0 without format detection.

### When should I migrate to Format 4?

New deployments should use Format 4 from the start. Existing systems should plan migration as part of the broader 3DES-to-AES transition, especially since NIST deprecated 3DES in 2023.

## Try It Yourself

Use our PIN Block Format 4 tools to understand and practice with the AES-based PIN block format:

- [PIN Block AES Tool](/payments-pin-blocks-aes) — Encode and decode PIN blocks in Format 4 using AES

All processing happens locally in your browser — your keys never leave your device.
