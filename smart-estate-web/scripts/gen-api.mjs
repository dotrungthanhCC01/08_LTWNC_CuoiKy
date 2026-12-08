/* global process, console */
/**
 * Sinh kiểu TypeScript cho web từ OpenAPI của BE: một nguồn sự thật là DTO NestJS (decorator Swagger).
 *
 *   npm run gen:api            sinh lại src/types/api/<service>.ts từ openapi/<service>.json
 *   npm run gen:api -- --sync  chép trước openapi.json mới nhất từ BE (`pnpm openapi:export` ở từng service)
 *
 * Thư mục BE: biến BE_DIR, nếu không có thì tìm ../Realestate_Microservice (clone cạnh repo web)
 * rồi ../BE/Realestate_Microservice (bố cục repo gộp cũ).
 * openapi-typescript gọi qua npx (ghim phiên bản) vì nó chỉ nhận TypeScript 5, web dùng TypeScript 6;
 * file sinh ra được commit nên build và test không cần công cụ này.
 */
import { execSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const SERVICES = ["identity", "listing", "rental", "payment", "notification"];
const GENERATOR = "openapi-typescript@7.13.0";
const root = resolve(import.meta.dirname, "..");

if (process.argv.includes("--sync")) {
  const beDir = process.env.BE_DIR
    ? resolve(root, process.env.BE_DIR)
    : ["../Realestate_Microservice", "../BE/Realestate_Microservice"].map((d) => resolve(root, d)).find(existsSync) ??
      resolve(root, "../Realestate_Microservice");
  for (const s of SERVICES) {
    const src = resolve(beDir, "services", s, "openapi.json");
    if (!existsSync(src)) {
      console.error(`Thiếu ${src}: chạy \`pnpm --filter ${s} openapi:export\` ở BE trước.`);
      process.exit(1);
    }
    copyFileSync(src, resolve(root, "openapi", `${s}.json`));
    console.log(`Đã chép openapi/${s}.json`);
  }
}

for (const s of SERVICES) {
  // Mọi tham số là hằng trong file này nên ghép thành một lệnh là an toàn.
  // --default-non-nullable false: trường có giá trị mặc định (vd. listingType = RENT) vẫn là tùy chọn khi gửi lên
  execSync(`npx --yes ${GENERATOR} openapi/${s}.json -o src/types/api/${s}.ts --default-non-nullable false`, { cwd: root, stdio: "inherit" });
}
