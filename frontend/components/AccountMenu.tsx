"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronsUpDown, LogOut, Monitor, Moon, Sun } from "lucide-react";
import type { ThemeChoice } from "@/lib/theme";

interface Props {
  email: string | null;
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
  onSignOut: () => void;
  compact?: boolean;
}

const THEMES: Array<{ value: ThemeChoice; label: string; Icon: typeof Sun }> = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "Match system", Icon: Monitor },
];

export default function AccountMenu({ email, theme, setTheme, onSignOut, compact }: Props) {
  const initial = (email ?? "?").slice(0, 1);
  return (
    <Menu.Root>
      <Menu.Trigger className={`account ${compact ? "is-compact" : ""}`} aria-label="Account and appearance">
        <span className="avatar" aria-hidden="true">{initial}</span>
        {!compact && <><span className="account-email">{email ?? "Signed in"}</span><ChevronsUpDown size={15} className="account-chevron" /></>}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="menu" side="top" align="start" sideOffset={8} collisionPadding={8}>
          {email && <Menu.Label className="menu-label">{email}</Menu.Label>}
          <Menu.Separator className="menu-sep" />
          <Menu.Label className="menu-heading">Appearance</Menu.Label>
          <Menu.RadioGroup value={theme} onValueChange={(value) => setTheme(value as ThemeChoice)}>
            {THEMES.map(({ value, label, Icon }) => (
              <Menu.RadioItem key={value} value={value} className="menu-item">
                <Icon size={15} />{label}
                <Menu.ItemIndicator className="menu-check"><Check size={14} /></Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
          <Menu.Separator className="menu-sep" />
          <Menu.Item className="menu-item is-danger" onSelect={onSignOut}><LogOut size={15} />Sign out</Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
