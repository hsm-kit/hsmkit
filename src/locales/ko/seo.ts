import home from './home';
import cipher from './cipher';
import generic from './generic';
import keys from './keys';
import payment from './payment';
import pki from './pki';

export default {
  seo: {
    ...home.seo,
    ...cipher.seo,
    ...generic.seo,
    ...keys.seo,
    ...payment.seo,
    ...pki.seo,
  },
};
