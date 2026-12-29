@echo off
title Fold - AI Outfit Planner
cd /d "%~dp0"
echo Starting PostgreSQL on port 5436...
docker compose up -d postgres
timeout /t 4 /nobreak >nul
call pnpm prisma generate
call pnpm prisma db push --skip-generate
call pnpm tsx prisma/seed.ts
echo Starting Fold at http://localhost:3002 (demo: nina@fold.local / FoldPass123!)
call pnpm exec next dev -p 3002
