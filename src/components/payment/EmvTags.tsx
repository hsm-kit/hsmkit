import type { EmvTag } from '../../utils/emvTlv';
import { useLanguage } from '../../hooks/useLanguage';

export function EmvTags({ tags, offsets }: { tags: EmvTag[]; offsets?: { tag: string; value: string } }) {
  const { t } = useLanguage();
  return <ul style={{ paddingInlineStart: 20 }}>
    {tags.map(({ tag, offset, value, valueOffset, children }) => (
      <li key={offset} style={{ overflowWrap: 'anywhere' }}>
        <strong>{tag}</strong> {t.emv?.tags[tag as keyof typeof t.emv.tags] ?? ''} · {value.length / 2} B
        {offsets && <span> · {offsets.tag} {offset} · {offsets.value} {valueOffset}</span>}
        {children ? <>
          {offsets && <details><summary>Hex</summary><code>{value}</code></details>}
          <EmvTags tags={children} offsets={offsets} />
        </> : <> · <code>{value}</code></>}
      </li>
    ))}
  </ul>;
}
