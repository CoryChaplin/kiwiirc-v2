/**
 * The .po files hold a single plural form, under "key_plural". i18next looks plurals up by CLDR
 * category instead (key_other, key_few, ...), so that form is copied to each category the language
 * has. "one" is left out: i18next falls back to the bare key, which holds the singular.
 */
function convertPluralKeys(locale, translations) {
    const categories = new Intl.PluralRules(locale)
        .resolvedOptions()
        .pluralCategories
        .filter((category) => category !== 'one');

    const converted = {};
    Object.keys(translations).forEach((key) => {
        const match = key.match(/^(.+)_plural$/);
        if (!match) {
            converted[key] = translations[key];
            return;
        }

        categories.forEach((category) => {
            converted[`${match[1]}_${category}`] = translations[key];
        });
    });

    return converted;
}

module.exports = convertPluralKeys;
