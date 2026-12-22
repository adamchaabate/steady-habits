FROM node:20-alpine

WORKDIR /app

# تثبيت pnpm
RUN npm install -g pnpm@12.4.2

# نسخ ملفات الـ workspace
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY artifacts ./artifacts
COPY lib ./lib
COPY scripts ./scripts
COPY tsconfig.json tsconfig.base.json ./

# تثبيت التبعيات (بلا frozen-lockfile)
RUN pnpm install --no-frozen-lockfile --prefer-offline

# بناء الـ backend
RUN pnpm --filter @workspace/api-server build

ENV NODE_ENV=production
ENV PORT=3000

# تشغيل السيرفر
CMD ["node", "artifacts/api-server/dist/index.mjs"]
