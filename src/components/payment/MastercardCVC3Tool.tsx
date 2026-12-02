import { Alert, Card, Typography } from 'antd';
import { useLanguage } from '../../hooks/useLanguage';
import { getGuidesContentLanguage, getGuidesPath } from '../../utils/guidesPath';

const { Title } = Typography;

export default function MastercardCVC3Tool() {
  const { t, language } = useLanguage();
  return (
    <Card>
      <Title level={4}>{t.mastercardCvc3?.title || 'Mastercard CVC3'}</Title>
      <Alert
        type="info"
        showIcon
        title={t.mastercardCvc3?.unavailable || 'CVC3 generation and validation are paused pending verification against Mastercard test vectors.'}
        action={<a href={getGuidesPath(getGuidesContentLanguage(language), 'mastercard-dynamic-cvc3-guide')}>{t.menu?.guides || 'Guides'}</a>}
      />
    </Card>
  );
}
