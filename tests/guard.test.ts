import { describe, expect, it } from "vitest";
import { checkFile } from "../scripts/guard.mjs";

// Bí mật giả được ghép từ nhiều mảnh để chính file test này không bị guard báo.
const fakeJwt = [
  "eyJ" + "a".repeat(20),
  "eyJ" + "b".repeat(20),
  "c".repeat(20),
].join(".");
const fakeDbUrl =
  "postgresql://postgres.abc:" +
  "S3cretPw" +
  "@aws-0-eu-central-1.pooler.supabase.com:5432/postgres";

function ids(path: string, content: string) {
  return checkFile(path, content).map((f) => f.id);
}

describe("guard: bí mật", () => {
  it("bắt chuỗi DB có mật khẩu thật, bỏ qua giá trị mẫu và localhost", () => {
    expect(ids("README.md", `DATABASE_URL=${fakeDbUrl}`)).toContain(
      "secret/db-url",
    );
    expect(
      ids(
        ".env.example",
        "DATABASE_URL=postgresql://postgres:postgres@localhost:5432/x",
      ),
    ).toEqual([]);
    expect(
      ids(
        "README.md",
        "postgresql://postgres.<ref>:<mật-khẩu>@aws-0-x.pooler.supabase.com:5432/postgres",
      ),
    ).toEqual([]);
  });

  it("bắt JWT và khoá API", () => {
    expect(ids("src/lib/x.ts", `const k = "${fakeJwt}";`)).toContain(
      "secret/token",
    );
    expect(
      ids("src/lib/x.ts", `const k = "sk-ant-${"x".repeat(24)}";`),
    ).toContain("secret/token");
  });

  it(".env.example chỉ được để giá trị mẫu cho biến bí mật", () => {
    expect(ids(".env.example", "DATABASE_PASSWORD=hunter2hunter2")).toContain(
      "secret/env-example-value",
    );
    expect(
      ids(".env.example", "DATABASE_PASSWORD=your-database-password"),
    ).toEqual([]);
    expect(ids(".env.example", "ANTHROPIC_API_KEY=")).toEqual([]);
  });

  it("không cho bí mật vào NEXT_PUBLIC_*", () => {
    expect(
      ids(
        "src/lib/x.ts",
        "process.env.NEXT_PUBLIC_" + "SUPABASE_SERVICE_ROLE_KEY",
      ),
    ).toContain("secret/public-env");
    expect(ids("src/lib/x.ts", "process.env.NEXT_PUBLIC_SUPABASE_URL")).toEqual(
      [],
    );
  });
});

describe("guard: ranh giới client/server", () => {
  const client = (body: string) => `"use client";\n\n${body}`;

  it("client không import DB hay env server", () => {
    expect(
      ids("src/features/a.tsx", client('import { getDb } from "@/db";')),
    ).toContain("boundary/client-imports-server");
    expect(
      ids(
        "src/features/a.tsx",
        client('import { getServerEnv } from "@/lib/env";'),
      ),
    ).toContain("boundary/client-imports-server");
    expect(ids("src/features/a.tsx", 'import { getDb } from "@/db";')).toEqual(
      [],
    );
  });

  it("client chỉ đọc NEXT_PUBLIC_*", () => {
    expect(
      ids("src/features/a.tsx", client("const u = process.env.DATABASE_URL;")),
    ).toContain("boundary/client-process-env");
    expect(
      ids(
        "src/features/a.tsx",
        client("const u = process.env.NEXT_PUBLIC_POSTHOG_KEY;"),
      ),
    ).toEqual([]);
  });
});

describe("guard: tiêm mã", () => {
  it("bắt dangerouslySetInnerHTML, sql.raw, eval", () => {
    expect(
      ids("src/app/a.tsx", "<div dangerouslySetInnerHTML={{ __html: x }} />"),
    ).toContain("security/dangerous-html");
    expect(
      ids("src/features/q.ts", "db.execute(sql.raw(`select ${x}`))"),
    ).toContain("security/raw-sql");
    expect(ids("src/features/q.ts", "const r = eval(code);")).toContain(
      "security/eval",
    );
    expect(ids("src/features/q.ts", "db.execute(sql`select ${x}`)")).toEqual(
      [],
    );
  });

  it("guard-ignore chỉ có hiệu lực khi kèm lý do", () => {
    const withReason =
      "// guard-ignore security/dangerous-html: HTML đã qua DOMPurify\n<div dangerouslySetInnerHTML={{ __html: x }} />";
    const noReason =
      "// guard-ignore security/dangerous-html\n<div dangerouslySetInnerHTML={{ __html: x }} />";
    expect(ids("src/app/a.tsx", withReason)).toEqual([]);
    expect(ids("src/app/a.tsx", noReason)).toContain("security/dangerous-html");
  });
});

describe("guard: giao diện", () => {
  it("bắt class theo chiều vật lý, cho qua class logic và hiệu ứng radix", () => {
    expect(
      ids("src/components/x.tsx", '<div className="ml-2 p-4" />'),
    ).toContain("ui/physical-direction");
    expect(
      ids("src/components/x.tsx", '<div className="md:pr-4" />'),
    ).toContain("ui/physical-direction");
    expect(
      ids("src/components/x.tsx", '<p className="text-left" />'),
    ).toContain("ui/physical-direction");
    expect(
      ids(
        "src/components/x.tsx",
        '<div className="ms-2 pe-4 start-0 text-start" />',
      ),
    ).toEqual([]);
    expect(
      ids("src/components/x.tsx", '"data-[side=left]:slide-in-from-right-2"'),
    ).toEqual([]);
    expect(ids("src/components/ui/x.tsx", '<div className="ml-2" />')).toEqual(
      [],
    );
  });

  it("bắt CSS vật lý trong file .css", () => {
    expect(ids("src/app/globals.css", "  margin-left: 4px;")).toContain(
      "ui/physical-direction-css",
    );
    expect(ids("src/app/globals.css", "  margin-inline-start: 4px;")).toEqual(
      [],
    );
  });

  it("bắt màu viết cứng, cho qua token", () => {
    expect(
      ids("src/features/a.tsx", '<span className="text-red-500" />'),
    ).toContain("ui/raw-color");
    expect(
      ids("src/features/a.tsx", '<span className="bg-[#f2b705]" />'),
    ).toContain("ui/raw-color");
    expect(ids("src/features/a.tsx", "const c = '#fff';")).toContain(
      "ui/raw-color",
    );
    expect(
      ids(
        "src/features/a.tsx",
        '<span className="bg-primary text-success bg-wrong-soft" />',
      ),
    ).toEqual([]);
  });

  it("bắt href có locale viết cứng", () => {
    expect(ids("src/app/a.tsx", '<Link href="/vi/learn/en">')).toContain(
      "ui/hardcoded-locale-href",
    );
    expect(ids("src/app/a.tsx", 'router.push("/en")')).toContain(
      "ui/hardcoded-locale-href",
    );
    expect(ids("src/app/a.tsx", '<Link href="/learn/en">')).toEqual([]);
  });
});

describe("guard: chất lượng code và phụ thuộc", () => {
  it("ts-ignore là lỗi, any và console.log là cảnh báo", () => {
    const f = checkFile(
      "src/features/a.ts",
      "// @ts-ignore\nconst x: any = 1;\nconsole.log(x);",
    );
    expect(f.map((x) => [x.id, x.level])).toEqual([
      ["code/ts-ignore", "error"],
      ["code/any", "warn"],
      ["code/console-log", "warn"],
    ]);
    expect(ids("src/db/seed.ts", 'console.log("✓ Seed xong");')).toEqual([]);
  });

  it("eslint-disable phải có lý do", () => {
    expect(
      ids("src/features/a.ts", "// eslint-disable-next-line no-console"),
    ).toContain("code/eslint-disable");
    expect(
      ids(
        "src/features/a.ts",
        "// eslint-disable-next-line no-console -- log khởi động",
      ),
    ).toEqual([]);
  });

  it('không cho phiên bản "*" hay "latest"', () => {
    expect(ids("package.json", '    "zod": "latest",')).toContain(
      "deps/unpinned",
    );
    expect(ids("package.json", '    "zod": "^4.4.3",')).toEqual([]);
  });
});

describe("guard: schema", () => {
  it("bảng thiếu .enableRLS() bị báo", () => {
    const schema = [
      'export const a = pgTable("a", {',
      "  id: integer(),",
      "}).enableRLS();",
      'export const b = pgTable("b", {',
      "  id: integer(),",
      "});",
    ].join("\n");
    const f = checkFile("src/db/schema.ts", schema);
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ id: "db/rls", line: 4 });
  });
});
