@echo off
cd /d "%~dp0server"
"..\jdk-21.0.13.1+2-jre\bin\java.exe" @user_jvm_args.txt @libraries/net/neoforged/neoforge/21.1.234/win_args.txt nogui
pause
