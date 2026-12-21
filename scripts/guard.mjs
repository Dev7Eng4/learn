#!/usr/bin/env node
/**
 * Guard: kiểm tra quy ước và bảo mật mà ESLint, TypeScript và test không bắt được.
 * Chạy: `pnpm guard` (toàn repo) hoặc `pnpm guard --changed` (chỉ file đổi so với HEAD).
 *
 * Bỏ qua một chỗ có chủ đích: thêm comment `guard-ignore <rule-id>: <lý do>`
 * trên cùng dòng hoặc dòng ngay trên. Thiếu lý do thì không được tính.
 *
 * Quy tắc và lý do: .claude/skills/beelingual-guardrails/references/.
 */
import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// ─── Quy tắc theo nội dung file ─────────────────────────────────────────────

const PLACEHOLDER =
  /^(|postgres|password|changeme|secret|x+|\*+|<[^>]*>|your[-_].*|\$\{[^}]*\}|example.*)$/i;
const LOCAL_HOSTS = /^(localhost|127\.0\.0\.1|\[::1\]|db|postgres|host)$/i;

const UI_DIRS = /^src\/(app|components|features)\//;
const UI_EXCLUDED = /^src\/components\/ui\//; // shadcn sinh ra, rtl: true sẵn
const SRC_CODE = /^src\/.*\.(ts|tsx|mts|js|mjs)$/;
const CLI_SCRIPTS = /^(src\/db\/(migrate|seed)\.ts|scripts\/)/;

const PHYSICAL_CLASS =
  /(?<=^|[\s"'`:{(])-?(ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r|rounded-tl|rounded-tr|rounded-bl|rounded-br|scroll-ml|scroll-mr|scroll-pl|scroll-pr)-(?=[\w[.(])|(?<=^|[\s"'`:{(])(text-left|text-right|float-left|float-right)(?=$|[\s"'`])/;
const PALETTE_CLASS =
  /(?<=^|[\s"'`:{(])(bg|text|border|fill|stroke|ring|outline|from|via|to|decoration|divide|shadow)-(red|green|blue|yellow|amber|gray|slate|zinc|neutral|stone|orange|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose|black|white)(-\d{2,3})?(\/\d+)?(?=$|[\s"'`])|-\[(#|rgb|hsl|oklch)/;
const PHYSICAL_CSS =
  /^\s*(margin-left|margin-right|padding-left|padding-right|border-left|border-right|left|right)\s*:|text-align\s*:\s*(left|right)/;

/** @type {Array<{id: string, level: "error" | "warn", applies: (p: string) => boolean, test: (line: string, ctx: {path: string, lines: string[], i: number, isClient: boolean}) => boolean, message: string}>} */
export const LINE_RULES = [
  // Bí mật
  {
    id: "secret/db-url",
    level: "error",
    applies: () => true,
    test: (line) => {
      for (const m of line.matchAll(
        /postgres(?:ql)?:\/\/[^:\s/@]+:([^@\s]+)@([^/\s:?]+)/g,
      )) {
        if (!PLACEHOLDER.test(m[1]) && !LOCAL_HOSTS.test(m[2])) return true;
      }
      return false;
    },
    message:
      "Chuỗi kết nối Postgres có mật khẩu thật. Để giá trị thật trong .env/.env.local (đã gitignore), file commit chỉ để giá trị mẫu.",
  },
  {
    id: "secret/token",
    level: "error",
    applies: () => true,
    test: (line) =>
      /eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}|sk-ant-[\w-]{20,}|sb_secret_[\w-]{10,}|sk_live_[\w]{10,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|xox[abprs]-[\w-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(
        line,
      ),
    message:
      "Có vẻ là khoá/token thật (JWT, Anthropic, Supabase, Stripe, AWS, GitHub, Slack, private key). Chuyển vào biến môi trường.",
  },
  {
    id: "secret/env-example-value",
    level: "error",
    applies: (p) => /(^|\/)\.env\.example$/.test(p),
    test: (line) => {
      const m =
        /^\s*([A-Z0-9_]*(PASSWORD|SECRET|TOKEN|PRIVATE|SERVICE_ROLE|API_KEY)[A-Z0-9_]*)\s*=\s*(.*)$/.exec(
          line,
        );
      return !!m && !PLACEHOLDER.test(m[3].trim().replace(/^["']|["']$/g, ""));
    },
    message:
      ".env.example được commit: biến bí mật chỉ được để trống hoặc giá trị mẫu (your-...).",
  },
  {
    id: "secret/public-env",
    level: "error",
    applies: () => true,
    test: (line) =>
      /NEXT_PUBLIC_[A-Z0-9_]*(SECRET|PASSWORD|PRIVATE|SERVICE_ROLE|DATABASE)/.test(
        line,
      ),
    message:
      "Biến NEXT_PUBLIC_* được nhúng vào JS gửi cho trình duyệt: không bao giờ đặt bí mật hay chuỗi DB ở đây.",
  },

  // Ranh giới client / server
  {
    id: "boundary/client-imports-server",
    level: "error",
    applies: (p) => SRC_CODE.test(p),
    test: (line, { isClient }) =>
      isClient &&
      /from\s+["'](@\/db(\/.*)?|@\/lib\/env|server-only|drizzle-orm(\/.*)?|postgres|node:[\w/]+)["']/.test(
        line,
      ),
    message:
      'File "use client" không được import DB, env server hay module Node: code này sẽ bị gửi xuống trình duyệt.',
  },
  {
    id: "boundary/client-process-env",
    level: "error",
    applies: (p) => SRC_CODE.test(p),
    test: (line, { isClient }) =>
      isClient && /process\.env\.(?!NEXT_PUBLIC_|NODE_ENV\b)/.test(line),
    message:
      'File "use client" chỉ đọc được process.env.NEXT_PUBLIC_*; biến khác là undefined hoặc lộ bí mật.',
  },

  // Tiêm mã
  {
    id: "security/dangerous-html",
    level: "error",
    applies: (p) => SRC_CODE.test(p),
    test: (line) => /dangerouslySetInnerHTML/.test(line),
    message:
      "dangerouslySetInnerHTML mở đường XSS. Dùng JSX hoặc t.rich(); nếu thật cần, làm sạch HTML và ghi guard-ignore kèm lý do.",
  },
  {
    id: "security/raw-sql",
    level: "error",
    applies: (p) => SRC_CODE.test(p) && !/\.test\.ts$/.test(p),
    test: (line) => /\bsql\.raw\(|\.unsafe\(/.test(line),
    message:
      "sql.raw()/unsafe() bỏ qua tham số hoá → SQL injection. Dùng template sql`... ${value}` hoặc query builder.",
  },
  {
    id: "security/eval",
    level: "error",
    applies: (p) => SRC_CODE.test(p),
    test: (line) => /(^|[^\w.])eval\(|new Function\(/.test(line),
    message: "eval/new Function chạy chuỗi như code: không dùng.",
  },

  // Giao diện
  {
    id: "ui/physical-direction",
    level: "error",
    applies: (p) =>
      UI_DIRS.test(p) && !UI_EXCLUDED.test(p) && /\.(tsx|ts)$/.test(p),
    test: (line) => PHYSICAL_CLASS.test(line),
    message:
      "Class theo chiều vật lý (ml/mr/pl/pr/left/right/text-left…) vỡ khi giao diện phải-sang-trái. Dùng ms/me/ps/pe/start/end/text-start/border-s/rounded-s…",
  },
  {
    id: "ui/physical-direction-css",
    level: "error",
    applies: (p) => /^src\/.*\.css$/.test(p),
    test: (line) => PHYSICAL_CSS.test(line),
    message:
      "Thuộc tính CSS vật lý. Dùng margin-inline-start/end, padding-inline-*, inset-inline-*, text-align: start/end.",
  },
  {
    id: "ui/raw-color",
    level: "error",
    applies: (p) =>
      UI_DIRS.test(p) && !UI_EXCLUDED.test(p) && /\.(tsx|ts)$/.test(p),
    test: (line) =>
      PALETTE_CLASS.test(line) ||
      /#[0-9a-fA-F]{3,8}\b/.test(line.replace(/href=["'`][^"'`]*["'`]/g, "")),
    message:
      "Màu viết cứng không đổi theo chế độ tối và không qua kiểm tra tương phản. Dùng token: bg-primary, text-muted-foreground, text-success, bg-wrong-soft…",
  },
  {
    id: "ui/hardcoded-locale-href",
    level: "error",
    applies: (p) => UI_DIRS.test(p) && /\.tsx?$/.test(p),
    test: (line) =>
      /(href|push|replace|redirect)\s*[=(]\s*\{?\s*["'`]\/(vi|en)(\/|["'`])/.test(
        line,
      ),
    message:
      'Đường dẫn có locale viết cứng. Dùng Link/redirect từ @/i18n/navigation với href không có locale ("/learn/en").',
  },

  // Chất lượng code
  {
    id: "code/ts-ignore",
    level: "error",
    applies: (p) => SRC_CODE.test(p),
    test: (line) => /@ts-(ignore|nocheck)/.test(line),
    message:
      "@ts-ignore/@ts-nocheck che lỗi kiểu. Sửa kiểu cho đúng; nếu bắt buộc, dùng @ts-expect-error kèm lý do.",
  },
  {
    id: "code/any",
    level: "warn",
    applies: (p) => SRC_CODE.test(p),
    test: (line) => /(:\s*any\b|\bas\s+any\b|<any>)/.test(line),
    message:
      "Kiểu any tắt kiểm tra kiểu. Dùng unknown rồi thu hẹp, hoặc khai báo kiểu cụ thể.",
  },
  {
    id: "code/eslint-disable",
    level: "warn",
    applies: (p) => SRC_CODE.test(p),
    test: (line) => /eslint-disable(?!.*--\s*\S)/.test(line),
    message:
      "eslint-disable không có lý do. Thêm `-- <lý do>` hoặc sửa code cho hợp luật.",
  },
  {
    id: "code/console-log",
    level: "warn",
    applies: (p) =>
      SRC_CODE.test(p) && !CLI_SCRIPTS.test(p) && !/\.test\.ts$/.test(p),
    test: (line) => /\bconsole\.(log|debug)\(/.test(line),
    message:
      "console.log còn sót. Xoá, hoặc dùng console.error/warn cho lỗi thật (sẽ đi Sentry).",
  },
  {
    id: "deps/unpinned",
    level: "error",
    applies: (p) => p === "package.json",
    test: (line) => /^\s*"[^"]+"\s*:\s*"(\*|latest|next|x)"/.test(line),
    message:
      'Phiên bản "*"/"latest" làm build không tái lập được và dễ dính bản bị chiếm quyền. Ghi khoảng phiên bản cụ thể.',
  },
];

function isIgnored(lines, i, id) {
  const re = new RegExp(
    `guard-ignore\\s+${id.replace("/", "\\/")}\\s*:\\s*\\S`,
  );
  return re.test(lines[i]) || (i > 0 && re.test(lines[i - 1]));
}

/** Kiểm tra một file. Trả về danh sách vi phạm. */
export function checkFile(path, content) {
  const p = path.replaceAll("\\", "/");
  const lines = content.split(/\r?\n/);
  const isClient = /^\s*(\/\/.*\n|\/\*[\s\S]*?\*\/\s*)*["']use client["']/.test(
    content,
  );
  const rules = LINE_RULES.filter((r) => r.applies(p));
  const findings = [];
  lines.forEach((line, i) => {
    for (const rule of rules) {
      if (
        rule.test(line, { path: p, lines, i, isClient }) &&
        !isIgnored(lines, i, rule.id)
      ) {
        findings.push({
          id: rule.id,
          level: rule.level,
          file: p,
          line: i + 1,
          message: rule.message,
        });
      }
    }
  });

  if (p === "src/db/schema.ts") {
    lines.forEach((line, i) => {
      const m = /export const (\w+) = pgTable\(/.exec(line);
      if (!m) return;
      const end = lines.findIndex((l, j) => j > i && /^\}?\)[^;]*;$/.test(l));
      if (end === -1 || !lines[end].includes(".enableRLS()")) {
        findings.push({
          id: "db/rls",
          level: "error",
          file: p,
          line: i + 1,
          message: `Bảng ${m[1]} chưa .enableRLS(): Supabase mở public qua Data API, bảng thiếu RLS ai có anon key cũng đọc/ghi được.`,
        });
      }
    });
  }
  return findings;
}

// ─── Quy tắc theo repo ──────────────────────────────────────────────────────

function git(args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
}

function hasHead() {
  try {
    git(["rev-parse", "--verify", "HEAD"]);
    return true;
  } catch {
    return false;
  }
}

function listFiles(changedOnly) {
  const split = (s) => s.split("\n").filter(Boolean);
  if (changedOnly && hasHead()) {
    return [
      ...new Set([
        ...split(git(["diff", "--name-only", "--diff-filter=ACMR", "HEAD"])),
        ...split(git(["ls-files", "--others", "--exclude-standard"])),
      ]),
    ];
  }
  return split(git(["ls-files", "--cached", "--others", "--exclude-standard"]));
}

const SKIP =
  /^(docs\/|node_modules\/|\.next\/|coverage\/|pnpm-lock\.yaml$|AGENTS\.md$|src\/db\/migrations\/)|\.(ico|png|jpe?g|gif|webp|svg|woff2?|mp3|wav|ogg|mp4|pdf|zip)$/i;

function repoFindings() {
  const findings = [];
  const all = listFiles(false);

  // File env có giá trị thật mà không bị gitignore → sẽ bị commit.
  for (const f of all) {
    if (/(^|\/)\.env(\..+)?$/.test(f) && !/\.env\.example$/.test(f)) {
      findings.push({
        id: "secret/env-file",
        level: "error",
        file: f,
        line: 0,
        message: "File env thật không bị gitignore: sẽ bị commit cùng bí mật.",
      });
    }
  }

  // Migration đã commit thì không sửa/xoá: DB thật đã chạy nó rồi, sửa lại không có tác dụng và làm lệch lịch sử.
  if (hasHead()) {
    const changed = git([
      "diff",
      "--name-status",
      "HEAD",
      "--",
      "src/db/migrations",
    ])
      .split("\n")
      .filter(Boolean);
    for (const row of changed) {
      const [status, file] = row.split("\t");
      if (/^[MD]/.test(status) && file.endsWith(".sql")) {
        findings.push({
          id: "db/edit-migration",
          level: "error",
          file,
          line: 0,
          message:
            "Không sửa hoặc xoá migration đã commit. Tạo migration mới bằng pnpm db:generate --name <tên>.",
        });
      }
    }
  }
  return findings;
}

/** Schema đổi mà chưa sinh migration: chạy drizzle-kit generate trên bản sao thư mục migration. */
function schemaDriftFindings() {
  // drizzle-kit nối --out vào sau cwd, nên thư mục tạm phải là đường dẫn tương đối trong repo.
  mkdirSync("node_modules/.cache", { recursive: true });
  const tmp = relative(
    process.cwd(),
    mkdtempSync("node_modules/.cache/guard-drizzle-"),
  ).replaceAll("\\", "/");
  const finding = (level, message) => [
    {
      id: "db/schema-drift",
      level,
      file: "src/db/schema.ts",
      line: 0,
      message,
    },
  ];
  try {
    cpSync("src/db/migrations", tmp, { recursive: true });
    const before = readdirSync(tmp).filter((f) => f.endsWith(".sql")).length;
    let out;
    try {
      out = execFileSync(
        process.execPath,
        [
          "node_modules/drizzle-kit/bin.cjs",
          "generate",
          "--dialect=postgresql",
          "--schema=./src/db/schema.ts",
          `--out=${tmp}`,
          "--name=guard_probe",
        ],
        { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
      );
    } catch (error) {
      out = `${error.stdout ?? ""}${error.stderr ?? ""}`;
    }
    const after = readdirSync(tmp).filter((f) => f.endsWith(".sql")).length;
    if (after > before) {
      return finding(
        "error",
        "Schema đã đổi nhưng chưa có migration. Chạy pnpm db:generate --name <tên>, đọc lại file SQL rồi commit cùng.",
      );
    }
    if (/No schema changes/i.test(out)) return [];
    const tail = out.trim().split("\n").slice(-3).join(" ").slice(0, 300);
    return finding(
      "warn",
      `Không so được schema với migration (drizzle-kit báo lạ): ${tail}`,
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// ─── Chạy ───────────────────────────────────────────────────────────────────

function main() {
  const changedOnly = process.argv.includes("--changed");
  const files = listFiles(changedOnly).filter((f) => !SKIP.test(f));
  const findings = [];
  for (const f of files) {
    let content;
    try {
      content = readFileSync(f, "utf8");
    } catch {
      continue; // file đã xoá
    }
    findings.push(...checkFile(f, content));
  }
  findings.push(...repoFindings());
  if (!changedOnly || files.some((f) => f === "src/db/schema.ts"))
    findings.push(...schemaDriftFindings());

  const errors = findings.filter((f) => f.level === "error");
  const warns = findings.filter((f) => f.level === "warn");
  for (const f of [...errors, ...warns]) {
    const where = f.line ? `${f.file}:${f.line}` : f.file;
    console.log(
      `${f.level === "error" ? "✖" : "⚠"} [${f.id}] ${where}\n    ${f.message}`,
    );
  }
  console.log(
    `${errors.length ? "✖" : "✓"} guard: ${files.length} file, ${errors.length} lỗi, ${warns.length} cảnh báo` +
      (findings.length
        ? "\n  Bỏ qua có chủ đích: comment `guard-ignore <rule-id>: <lý do>` ở dòng đó hoặc dòng trên."
        : ""),
  );
  if (errors.length) process.exitCode = 1;
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
)
  main();
