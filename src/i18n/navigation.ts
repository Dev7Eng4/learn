import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Dùng các hàm này thay cho next/link và next/navigation để giữ locale trong URL.
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
