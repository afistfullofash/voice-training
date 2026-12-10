import { NavLink, useLocation } from "react-router";

export type SidebarMenuEntry = {
  name: string;
  children?: SidebarMenuEntry[];
  href?: string;
};

export type SidebarMenuEntrys = SidebarMenuEntry[];

function SubMenuEntry({
  entry,
  currentEntry,
}: {
  entry: SidebarMenuEntry;
  currentEntry: string;
}) {
  const isCurrentEntry = entry.href === currentEntry ? true : false;
  const isCurrentEntryCss = isCurrentEntry ? " bg-rose-400" : "";
  const itemCss =
    "py-2 pl-6 lr-4 border-b hover:bg-rose-400" + isCurrentEntryCss;

  if (entry.href !== undefined) {
    return (
      <div key={entry.name} className={itemCss}>
        <NavLink to={entry.href}>{entry.name}</NavLink>
      </div>
    );
  } else {
    return (
      <div key={entry.name} className={itemCss}>
        <p className={isCurrentEntryCss}>&gt {entry.name}</p>
      </div>
    );
  }
}

function SidebarItem({
  entry,
  currentEntry,
}: {
  entry: SidebarMenuEntry;
  currentEntry: string;
}) {
  const isCurrentEntry = entry.href === currentEntry ? true : false;

  const isCurrentEntryCss = isCurrentEntry ? " bg-rose-400" : "";
  const itemCss = "py-2 px-4 border-b hover:bg-rose-400" + isCurrentEntryCss;

  function getSubSidebarItems(items: SidebarMenuEntrys) {
    return items.map((item) => {
      return (
        <SubMenuEntry
          key={item.name}
          entry={item}
          currentEntry={currentEntry}
        />
      );
    });
  }

  const submenuEntrys =
    entry.children !== undefined ? getSubSidebarItems(entry.children) : [];

  if (entry.href !== undefined) {
    return (
      <>
        <div key={entry.name} className={itemCss}>
          <NavLink to={entry.href}>{entry.name}</NavLink>
        </div>
        {submenuEntrys}
      </>
    );
  } else {
    return (
      <>
        <div key={entry.name} className={itemCss}>
          <p className={isCurrentEntryCss}>{entry.name}</p>
        </div>
        {submenuEntrys}
      </>
    );
  }
}

export type SidebarProps = {
  entrys: SidebarMenuEntrys;
  currentEntry: string;
  setCurrentMenuItem: (arg0: string) => void;
  visible: boolean;
};

export function Sidebar({ entrys, setCurrentMenuItem, visible }: SidebarProps) {
  const currentEntry = useLocation().pathname;

  function getSidebarItems(items: SidebarMenuEntrys) {
    return items.map((item) => {
      return (
        <SidebarItem key={item.name} entry={item} currentEntry={currentEntry} />
      );
    });
  }

  if (!visible) return;
  return <div className="border-r">{getSidebarItems(entrys)}</div>;
}
