'use client';
import { useLocale } from './locale.js';
import { type ComponentPropsWithoutRef } from 'react';
import { Toast as Base, type ToastManagerAddOptions, type ToastManagerUpdateOptions, type ToastManagerPromiseOptions } from '@base-ui/react/toast';
import { useOverlayContainer } from './overlay-host.js';
import { classes } from './theme.js';

export type ToastViewportProps = Omit<ComponentPropsWithoutRef<typeof Base.Viewport>, 'className' | 'children'> & {
  className?: string;
  container?: HTMLElement | null;
  closeLabel?: string;
  position?: 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
};

function Viewport({ className, container, closeLabel, position, ...props }: ToastViewportProps) {
  const zh = useLocale() === 'zh-CN';
  closeLabel ??= zh ? '关闭通知' : 'Dismiss notification';
  const host = useOverlayContainer(container);
  const { toasts } = Base.useToastManager();
  if (host === null) return null;
  return <Base.Portal container={host}>
    <Base.Viewport {...props} data-position={position} className={classes('rw-toast-viewport', className)}>
      {toasts.map(toast => <Base.Root className="rw-toast" toast={toast} key={toast.id}>
        <Base.Content className="rw-toast-copy">
          <Base.Title className="rw-toast-title" />
          {toast.description && <Base.Description />}
        </Base.Content>
        {toast.actionProps && <Base.Action className="rw-pressable rw-toast-action" />}
        <Base.Close className="rw-pressable rw-toast-close" aria-label={closeLabel}><span aria-hidden="true">×</span></Base.Close>
      </Base.Root>)}
    </Base.Viewport>
  </Base.Portal>;
}

const globalManager = Base.createToastManager();
export type ToastOptions = ToastManagerAddOptions<Record<string, unknown>>;
export type ToastUpdate = ToastManagerUpdateOptions<Record<string, unknown>>;

function GlobalProvider(props: Omit<Base.Provider.Props, 'toastManager'>) {
  return <Base.Provider {...props} toastManager={globalManager} />;
}

function messages(add: (options: ToastOptions) => string) {
  return {
    success: (title: React.ReactNode, options?: ToastOptions) => add({ ...options, title, type: 'success' }),
    error: (title: React.ReactNode, options?: ToastOptions) => add({ priority: 'high', ...options, title, type: 'error' }),
    info: (title: React.ReactNode, options?: ToastOptions) => add({ ...options, title, type: 'info' }),
    warning: (title: React.ReactNode, options?: ToastOptions) => add({ ...options, title, type: 'warning' }),
  };
}

const add = (options: ToastOptions) => typeof document !== 'undefined' ? globalManager.add(options) : '';
export const toast = {
  add,
  ...messages(add),
  update: (id: string, options: ToastUpdate) => { if (typeof document !== 'undefined') globalManager.update(id, options); },
  close: (id?: string) => { if (typeof document !== 'undefined') globalManager.close(id); },
  promise: <Value,>(task: Promise<Value>, options: ToastManagerPromiseOptions<Value, Record<string, unknown>>) =>
    typeof document !== 'undefined' ? globalManager.promise(task, options) : task,
};

export const Toast = { Provider: Base.Provider, GlobalProvider, Viewport };
export function useToast<Data extends object = any>() {
  const manager = Base.useToastManager<Data>();
  return { ...manager, ...messages(options => manager.add(options as unknown as ToastManagerAddOptions<Data>)) };
}
