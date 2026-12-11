import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { emptyCode } from '../progress/codeSchema';
import { codeStore } from '../progress/codeStore';
import { emptyProgress } from '../progress/schema';
import { settingsStore } from '../progress/settings';
import { progressStore } from '../progress/store';

// The first visit to a page in a run compiles the content index and lazy chunks on demand; with every
// worker doing so at once, that can exceed the default 1 s of findBy*/waitFor.
configure({ asyncUtilTimeout: 10_000 }); // below the 15 s testTimeout of the app project

// jsdom does not implement layout APIs.
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
// CodeMirror measures text with Range geometry, which jsdom lacks.
const noRects = { length: 0, item: () => null, [Symbol.iterator]: function* () {} };
Range.prototype.getClientRects ??= (() => noRects) as unknown as Range['getClientRects'];
Range.prototype.getBoundingClientRect ??= () => new DOMRect();
Element.prototype.scrollIntoView = vi.fn();
window.confirm = vi.fn(() => true);
// jsdom has <dialog> but no modality: just enough of showModal/close for the components.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  if (!this.hasAttribute('open')) return;
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};

// jsdom has no isContentEditable; the page hotkeys use it to stay quiet while typing in the editor.
if (!('isContentEditable' in HTMLElement.prototype)) {
  Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
    configurable: true,
    get(this: HTMLElement) {
      const v = this.getAttribute('contenteditable');
      return v === '' || v === 'true';
    },
  });
}

afterEach(() => {
  cleanup();
  progressStore.replace(emptyProgress());
  settingsStore.set({ theme: 'system', sidebarCollapsed: false, weeksOpen: true, solveSplit: [0.42, 0.35] });
  codeStore.replace(emptyCode());
  localStorage.clear();
});
