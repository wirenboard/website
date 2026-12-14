import { checkComponents } from './check-components.js';
import { checkImages } from './check-images.js';
import { checkLineEndings } from './check-line-endings.js';
import { checkSeoFields } from './check-seo-fields.js';

(async function main() {
  const { errors: compErrors, warnings: compWarnings } = await checkComponents();
  const { errors: imgErrors } = await checkImages();
  const { errors: eolErrors } = await checkLineEndings();
  const { warnings: seoWarnings, errors: seoErrors } = await checkSeoFields();

  const allErrors = [...compErrors, ...imgErrors, ...eolErrors, ...seoErrors];
  const allWarnings = [...compWarnings, ...seoWarnings];

  if (allErrors.length > 0) {
    console.error('\n❌  Ошибки:');
    for (const err of allErrors) {
      console.error(err);
    }
  }

  if (allWarnings.length > 0) {
    console.warn('\n⚠️  Предупреждения:');
    for (const warn of allWarnings) {
      console.warn(warn);
    }
  }

  if (allErrors.length > 0) {
    process.exit(1);
  } else {
    console.log('✅  Все проверки пройдены!');
  }
})();
