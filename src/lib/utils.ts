import { createCn } from "cn/config";

/**
 * Class-name merging aware of our custom type scale — without this,
 * `text-display` / `text-md` would be treated as colours and silently
 * override `text-fg`.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [{ text: ["md", "display"] }],
    },
  },
});
