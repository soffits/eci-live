import { Anchor, type AnchorProps } from "@mantine/core";
import { createContext, type MouseEvent, type ReactNode, use } from "react";

export interface ModelNav {
  hrefOf: (name: string) => string | null;
  open: (name: string) => void;
}

export const ModelNavContext = createContext<ModelNav>({ hrefOf: () => null, open: () => {} });

export function useModelNav(): ModelNav {
  return use(ModelNavContext);
}

export function ModelLink({
  name,
  children,
  ...props
}: AnchorProps & { name: string; children?: ReactNode; title?: string; className?: string }) {
  const { hrefOf, open } = useModelNav();
  const href = hrefOf(name);
  if (href === null) {
    return (
      <span className={props.className} title={props.title}>
        {children ?? name}
      </span>
    );
  }
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(name);
  };
  return (
    <Anchor href={href} onClick={onClick} c="inherit" underline="hover" {...props}>
      {children ?? name}
    </Anchor>
  );
}
