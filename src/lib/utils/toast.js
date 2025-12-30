import { writable } from 'svelte/store';

function createToastStore() {
  const { subscribe, set } = writable({
    message: '',
    visible: false
  });

  let timeout;

  return {
    subscribe,
    show: (message, duration = 2000) => {
      clearTimeout(timeout);
      set({ message, visible: true });

      timeout = setTimeout(() => {
        set({ message: '', visible: false });
      }, duration);
    }
  };
}

export const toast = createToastStore();
