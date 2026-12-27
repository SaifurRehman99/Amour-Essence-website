import React from 'react';

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  scroll?: boolean;
  replace?: boolean;
  children: React.ReactNode;
}

export default function Link({ href, onClick, children, replace, scroll = true, ...rest }: LinkProps) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick(e);
    if (
      !e.defaultPrevented &&
      e.button === 0 && // left click
      (!rest.target || rest.target === '_self') &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.shiftKey &&
      !e.altKey &&
      href.startsWith('/')
    ) {
      e.preventDefault();
      const state = { scroll };
      if (replace) {
        window.history.replaceState(state, '', href);
      } else {
        window.history.pushState(state, '', href);
      }
      window.dispatchEvent(new PopStateEvent('popstate', { state }));
    }
  };

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
