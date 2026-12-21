import { z } from "zod";

/**
 * Biến môi trường phía server. Kiểm tra lúc dùng (không phải lúc import)
 * để `next build` vẫn chạy được khi chưa có DATABASE_URL.
 */
const serverEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `Thiếu hoặc sai biến môi trường:\n${z.prettifyError(parsed.error)}\nXem .env.example.`,
    );
  }
  return parsed.data;
}
