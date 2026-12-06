import type { ComponentProps } from "react";
import { Link } from "./navigation";

export { Link };
/** Href accepted by the localized Link (canonical pathname keys without params). */
export type AppHref = Extract<ComponentProps<typeof Link>["href"], string>;
