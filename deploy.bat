@echo off
REM Script deploy lên Cloudflare Pages cho Windows
REM Sử dụng: deploy.bat

echo Building project...
call npm run build

if %errorlevel% neq 0 (
    echo Build failed!
    exit /b 1
)

echo Deploying to Cloudflare Pages...
call wrangler pages deploy dist --project-name=chamcong

if %errorlevel% equ 0 (
    echo Deploy successful!
    echo URL: https://chamcong.pages.dev
) else (
    echo Deploy failed!
    exit /b 1
)


