import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { emptyProgress } from '../progress/schema';
import { settingsStore } from '../progress/settings';
import { progressStore } from '../progress/store';

// The first visit to a page in a run compiles the content index and lazy chunks on demand; with every
// worker doing so at once, that can exceed the default 1 s of findBy*/waitFor.
configure({ asyncUtilTimeout: 10_000 }); // below the 15 s testTimeout of the app project

// jsdom does not implement layout APIs.
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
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

afterEach(() => {
  cleanup();
  progressStore.replace(emptyProgress());
  settingsStore.set({ theme: 'system', sidebarCollapsed: false, weeksOpen: true });
  localStorage.clear();
});
