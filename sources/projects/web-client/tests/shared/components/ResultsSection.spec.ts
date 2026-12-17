// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import { i18n } from 'src/i18n';
import ResultsSection from 'src/shared/components/ResultsSection.vue';

function mountResults(props: { isCompressed: boolean; compressedByteCount?: number }) {
  return mount(ResultsSection, { props: { totalBytes: 45, ...props }, slots: { default: '<p>rows</p>' }, global: { plugins: [i18n] } });
}

// Vitest does not resolve i18n messages (it returns the key), so the specs pin which key is shown.
describe('ResultsSection', () => {
  it('renders the rows of the page', () => {
    expect(mountResults({ isCompressed: false }).text()).toContain('rows');
  });

  it('shows the total memory', () => {
    const wrapper = mountResults({ isCompressed: false });

    expect(wrapper.get('[data-test="memory-total"]').text()).toBe(`45 ${i18n.global.t('resultsSection.byteUnit')}`);
  });

  it('shows the compressed size of a compressed output', () => {
    const wrapper = mountResults({ isCompressed: true, compressedByteCount: 12 });

    expect(wrapper.get('[data-test="compressed-size"]').text()).toBe(`12 ${i18n.global.t('resultsSection.byteUnit')}`);
  });

  it('shows that the compressed size is being calculated until it is known', () => {
    const wrapper = mountResults({ isCompressed: true });

    expect(wrapper.get('[data-test="compressed-size"]').text()).toBe(i18n.global.t('resultsSection.calculating'));
  });

  it('has no compressed size when the output is not compressed', () => {
    expect(mountResults({ isCompressed: false }).find('[data-test="compressed-size"]').exists()).toBe(false);
  });
});
