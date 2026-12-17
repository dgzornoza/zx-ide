// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import { i18n } from 'src/i18n';
import CodeGenerationInfo from 'src/shared/components/CodeGenerationInfo.vue';

function mountInfo(codeGenerationType: 'c' | 'asm') {
  return mount(CodeGenerationInfo, { props: { codeGenerationType }, global: { plugins: [i18n] } });
}

describe('CodeGenerationInfo', () => {
  it('shows the ZX0 compression of a C project', () => {
    expect(mountInfo('c').text()).toContain('ZX0');
  });

  it('hides the compression when the project type changes to ASM after mounting', async () => {
    const wrapper = mountInfo('c');

    await wrapper.setProps({ codeGenerationType: 'asm' });

    expect(wrapper.text()).not.toContain('ZX0');
  });
});
