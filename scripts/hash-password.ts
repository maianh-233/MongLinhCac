// Dùng: npm run hash-password -- "mat-khau"
// In ra mã băm (bcrypt, đã mã hóa base64 để dán vào .env/Vercel không bị lỗi ký tự $)
import bcrypt from "bcryptjs";

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Cách dùng: npm run hash-password -- "mat-khau-it-nhat-8-ky-tu"');
  process.exit(1);
}
const hash = bcrypt.hashSync(password, 12);
console.log(Buffer.from(hash).toString("base64"));
