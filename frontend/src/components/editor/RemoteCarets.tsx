import type { BlockNode } from "../../types/ast";
import type { RemotePresence } from "../../collab/presence";

type Props = {
  block: BlockNode;
  users: RemotePresence[];
  className: string;
};

export default function RemoteCarets({ block, users, className }: Props) {
  if (users.length === 0) return null;
  const text = block.text;

  return (
    <>
      {users.map((u) => {
        const start = Math.min(u.start, u.end, text.length);
        const end = Math.min(Math.max(u.start, u.end), text.length);
        return (
          <div
            key={u.id}
            className={`${className} rc-layer`}
            aria-hidden="true"
          >
            {text.slice(0, start)}
            {start !== end && (
              <span className="rc-sel" style={{ background: u.color }}>
                {text.slice(start, end)}
              </span>
            )}
            <span className="rc-caret" style={{ borderColor: u.color }}>
              <span className="rc-label" style={{ background: u.color }}>
                {u.name}
              </span>
            </span>
            {text.slice(end)}
            {"\u200b"}
          </div>
        );
      })}
    </>
  );
}