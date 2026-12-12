// Unit tests for useProjectTypeLock
//
// Pins the lifecycle behaviour of `useProjectTypeLock`: an InitMessage from
// the VS Code bridge must force the local code-generation refs to match the
// declared project type, while non-init messages and missing projectType must
// leave the refs untouched (so standalone / dev-mode keeps working).

// @vitest-environment jsdom

import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, isReadonly, nextTick } from 'vue';

import { ProjectTypeLock, useProjectTypeLock } from 'src/shared/composables/useProjectTypeLock';

function dispatchInitialization(projectType: 'sjasmplus' | 'z88dk') {
  window.dispatchEvent(
    new MessageEvent('message', {
      data: { messageType: 'initFromExtension', projectType },
    })
  );
}

function setupHarness() {
  let lock!: ProjectTypeLock;
  const Host = defineComponent({
    setup() {
      lock = useProjectTypeLock();
      return () => h('div');
    },
  });
  const wrapper = mount(Host);
  return { wrapper, lock };
}

describe('useProjectTypeLock', () => {
  afterEach(() => {
    // Each test owns its own mount; nothing to clean besides clearing mocks.
    vi.restoreAllMocks();
  });

  it('starts with sensible defaults (c, ro=false, zx0=true, zx0ro=false)', () => {
    const { lock } = setupHarness();
    expect(lock.codeGenerationType.value).toBe('c');
    expect(lock.isCodeGenerationTypeReadOnly.value).toBe(false);
    expect(lock.useZx0Compression.value).toBe(true);
    expect(lock.isZx0CompressionReadOnly.value).toBe(false);
  });

  it('locks to asm + readonly + zx0 off when projectType is sjasmplus', async () => {
    const { lock, wrapper } = setupHarness();
    dispatchInitialization('sjasmplus');
    await nextTick();
    await wrapper.vm.$nextTick();
    expect(lock.codeGenerationType.value).toBe('asm');
    expect(lock.isCodeGenerationTypeReadOnly.value).toBe(true);
    expect(lock.useZx0Compression.value).toBe(false);
    expect(lock.isZx0CompressionReadOnly.value).toBe(true);
  });

  it('locks to c + readonly + zx0 on when projectType is z88dk', async () => {
    const { lock, wrapper } = setupHarness();
    dispatchInitialization('z88dk');
    await nextTick();
    await wrapper.vm.$nextTick();
    expect(lock.codeGenerationType.value).toBe('c');
    expect(lock.isCodeGenerationTypeReadOnly.value).toBe(true);
    expect(lock.useZx0Compression.value).toBe(true);
    expect(lock.isZx0CompressionReadOnly.value).toBe(true);
  });

  it('leaves refs untouched when projectType is undefined', async () => {
    const { lock, wrapper } = setupHarness();
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { messageType: 'initFromExtension' },
      })
    );
    await nextTick();
    await wrapper.vm.$nextTick();
    expect(lock.codeGenerationType.value).toBe('c');
    expect(lock.isCodeGenerationTypeReadOnly.value).toBe(false);
    expect(lock.useZx0Compression.value).toBe(true);
    expect(lock.isZx0CompressionReadOnly.value).toBe(false);
  });

  it('ignores non-init messages', async () => {
    const { lock, wrapper } = setupHarness();
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { messageType: 'writeFilesFromWebview', codeFiles: [] },
      })
    );
    await nextTick();
    await wrapper.vm.$nextTick();
    expect(lock.codeGenerationType.value).toBe('c');
    expect(lock.isCodeGenerationTypeReadOnly.value).toBe(false);
    expect(lock.useZx0Compression.value).toBe(true);
    expect(lock.isZx0CompressionReadOnly.value).toBe(false);
  });

  it('ignores messages with null or undefined data', async () => {
    const { lock, wrapper } = setupHarness();
    window.dispatchEvent(new MessageEvent('message', { data: null }));
    window.dispatchEvent(new MessageEvent('message', { data: undefined }));
    await nextTick();
    await wrapper.vm.$nextTick();
    expect(lock.codeGenerationType.value).toBe('c');
    expect(lock.isCodeGenerationTypeReadOnly.value).toBe(false);
    expect(lock.isZx0CompressionReadOnly.value).toBe(false);
  });

  it('exposes read-only state', () => {
    const { lock } = setupHarness();
    expect(isReadonly(lock.codeGenerationType)).toBe(true);
    expect(isReadonly(lock.isCodeGenerationTypeReadOnly)).toBe(true);
    expect(isReadonly(lock.useZx0Compression)).toBe(true);
    expect(isReadonly(lock.isZx0CompressionReadOnly)).toBe(true);
  });

  it('setters change the values while no project type locks them', () => {
    const { lock } = setupHarness();
    lock.setCodeGenerationType('asm');
    lock.setUseZx0Compression(false);
    expect(lock.codeGenerationType.value).toBe('asm');
    expect(lock.useZx0Compression.value).toBe(false);
  });

  it('setters are ignored once the project type locks the values', async () => {
    const { lock } = setupHarness();
    dispatchInitialization('sjasmplus');
    await nextTick();

    lock.setCodeGenerationType('c');
    lock.setUseZx0Compression(true);

    expect(lock.codeGenerationType.value).toBe('asm');
    expect(lock.useZx0Compression.value).toBe(false);
  });

  it('stops observing extension messages after unmount', async () => {
    const { lock, wrapper } = setupHarness();
    wrapper.unmount();

    // After unmount, dispatching an init must NOT change the captured refs.
    dispatchInitialization('sjasmplus');
    await nextTick();
    expect(lock.codeGenerationType.value).toBe('c');
    expect(lock.isZx0CompressionReadOnly.value).toBe(false);
  });
});
