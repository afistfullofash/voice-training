import { NavLink } from "react-router";

export type SidebarMenuEntry = {
  name: string;
  href?: string; // no href = a group label
  children?: SidebarMenuEntry[];
};

export type SidebarMenuEntrys = SidebarMenuEntry[];

export type SidebarProps = {
  entrys: SidebarMenuEntrys;
  visible: boolean;
};

const ROW = "block border-b py-2 pr-4";
// Inline style on purpose: Tailwind can't see class names built from variables
const indent = (depth: number) => ({ paddingLeft: `${1 + depth * 0.75}rem` });

function SidebarItem({
  entry,
  depth = 0,
}: {
  entry: SidebarMenuEntry;
  depth?: number;
}) {
  return (
    <li>
      {entry.href !== undefined ? (
        <NavLink
          to={entry.href}
          end // exact match, so "/" or a parent doesn't light up on every child page
          style={indent(depth)}
          className={({ isActive }) =>
            `${ROW} ${isActive ? "bg-rose-400" : "hover:bg-rose-300"}`
          }
        >
          {entry.name}
        </NavLink>
      ) : (
        <p className={`${ROW} font-semibold opacity-80`} style={indent(depth)}>
          {entry.name}
        </p>
      )}

      {entry.children && entry.children.length > 0 && (
        <ul>
          {entry.children.map((child) => (
            <SidebarItem
              key={child.href ?? child.name}
              entry={child}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function Sidebar({ entrys, visible }: SidebarProps) {
  if (!visible) return null;

  return (
    <nav
      aria-label="Sidebar"
      className="w-56 shrink-0 overflow-y-auto border-r"
    >
      <ul>
        {entrys.map((entry) => (
          <SidebarItem key={entry.href ?? entry.name} entry={entry} />
        ))}
      </ul>
    </nav>
  );
}
