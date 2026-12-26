import i18next from 'i18next';
import convertPluralKeys from '../../build/webpack/plural-keys';

const source = {
    person: '{{count}} singular',
    person_plural: '{{count}} plural',
    modes_other: 'Other modes',
};

async function translate(locale, count) {
    const instance = i18next.createInstance();
    await instance.init({
        lng: locale,
        lowerCaseLng: true,
        resources: { [locale]: { translation: convertPluralKeys(locale, source) } },
    });
    return instance.t('person', { count });
}

describe('plural-keys.js', () => {
    const cases = [
        ['en-us', 0, 'plural'],
        ['en-us', 1, 'singular'],
        ['en-us', 802, 'plural'],
        ['fr-fr', 0, 'singular'],
        ['fr-fr', 1, 'singular'],
        ['fr-fr', 2, 'plural'],
        ['fr-fr', 802, 'plural'],
        ['fr-fr', 1000000, 'plural'],
        ['pl-pl', 1, 'singular'],
        ['pl-pl', 2, 'plural'],
        ['pl-pl', 5, 'plural'],
        ['ja-jp', 2, 'plural'],
        ['ar-sa', 0, 'plural'],
        ['ar-sa', 1, 'singular'],
        ['ar-sa', 2, 'plural'],
        ['ar-sa', 11, 'plural'],
    ];
    test.each(cases)('%s: %i takes the %s form', async(locale, count, form) => {
        expect(await translate(locale, count)).toBe(`${count} ${form}`);
    });

    it('drops _plural keys and leaves the others alone', () => {
        const converted = convertPluralKeys('fr-fr', source);
        expect(Object.keys(converted).filter((key) => key.endsWith('_plural'))).toEqual([]);
        expect(converted.person).toBe(source.person);
        expect(converted.modes_other).toBe(source.modes_other);
    });
});
