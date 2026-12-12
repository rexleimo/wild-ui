'use client';
import { useLocale } from './locale.js';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { Dialog as Base } from '@base-ui/react/dialog';
import { AlertDialog as BaseAlert } from '@base-ui/react/alert-dialog';
import { Button } from './button.js';
import { classes } from './theme.js';
import { useOverlayContainer } from './overlay-host.js';

export type DialogContentProps = Omit<ComponentPropsWithoutRef<typeof Base.Popup>, 'className'> & {
  className?: string;
  container?: HTMLElement | null;
  mobileLayout?: 'default' | 'fullscreen' | 'bottom';
  scrollBody?: boolean;
};

function panelContent(kind: 'dialog' | 'drawer') {
  const Content = forwardRef<HTMLDivElement, DialogContentProps>(
    ({ className, container, children, mobileLayout, scrollBody, ...props }, ref) => {
      const host = useOverlayContainer(container);
      if (host === null) return null;
      return <Base.Portal container={host} className="rw-dialog-layer">
        <Base.Backdrop forceRender className="rw-dialog-backdrop" />
        <Base.Viewport data-mobile-layout={mobileLayout} className={kind === 'drawer' ? 'rw-dialog-viewport rw-drawer-viewport' : 'rw-dialog-viewport'}>
          <Base.Popup {...props} ref={ref} data-scroll-body={scrollBody || undefined} className={classes(kind === 'drawer' ? 'rw-dialog rw-drawer' : 'rw-dialog', className)}>{children}</Base.Popup>
        </Base.Viewport>
      </Base.Portal>;
    }
  );
  Content.displayName = kind === 'drawer' ? 'Drawer.Content' : 'Dialog.Content';
  return Content;
}

const Content = panelContent('dialog');

const Trigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Base.Trigger>>(
  ({ render, ...props }, ref) => <Base.Trigger {...props} ref={ref} render={render ?? <Button variant="secondary" />} />
);
Trigger.displayName = 'Dialog.Trigger';

const Close = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Base.Close>>(
  ({ render, ...props }, ref) => {
    const locale = useLocale();
    const icon = props.children == null || props.children === '×';
    const fallback = locale === 'zh-CN' ? '关闭' : 'Close';
    return <Base.Close aria-label={icon && !props['aria-labelledby'] ? fallback : undefined}
      {...props} ref={ref} render={render ?? <Button variant="secondary" />} />;
  }
);
Close.displayName = 'Dialog.Close';


export type DialogRootProps<Payload = unknown> = Base.Root.Props<Payload> & { disableEscapeDismissal?: boolean };
function Root<Payload>({ disableEscapeDismissal, onOpenChange, ...props }: DialogRootProps<Payload>) {
  return <Base.Root {...props} onOpenChange={(open, event) => {
    if (!open && disableEscapeDismissal && event.reason === 'escape-key') { event.cancel(); return; }
    onOpenChange?.(open, event);
  }} />;
}

function Header({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div {...props} className={classes('rw-dialog-header', className)} />;
}
function Body({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div {...props} className={classes('rw-dialog-body', className)} />;
}
function Footer({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div {...props} className={classes('rw-dialog-actions', className)} />;
}
export const Dialog = {
  Root, Header, Body, Footer,
  Trigger,
  Content,
  Title: Base.Title,
  Description: Base.Description,
  Close,
};

export type DrawerContentProps = DialogContentProps;
export const Drawer = { ...Dialog, Content: panelContent('drawer') };

const AlertTrigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof BaseAlert.Trigger>>(
  ({render,...props},ref)=><BaseAlert.Trigger {...props} ref={ref} render={render??<Button variant="secondary"/>}/>
);
AlertTrigger.displayName='AlertDialog.Trigger';
export const AlertDialog={...Dialog,Root:BaseAlert.Root,Trigger:AlertTrigger};

export type SheetSide='left'|'right'|'top'|'bottom';
export interface SheetContentProps extends DialogContentProps { side?:SheetSide }
const SheetContent=forwardRef<HTMLDivElement,SheetContentProps>(function SheetContent({
  side='right',container,className,children,mobileLayout,scrollBody,...props
},ref){
  const host=useOverlayContainer(container);
  if(host===null) return null;
  return <Base.Portal container={host} className="rw-dialog-layer">
    <Base.Backdrop forceRender className="rw-dialog-backdrop"/>
    <Base.Viewport className="rw-dialog-viewport rw-sheet-viewport" data-side={side} data-mobile-layout={mobileLayout}>
      <Base.Popup {...props} ref={ref} data-side={side} data-scroll-body={scrollBody || undefined} className={classes('rw-dialog rw-sheet',className)}>{children}</Base.Popup>
    </Base.Viewport>
  </Base.Portal>;
});
export const Sheet={...Dialog,Content:SheetContent};
