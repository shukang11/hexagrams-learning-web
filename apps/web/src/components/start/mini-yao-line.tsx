import { isYangLine, type LineValue } from "@hlw/core";

export function MiniYaoLine({ value, moving = false }: { value: LineValue; moving?: boolean }) {
  const isYang = isYangLine(value);
  if (isYang) {
    return (
      <div className={`mini-yao-line yang${moving ? " moving" : ""}`}>
        <div className="seg" />
      </div>
    );
  }
  return (
    <div className={`mini-yao-line yin${moving ? " moving" : ""}`}>
      <div className="seg" />
      <div className="gap" />
      <div className="seg" />
    </div>
  );
}
